import { getStore } from "@netlify/blobs";

const STORE_NAME = "cfc-reservas";
const PREFIX = "reservation/";
const APP_VERSION = "3.3.0";
const BRAND_OPTIONS = ["KFC", "Menestras del Negro", "Gus", "American Deli", "Cajun", "Dolce Incontro", "Juan Valdez", "Casa Res", "Baskin Robbins & Cinnabon", "Tropiburger", "Il Cappo", "El Español", "CAR"];

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });

function isValidReservation(item) {
  return Boolean(
    item &&
      typeof item.id === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
      typeof item.floor === "string" &&
      typeof item.room === "string" &&
      /^\d{2}:\d{2}$/.test(item.startTime) &&
      /^\d{2}:\d{2}$/.test(item.endTime) &&
      typeof item.responsible === "string" &&
      typeof item.department === "string" &&
      typeof item.topic === "string" &&
      Number(item.attendees) > 0,
  );
}

function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function normalizeText(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function canonicalizeBrand(value) {
  const clean = String(value || "").trim();
  if (!clean) return "";
  if (["rrhh", "recursos humanos"].includes(normalizeText(clean))) return "CAR";
  if (normalizeText(clean) === "baskin robbins") return "Baskin Robbins & Cinnabon";
  return BRAND_OPTIONS.find((brand) => normalizeText(brand) === normalizeText(clean)) || clean;
}

function normalizeMeeting(value, detail = "") {
  const original = String(value || "").trim();
  const originalDetail = String(detail || "").trim();
  const normalized = normalizeText(original);
  if (normalized.includes("induccion")) return { meetingType: "Inducción corporativa", topic: "Inducción corporativa", topicDetail: "" };
  if (normalized.startsWith("reunion")) {
    const reunionDetail = original.replace(/^reuni[oó]n\s*:?\s*/i, "").trim();
    const detail = reunionDetail ? `Reunión: ${reunionDetail}` : "Reunión";
    return { meetingType: "Otro", topic: `Otro: ${detail}`, topicDetail: detail };
  }
  const catalog = ["Assessment", "Defensa PyG", "Capacitación", "Precomité", "Evaluaciones", "Entrevistas", "GBR", "Taller", "Otro"];
  const aliases = { "defensa pyg": "Defensa PyG", "pre comite": "Precomité", "pre-comite": "Precomité", precomite: "Precomité" };
  const canonical = aliases[normalized] || catalog.find((item) => normalizeText(item) === normalized);
  if (canonical === "Taller") {
    const workshop = originalDetail.replace(/^taller\s*:\s*/i, "").trim();
    return { meetingType: "Taller", topic: workshop ? `Taller: ${workshop}` : "Taller", topicDetail: workshop };
  }
  if (canonical === "Otro") {
    const other = originalDetail.replace(/^otro\s*:\s*/i, "").trim();
    return { meetingType: "Otro", topic: other ? `Otro: ${other}` : "Otro", topicDetail: other };
  }
  if (canonical) return { meetingType: canonical, topic: canonical, topicDetail: "" };
  const fallback = originalDetail || original || "Sin clasificar";
  return { meetingType: "Otro", topic: `Otro: ${fallback}`, topicDetail: fallback };
}

function normalizeReservation(item) {
  const sourceBrands = Array.isArray(item.brands) && item.brands.length ? item.brands : String(item.department || "").split(",");
  const hadRrhh = sourceBrands.some((brand) => ["rrhh", "recursos humanos"].includes(normalizeText(brand)));
  const brands = [...new Set(sourceBrands.map(canonicalizeBrand).filter(Boolean))];
  const allocation = {};
  if (item.brandAttendees && typeof item.brandAttendees === "object") {
    Object.entries(item.brandAttendees).forEach(([brand, value]) => {
      const canonical = canonicalizeBrand(brand);
      if (canonical) allocation[canonical] = (allocation[canonical] || 0) + Number(value || 0);
    });
  } else if (brands.length) {
    const base = Math.floor(Number(item.attendees || 0) / brands.length);
    let remainder = Number(item.attendees || 0) - (base * brands.length);
    brands.forEach((brand) => { allocation[brand] = base + (remainder-- > 0 ? 1 : 0); });
  }
  const meeting = normalizeMeeting(item.meetingType || item.topic, item.topicDetail || item.topic);
  const fixedLayouts = { Atenea: "Aula", Platón: "", Sócrates: "Sala de reuniones" };
  return {
    ...item,
    department: brands.join(", "),
    brands,
    brandAttendees: Object.fromEntries(brands.map((brand) => [brand, Number(allocation[brand] || 0)])),
    carDepartment: item.carDepartment || (hadRrhh ? "Recursos Humanos" : ""),
    meetingType: meeting.meetingType,
    topic: meeting.topic,
    topicDetail: meeting.topicDetail,
    layout: Object.prototype.hasOwnProperty.call(fixedLayouts, item.room) ? fixedLayouts[item.room] : (item.layout || "Aula"),
    appVersion: APP_VERSION,
  };
}

async function readReservations(store) {
  const { blobs } = await store.list({ prefix: PREFIX });
  const values = await Promise.all(blobs.map(({ key }) => store.get(key, { type: "json", consistency: "strong" })));
  const entries = values
    .map((original) => ({ original, normalized: normalizeReservation(original) }))
    .filter(({ normalized }) => isValidReservation(normalized));
  await Promise.all(entries.map(({ original, normalized }) =>
    JSON.stringify(normalized) === JSON.stringify(original)
      ? null
      : store.setJSON(`${PREFIX}${normalized.id}`, normalized),
  ));
  const normalized = entries.map(({ normalized: item }) => item);
  return normalized.sort((a, b) =>
    `${a.date} ${a.startTime} ${a.room}`.localeCompare(`${b.date} ${b.startTime} ${b.room}`, "es"),
  );
}

function findConflict(reservations, candidate) {
  return reservations.find(
    (item) =>
      item.id !== candidate.id &&
      item.date === candidate.date &&
      item.room === candidate.room &&
      timeToMinutes(candidate.startTime) < timeToMinutes(item.endTime) &&
      timeToMinutes(candidate.endTime) > timeToMinutes(item.startTime),
  );
}

export default async function handler(request) {
  const store = getStore({ name: STORE_NAME, consistency: "strong" });

  try {
    if (request.method === "GET") {
      return json({ reservations: await readReservations(store) });
    }

    if (request.method === "POST") {
      const body = await request.json();
      const incoming = (Array.isArray(body.reservations) ? body.reservations : [body.reservation]).map(normalizeReservation);
      if (!incoming.length || incoming.length > 7 || incoming.some((item) => !isValidReservation(item))) {
        return json({ error: "Los datos de las reservas no son válidos o superan el máximo de 7 días." }, 400);
      }
      if (new Set(incoming.map((item) => item.id)).size !== incoming.length) {
        return json({ error: "Las reservas contienen identificadores repetidos." }, 400);
      }

      const reservations = await readReservations(store);
      const checkedReservations = [...reservations];
      let conflictDetails = null;
      for (const reservation of incoming) {
        const conflict = findConflict(checkedReservations, reservation);
        if (conflict) {
          conflictDetails = { reservation, conflict };
          break;
        }
        checkedReservations.push(reservation);
      }
      if (conflictDetails) {
        return json(
          {
            error: `${conflictDetails.reservation.room} ya está reservada el ${conflictDetails.reservation.date} de ${conflictDetails.conflict.startTime} a ${conflictDetails.conflict.endTime}.`,
          },
          409,
        );
      }
      await Promise.all(incoming.map((reservation) => store.setJSON(`${PREFIX}${reservation.id}`, reservation)));
      return json({ reservations: await readReservations(store) });
    }

    if (request.method === "PUT") {
      const { reservations = [] } = await request.json();
      const valid = reservations.map(normalizeReservation).filter(isValidReservation);
      const existing = await readReservations(store);
      const existingIds = new Set(existing.map((item) => item.id));
      await Promise.all(
        valid.filter((item) => !existingIds.has(item.id)).map((item) => store.setJSON(`${PREFIX}${item.id}`, item)),
      );
      return json({ reservations: await readReservations(store) });
    }

    if (request.method === "DELETE") {
      const { id } = await request.json();
      if (!id || typeof id !== "string") return json({ error: "Falta el identificador de la reserva." }, 400);
      await store.delete(`${PREFIX}${id}`);
      return json({ reservations: await readReservations(store) });
    }

    return json({ error: "Método no permitido." }, 405);
  } catch (error) {
    console.error("Error en reservas compartidas", error);
    return json({ error: "No se pudo acceder al almacenamiento compartido." }, 500);
  }
}
