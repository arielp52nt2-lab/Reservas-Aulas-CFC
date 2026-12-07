"use strict";

const APP_VERSION = "3.3.0";
const STORAGE_KEY = "cfc-reservas-v1";
const SHARED_MIGRATION_KEY = "cfc-reservas-shared-migration-v1";
const API_ENDPOINT = "/api/reservations";
const SYNC_INTERVAL_MS = 4000;
const MAX_RESERVATION_DAYS = 7;
const BRAND_CATALOG = Object.freeze([
  { name: "KFC", logo: "assets/brands/kfc-3d.webp" },
  { name: "Menestras del Negro", logo: "assets/brands/menestras-del-negro-3d.webp" },
  { name: "Gus", logo: "assets/brands/gus-3d.webp" },
  { name: "American Deli", logo: "assets/brands/american-deli-3d.webp" },
  { name: "Cajun", logo: "assets/brands/cajun-3d.webp" },
  { name: "Dolce Incontro", logo: "assets/brands/dolce-incontro-3d.webp" },
  { name: "Juan Valdez", logo: "assets/brands/juan-valdez-3d.webp" },
  { name: "Casa Res", logo: "assets/brands/casa-res-3d.webp" },
  { name: "Baskin Robbins & Cinnabon", logo: "assets/brands/baskin-robbins-cinnabon-3d.webp" },
  { name: "Tropiburger", logo: "assets/brands/tropiburger-3d.webp" },
  { name: "Il Cappo", logo: "assets/brands/il-cappo-3d.webp" },
  { name: "El Español", logo: "assets/brands/el-espanol-3d.png" },
  { name: "CAR", logo: "assets/brands/car-3d.webp" },
]);
const BRAND_OPTIONS = Object.freeze(BRAND_CATALOG.map((brand) => brand.name));
const ROOM_CATALOG = Object.freeze({
  "Piso 1": [
    { name: "Atenea", type: "Centro de cómputo", capacity: 24, fixedLayout: "Aula" },
    { name: "Manuela Sáenz", type: "Sala de capacitación", capacity: 60 },
  ],
  "Piso 2": [
    { name: "Albert Einstein", type: "Sala de capacitación", capacity: 40 },
    { name: "Platón", type: "Sala de meditación", capacity: 25, requiresAuthorization: true, fixedLayout: "" },
  ],
  "Piso 3": [
    { name: "Sócrates", type: "Sala de conferencias", capacity: 12, fixedLayout: "Sala de reuniones" },
    { name: "Leonardo da Vinci", type: "Sala multiuso", capacity: 25 },
  ],
  "Piso 4": [{ name: "Aristóteles", type: "Auditorio", capacity: 105, minAttendees: 40, requiresAuthorization: true }],
});
const ROOMS_BY_FLOOR = Object.freeze(
  Object.fromEntries(Object.entries(ROOM_CATALOG).map(([floor, rooms]) => [floor, rooms.map((room) => room.name)])),
);
const LEGACY_ROOM_NAMES = Object.freeze({
  Hera: "Manuela Sáenz",
  Arheíste: "Albert Einstein",
});

const state = {
  reservations: loadReservations(),
  weekStart: getStartOfWeek(new Date()),
  monthDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1, 12),
  activeEmailId: null,
  syncInProgress: false,
  selectedDates: [],
  dateCalendarMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1, 12),
};

const elements = {
  tabs: [...document.querySelectorAll(".tab")],
  views: [...document.querySelectorAll(".view")],
  form: document.querySelector("#reservation-form"),
  formTitle: document.querySelector("#form-title"),
  id: document.querySelector("#reservation-id"),
  date: document.querySelector("#date"),
  endDate: document.querySelector("#end-date"),
  addDate: document.querySelector("#add-date"),
  multiDateToggle: document.querySelector("#multi-date-toggle"),
  multiDateCalendar: document.querySelector("#multi-date-calendar"),
  multiDatePrevious: document.querySelector("#multi-date-previous"),
  multiDateNext: document.querySelector("#multi-date-next"),
  multiDateMonth: document.querySelector("#multi-date-month"),
  multiDateDays: document.querySelector("#multi-date-days"),
  selectedDates: document.querySelector("#selected-dates"),
  floor: document.querySelector("#floor"),
  room: document.querySelector("#room"),
  roomDetails: document.querySelector("#room-details"),
  roomCards: [...document.querySelectorAll(".room-select-card")],
  startTime: document.querySelector("#start-time"),
  endTime: document.querySelector("#end-time"),
  totalHours: document.querySelector("#total-hours"),
  responsible: document.querySelector("#responsible"),
  brandField: document.querySelector("#brand-field"),
  brandInputs: [...document.querySelectorAll('input[name="brands"]')],
  carDepartmentField: document.querySelector("#car-department-field"),
  carDepartment: document.querySelector("#car-department"),
  brandAttendees: document.querySelector("#brand-attendees"),
  brandAttendeesGrid: document.querySelector("#brand-attendees-grid"),
  meetingType: document.querySelector("#meeting-type"),
  topicDetailField: document.querySelector("#topic-detail-field"),
  topicDetailLabel: document.querySelector("#topic-detail-label"),
  roomLayout: document.querySelector("#room-layout"),
  authorizationPanel: document.querySelector("#authorization-panel"),
  authorizationConfirm: document.querySelector("#authorization-confirm"),
  topic: document.querySelector("#topic"),
  attendees: document.querySelector("#attendees"),
  capacityHelp: document.querySelector("#capacity-help"),
  facilitator: document.querySelector("#facilitator"),
  notes: document.querySelector("#notes"),
  availability: document.querySelector("#availability-message"),
  saveButton: document.querySelector("#save-reservation"),
  cancelEdit: document.querySelector("#cancel-edit"),
  weekLabel: document.querySelector("#week-label"),
  weekBoard: document.querySelector("#week-board"),
  monthLabel: document.querySelector("#month-label"),
  monthCalendar: document.querySelector("#month-calendar"),
  monthTotalReservations: document.querySelector("#month-total-reservations"),
  monthTotalAttendees: document.querySelector("#month-total-attendees"),
  monthUsedRooms: document.querySelector("#month-used-rooms"),
  calendarFloor: document.querySelector("#calendar-floor"),
  calendarRoom: document.querySelector("#calendar-room"),
  historyBody: document.querySelector("#history-body"),
  historyEmpty: document.querySelector("#history-empty"),
  historySearch: document.querySelector("#history-search"),
  historyFloor: document.querySelector("#history-floor"),
  historyPeriod: document.querySelector("#history-period"),
  summaryTotal: document.querySelector("#summary-total"),
  summaryUpcoming: document.querySelector("#summary-upcoming"),
  summaryWeek: document.querySelector("#summary-week"),
  emailEmpty: document.querySelector("#email-empty"),
  emailContent: document.querySelector("#email-content"),
  emailSubject: document.querySelector("#email-subject"),
  emailBody: document.querySelector("#email-body"),
  emailPreview: document.querySelector("#email-preview"),
  emailGreeting: document.querySelector("#email-greeting"),
  emailName: document.querySelector("#email-name"),
  emailRoomText: document.querySelector("#email-room-text"),
  emailFloorNumber: document.querySelector("#email-floor-number"),
  emailConfirmationMessage: document.querySelector("#email-confirmation-message"),
  emailTableTitle: document.querySelector("#email-table-title"),
  emailTableDate: document.querySelector("#email-table-date"),
  emailTableResponsible: document.querySelector("#email-table-responsible"),
  emailTableDepartment: document.querySelector("#email-table-department"),
  emailTableTopic: document.querySelector("#email-table-topic"),
  emailTableAttendees: document.querySelector("#email-table-attendees"),
  emailTableBrandAttendees: document.querySelector("#email-table-brand-attendees"),
  emailTableLayout: document.querySelector("#email-table-layout"),
  emailTableStatus: document.querySelector("#email-table-status"),
  emailTableSchedule: document.querySelector("#email-table-schedule"),
  emailTableHours: document.querySelector("#email-table-hours"),
  emailTableRequester: document.querySelector("#email-table-requester"),
  openEmail: document.querySelector("#open-email"),
  dashboardPeriod: document.querySelector("#dashboard-period"),
  dashboardMode: document.querySelector("#dashboard-mode"),
  dashboardMetric: document.querySelector("#dashboard-metric"),
  analyticsDashboard: document.querySelector("#analytics-dashboard"),
  dashboardTotalHours: document.querySelector("#dashboard-total-hours"),
  dashboardTotalPeople: document.querySelector("#dashboard-total-people"),
  dashboardActiveBrands: document.querySelector("#dashboard-active-brands"),
  dashboardUnclassified: document.querySelector("#dashboard-unclassified"),
  brandDashboardGrid: document.querySelector("#brand-dashboard-grid"),
  closedDateDialog: document.querySelector("#closed-date-dialog"),
  closedDateTitle: document.querySelector("#closed-date-title"),
  closedDateMessage: document.querySelector("#closed-date-message"),
  closedDateEmail: document.querySelector("#closed-date-email"),
  toast: document.querySelector("#toast"),
};

initialize();

async function initialize() {
  setDefaultFormValues();
  updateDepartmentField();
  updateTopicField();
  bindEvents();
  populateRoomSelect(elements.calendarRoom, "");
  renderAll();
  if (usesSharedStorage()) {
    await synchronizeWithServer({ migrateLocal: true, silent: true });
    window.setInterval(() => synchronizeWithServer({ silent: true }), SYNC_INTERVAL_MS);
  }
}

function bindEvents() {
  elements.tabs.forEach((button) => {
    button.addEventListener("click", () => showView(button.dataset.tab));
  });

  document.querySelector("#calendar-new").addEventListener("click", startNewReservation);
  document.querySelector("#month-new").addEventListener("click", startNewReservation);
  document.querySelector("#history-new").addEventListener("click", startNewReservation);
  document.querySelector("#previous-week").addEventListener("click", () => changeWeek(-7));
  document.querySelector("#next-week").addEventListener("click", () => changeWeek(7));
  document.querySelector("#today-week").addEventListener("click", () => {
    state.weekStart = getStartOfWeek(new Date());
    renderCalendar();
  });
  document.querySelector("#previous-month").addEventListener("click", () => changeMonth(-1));
  document.querySelector("#next-month").addEventListener("click", () => changeMonth(1));
  document.querySelector("#current-month").addEventListener("click", () => {
    const today = new Date();
    state.monthDate = new Date(today.getFullYear(), today.getMonth(), 1, 12);
    renderMonthlyCalendar();
  });

  elements.floor.addEventListener("change", () => {
    populateRoomSelect(elements.room, elements.floor.value, true);
    updateRoomDetails();
    updateAvailability();
  });
  elements.date.addEventListener("change", handleDateSelection);
  elements.addDate.addEventListener("click", addSelectedDate);
  elements.multiDateToggle.addEventListener("click", toggleMultiDateCalendar);
  elements.multiDatePrevious.addEventListener("click", () => changeDateCalendarMonth(-1));
  elements.multiDateNext.addEventListener("click", () => changeDateCalendarMonth(1));
  elements.multiDateDays.addEventListener("click", handleMultiDateClick);
  elements.roomCards.forEach((button) => button.addEventListener("click", () => selectRoomCard(button)));
  elements.selectedDates.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-date]");
    if (!button || elements.id.value) return;
    state.selectedDates = state.selectedDates.filter((date) => date !== button.dataset.removeDate);
    syncSelectedDates();
  });
  elements.room.addEventListener("change", () => {
    updateRoomDetails();
    updateAvailability();
  });
  elements.startTime.addEventListener("input", updateTimeSummary);
  elements.endTime.addEventListener("input", updateTimeSummary);
  elements.brandInputs.forEach((input) => input.addEventListener("change", updateDepartmentField));
  elements.meetingType.addEventListener("change", updateTopicField);
  elements.form.addEventListener("submit", handleSubmit);
  elements.cancelEdit.addEventListener("click", resetForm);

  elements.calendarFloor.addEventListener("change", () => {
    populateRoomSelect(elements.calendarRoom, elements.calendarFloor.value);
    renderCalendar();
  });
  elements.calendarRoom.addEventListener("change", renderCalendar);

  elements.historySearch.addEventListener("input", renderHistory);
  elements.historyFloor.addEventListener("change", renderHistory);
  elements.historyPeriod.addEventListener("change", renderHistory);
  elements.dashboardPeriod.addEventListener("change", renderDashboard);
  elements.dashboardMode.addEventListener("change", renderDashboard);
  elements.dashboardMetric.addEventListener("change", renderDashboard);
  document.querySelector("#export-excel").addEventListener("click", exportExcel);
  document.querySelector("#export-week-pdf").addEventListener("click", exportWeeklyPdf);
  document.querySelector("#copy-email").addEventListener("click", copyEmailMessage);
  elements.openEmail.addEventListener("click", openFormattedEmail);
  window.addEventListener("storage", synchronizeStoredReservations);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) synchronizeWithServer({ silent: true });
  });
}

function loadReservations() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(migrateStoredReservation).filter(isValidStoredReservation);
  } catch (error) {
    console.warn("No se pudo cargar el historial de reservas.", error);
    return [];
  }
}

function migrateStoredReservation(item) {
  if (!item || typeof item !== "object") return item;
  const room = LEGACY_ROOM_NAMES[item.room] || item.room;
  const brands = getReservationBrands(item);
  const brandAttendees = normalizeBrandAttendees(item, brands);
  const roomDetails = getRoomDetails(item.floor, room);
  const meeting = normalizeMeeting(item.meetingType || item.topic, item.topicDetail || item.topic);
  const hadRrhh = (Array.isArray(item.brands) ? item.brands : [item.department]).some((value) => normalizeText(value).includes("rrhh"));
  return {
    ...item,
    room,
    brands,
    department: brands.join(", "),
    brandAttendees,
    carDepartment: item.carDepartment || (hadRrhh ? "Recursos Humanos" : ""),
    meetingType: meeting.meetingType,
    topic: meeting.topic,
    topicDetail: meeting.topicDetail,
    layout: roomDetails && Object.prototype.hasOwnProperty.call(roomDetails, "fixedLayout") ? roomDetails.fixedLayout : (item.layout || "Aula"),
    authorizationStatus: item.authorizationStatus || (roomDetails?.requiresAuthorization ? "Pendiente CFC" : "Confirmada"),
    appVersion: APP_VERSION,
  };
}

function isValidStoredReservation(item) {
  return Boolean(
    item &&
      typeof item.id === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
      ROOMS_BY_FLOOR[item.floor]?.includes(item.room) &&
      /^\d{2}:\d{2}$/.test(item.startTime) &&
      /^\d{2}:\d{2}$/.test(item.endTime),
  );
}

function saveReservations(reservations = state.reservations) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reservations));
    return true;
  } catch (error) {
    console.error("No se pudieron guardar las reservas.", error);
    showToast("No se pudo guardar el cambio. Revisa el almacenamiento del navegador.");
    return false;
  }
}

function usesSharedStorage() {
  return window.location.protocol === "https:" && !window.location.hostname.endsWith("github.io");
}

async function requestSharedReservations(method = "GET", body) {
  const response = await fetch(API_ENDPOINT, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "No se pudo completar la operación compartida.");
  return payload.reservations.map(migrateStoredReservation).filter(isValidStoredReservation);
}

async function synchronizeWithServer({ migrateLocal = false, silent = false } = {}) {
  if (!usesSharedStorage() || state.syncInProgress) return false;
  state.syncInProgress = true;
  try {
    if (migrateLocal && !localStorage.getItem(SHARED_MIGRATION_KEY) && state.reservations.length) {
      await requestSharedReservations("PUT", { reservations: state.reservations });
      localStorage.setItem(SHARED_MIGRATION_KEY, "done");
    }
    const reservations = await requestSharedReservations();
    state.reservations = reservations;
    saveReservations(reservations);
    if (state.activeEmailId && !reservations.some((item) => item.id === state.activeEmailId)) hideEmailPanel();
    renderAll();
    return true;
  } catch (error) {
    console.error("No se pudieron sincronizar las reservas compartidas.", error);
    if (!silent) showToast(error.message);
    return false;
  } finally {
    state.syncInProgress = false;
  }
}

async function saveSharedReservations(reservations) {
  try {
    const updatedReservations = await requestSharedReservations("POST", { reservations });
    state.reservations = updatedReservations;
    saveReservations(updatedReservations);
    return true;
  } catch (error) {
    console.error("No se pudieron guardar las reservas compartidas.", error);
    showToast(error.message);
    return false;
  }
}

async function deleteSharedReservation(id) {
  try {
    const reservations = await requestSharedReservations("DELETE", { id });
    state.reservations = reservations;
    saveReservations(reservations);
    return true;
  } catch (error) {
    console.error("No se pudo eliminar la reserva compartida.", error);
    showToast(error.message);
    return false;
  }
}

function synchronizeStoredReservations(event) {
  if (event.key !== STORAGE_KEY) return;
  state.reservations = loadReservations();
  if (state.activeEmailId && !state.reservations.some((item) => item.id === state.activeEmailId)) {
    hideEmailPanel();
  }
  renderAll();
  showToast("Reservas actualizadas desde otra pestaña.");
}

function showView(name) {
  elements.tabs.forEach((button) => button.classList.toggle("is-active", button.dataset.tab === name));
  elements.views.forEach((view) => view.classList.toggle("is-active", view.id === `${name}-view`));
  if (name === "calendar") renderCalendar();
  if (name === "month") renderMonthlyCalendar();
  if (name === "history") renderHistory();
  if (name === "dashboard") renderDashboard();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function startNewReservation() {
  resetForm();
  showView("form");
  requestAnimationFrame(() => elements.date.focus());
}

function setDefaultFormValues() {
  const today = formatDateKey(new Date());
  elements.date.min = today;
  elements.date.value = "";
  elements.endDate.value = "";
  state.selectedDates = [];
  state.dateCalendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1, 12);
  syncSelectedDates();
  renderMultiDateCalendar();
  elements.startTime.value = "08:00";
  elements.endTime.value = "09:00";
  updateTimeSummary();
}

function resetForm() {
  elements.form.reset();
  elements.id.value = "";
  elements.formTitle.textContent = "Nueva reserva";
  elements.saveButton.textContent = "Guardar reserva";
  elements.cancelEdit.classList.add("is-hidden");
  elements.addDate.disabled = false;
  elements.room.disabled = true;
  elements.room.innerHTML = '<option value="">Selecciona primero el piso</option>';
  elements.roomDetails.textContent = "";
  elements.capacityHelp.textContent = "Selecciona un aula para consultar su aforo.";
  elements.attendees.removeAttribute("max");
  elements.attendees.removeAttribute("min");
  elements.authorizationPanel.classList.add("is-hidden");
  elements.authorizationConfirm.checked = false;
  elements.multiDateCalendar.classList.add("is-hidden");
  elements.multiDateToggle.setAttribute("aria-expanded", "false");
  elements.roomCards.forEach((button) => button.classList.remove("is-selected"));
  elements.roomLayout.disabled = false;
  updateDepartmentField();
  updateTopicField();
  clearFieldErrors();
  elements.availability.textContent = "";
  elements.availability.className = "availability-message";
  setDefaultFormValues();
}

function updateDepartmentField() {
  const brands = getSelectedBrands();
  const isCar = brands.includes("CAR");
  elements.carDepartmentField.classList.toggle("is-hidden", !isCar);
  elements.carDepartment.disabled = !isCar;
  elements.carDepartment.required = isCar;
  if (!isCar) elements.carDepartment.value = "";
  elements.brandAttendees.classList.toggle("is-hidden", !brands.length);
  const existing = {};
  elements.brandAttendeesGrid.querySelectorAll("[data-brand-attendees]").forEach((input) => {
    existing[input.dataset.brandAttendees] = Number(input.value || 0);
  });
  elements.brandAttendeesGrid.innerHTML = brands.map((brand) => `
    <label><span>${escapeHtml(brand)}</span><input type="number" min="0" step="1" value="${existing[brand] || ""}" data-brand-attendees="${escapeHtml(brand)}" aria-label="Asistentes de ${escapeHtml(brand)}" /></label>
  `).join("");
  elements.brandAttendeesGrid.querySelectorAll("input").forEach((input) => input.addEventListener("input", updateAttendeeTotal));
  updateAttendeeTotal();
}

function updateTopicField() {
  const needsDetail = ["Taller", "Otro"].includes(elements.meetingType.value);
  elements.topicDetailField.classList.toggle("is-hidden", !needsDetail);
  elements.topic.disabled = !needsDetail;
  elements.topic.required = needsDetail;
  elements.topicDetailLabel.innerHTML = elements.meetingType.value === "Taller" ? "Nombre del taller <strong>*</strong>" : "Detalle del motivo <strong>*</strong>";
  if (!needsDetail) elements.topic.value = "";
}

function updateAttendeeTotal() {
  const total = [...elements.brandAttendeesGrid.querySelectorAll("[data-brand-attendees]")]
    .reduce((sum, input) => sum + Number(input.value || 0), 0);
  elements.attendees.value = total || "";
}

function getBrandAttendeesFromForm() {
  return Object.fromEntries([...elements.brandAttendeesGrid.querySelectorAll("[data-brand-attendees]")]
    .map((input) => [input.dataset.brandAttendees, Number(input.value || 0)]));
}

function distributeLegacyAttendees(brands, total) {
  if (!brands.length) return {};
  const base = Math.floor(total / brands.length);
  let remainder = total - (base * brands.length);
  return Object.fromEntries(brands.map((brand) => [brand, base + (remainder-- > 0 ? 1 : 0)]));
}

function getSelectedBrands() {
  return elements.brandInputs.filter((input) => input.checked).map((input) => input.value);
}

function canonicalizeBrand(value) {
  const cleanValue = String(value || "").trim();
  if (!cleanValue) return "";
  if (["rrhh", "recursos humanos"].includes(normalizeText(cleanValue))) return "CAR";
  if (normalizeText(cleanValue) === "baskin robbins") return "Baskin Robbins & Cinnabon";
  return BRAND_OPTIONS.find((brand) => normalizeText(brand) === normalizeText(cleanValue)) || cleanValue;
}

function normalizeBrandAttendees(item, brands = getReservationBrands(item)) {
  if (!item.brandAttendees || typeof item.brandAttendees !== "object") {
    return distributeLegacyAttendees(brands, Number(item.attendees || 0));
  }
  const normalized = {};
  Object.entries(item.brandAttendees).forEach(([brand, value]) => {
    const canonical = canonicalizeBrand(brand);
    if (!canonical) return;
    normalized[canonical] = (normalized[canonical] || 0) + Number(value || 0);
  });
  return Object.fromEntries(brands.map((brand) => [brand, Number(normalized[brand] || 0)]));
}

function normalizeMeeting(value, detail = "") {
  const original = String(value || "").trim();
  const originalDetail = String(detail || "").trim();
  const normalized = normalizeText(original);
  if (normalized.includes("induccion")) {
    return { meetingType: "Inducción corporativa", topic: "Inducción corporativa", topicDetail: "" };
  }
  if (normalized.startsWith("reunion")) {
    const reunionDetail = original.replace(/^reuni[oó]n\s*:?\s*/i, "").trim();
    const detail = reunionDetail ? `Reunión: ${reunionDetail}` : "Reunión";
    return { meetingType: "Otro", topic: `Otro: ${detail}`, topicDetail: detail };
  }
  const catalog = ["Assessment", "Defensa PyG", "Capacitación", "Precomité", "Evaluaciones", "Entrevistas", "GBR", "Taller", "Otro"];
  const aliases = { "defensa pyg": "Defensa PyG", "pre comite": "Precomité", "pre-comite": "Precomité", "precomite": "Precomité" };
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

function getReservationBrands(item) {
  const storedBrands = Array.isArray(item?.brands) ? item.brands : [];
  const source = storedBrands.length
    ? storedBrands
    : String(item?.department || "")
        .split(",")
        .map((brand) => brand.trim());
  return [...new Set(source.map(canonicalizeBrand).filter(Boolean))];
}

function setBrandValues(item) {
  const brands = getReservationBrands(item);
  elements.brandInputs.forEach((input) => {
    input.checked = brands.includes(input.value);
  });
}

function formatDepartment(item) {
  const carDepartment = String(item.carDepartment || "").trim();
  return getReservationBrands(item)
    .map((brand) => (brand === "CAR" && carDepartment ? `CAR — ${carDepartment}` : brand))
    .join(" · ");
}

function formatLayout(item) {
  return item.room === "Platón" ? "No aplica" : (item.layout || "Aula");
}

function formatBrandAttendees(item) {
  const allocation = item.brandAttendees || distributeLegacyAttendees(getReservationBrands(item), Number(item.attendees || 0));
  return getReservationBrands(item).map((brand) => `${brand}: ${Number(allocation[brand] || 0)}`).join(" · ");
}

function updateEndDateLimits() {
  elements.endDate.value = state.selectedDates.at(-1) || "";
}

function handleDateSelection() {
  if (elements.date.value) addSelectedDate();
}

function addSelectedDate() {
  const date = elements.date.value;
  if (!date) return;
  const closed = getClosedDateReason(date);
  if (closed) {
    showClosedDateDialog(date, closed);
    elements.date.value = "";
    return;
  }
  if (state.selectedDates.includes(date)) return showToast("Esa fecha ya está seleccionada.");
  if (state.selectedDates.length >= MAX_RESERVATION_DAYS) return showToast("Puedes seleccionar un máximo de 7 fechas.");
  state.selectedDates = [...state.selectedDates, date].sort();
  elements.date.value = "";
  syncSelectedDates();
}

function toggleMultiDateCalendar() {
  const willOpen = elements.multiDateCalendar.classList.contains("is-hidden");
  elements.multiDateCalendar.classList.toggle("is-hidden", !willOpen);
  elements.multiDateToggle.setAttribute("aria-expanded", String(willOpen));
  if (willOpen) renderMultiDateCalendar();
}

function changeDateCalendarMonth(offset) {
  state.dateCalendarMonth = new Date(
    state.dateCalendarMonth.getFullYear(),
    state.dateCalendarMonth.getMonth() + offset,
    1,
    12,
  );
  renderMultiDateCalendar();
}

function handleMultiDateClick(event) {
  const button = event.target.closest("[data-calendar-date]");
  if (!button || button.disabled || elements.id.value) return;
  const date = button.dataset.calendarDate;
  if (state.selectedDates.includes(date)) {
    state.selectedDates = state.selectedDates.filter((selected) => selected !== date);
  } else {
    if (state.selectedDates.length >= MAX_RESERVATION_DAYS) return showToast("Puedes seleccionar un máximo de 7 fechas.");
    state.selectedDates = [...state.selectedDates, date].sort();
  }
  syncSelectedDates();
}

function renderMultiDateCalendar() {
  const year = state.dateCalendarMonth.getFullYear();
  const month = state.dateCalendarMonth.getMonth();
  const first = new Date(year, month, 1, 12);
  const days = new Date(year, month + 1, 0, 12).getDate();
  const leading = (first.getDay() + 6) % 7;
  const today = formatDateKey(new Date());
  elements.multiDateMonth.textContent = new Intl.DateTimeFormat("es-EC", { month: "long", year: "numeric" }).format(first);
  const cells = Array.from({ length: leading }, () => '<span class="multi-date-spacer"></span>');
  for (let day = 1; day <= days; day += 1) {
    const date = formatDateKey(new Date(year, month, day, 12));
    const closed = getClosedDateReason(date);
    const selected = state.selectedDates.includes(date);
    const disabled = Boolean(closed || date < today);
    cells.push(`<button type="button" data-calendar-date="${date}" class="${selected ? "is-selected" : ""}" ${disabled ? "disabled" : ""} title="${escapeHtml(closed || formatLongDate(date))}" aria-pressed="${selected}">${day}</button>`);
  }
  elements.multiDateDays.innerHTML = cells.join("");
}

function syncSelectedDates() {
  elements.endDate.value = state.selectedDates.at(-1) || "";
  elements.selectedDates.innerHTML = state.selectedDates.length
    ? state.selectedDates.map((date) => `<span class="date-chip">${escapeHtml(formatCompactDate(date))}<button type="button" data-remove-date="${date}" aria-label="Quitar ${escapeHtml(formatCompactDate(date))}">×</button></span>`).join("")
    : '<span class="selected-dates-empty">Aún no has añadido fechas.</span>';
  updateAvailability();
  renderMultiDateCalendar();
}

function selectRoomCard(button) {
  elements.floor.value = button.dataset.floor;
  populateRoomSelect(elements.room, elements.floor.value, true);
  elements.room.value = button.dataset.room;
  updateRoomDetails();
  updateAvailability();
}

function showClosedDateDialog(date, reason) {
  const formatted = formatLongDate(date);
  elements.closedDateTitle.textContent = `${formatted}: sin atención regular`;
  elements.closedDateMessage.textContent = reason;
  const subject = encodeURIComponent(`Solicitud excepcional de reserva CFC | ${formatted}`);
  const body = encodeURIComponent(`Buenos días, equipo CFC:\n\nSolicito su autorización para reservar un aula el ${formatted}, fecha sin atención regular.\n\nMotivo de la solicitud:\n\nAula requerida:\nHorario:\nCantidad de personas:\nResponsable:\n\nGracias.`);
  elements.closedDateEmail.href = `mailto:ariel.puente@kfc.com.ec?subject=${subject}&body=${body}`;
  if (elements.closedDateDialog.showModal) elements.closedDateDialog.showModal();
}

function getClosedDateReason(dateKey) {
  const date = parseLocalDate(dateKey);
  if ([0, 6].includes(date.getDay())) return "Los sábados y domingos no existe atención regular.";
  const holiday = getEcuadorHolidays(date.getFullYear()).get(dateKey);
  return holiday ? `La fecha corresponde al feriado de ${holiday}.` : "";
}

function getEcuadorHolidays(year) {
  const holidays = new Map();
  const add = (date, name, movable = true) => {
    let observed = new Date(date);
    if (movable) {
      const day = observed.getDay();
      if (day === 2) observed = addDays(observed, -1);
      else if (day === 3 || day === 4) observed = addDays(observed, 5 - day);
      else if (day === 6) observed = addDays(observed, -1);
      else if (day === 0) observed = addDays(observed, 1);
    }
    holidays.set(formatDateKey(observed), name);
  };
  add(new Date(year, 0, 1, 12), "Año Nuevo", false);
  const easter = getEasterSunday(year);
  holidays.set(formatDateKey(addDays(easter, -48)), "Carnaval");
  holidays.set(formatDateKey(addDays(easter, -47)), "Carnaval");
  holidays.set(formatDateKey(addDays(easter, -2)), "Viernes Santo");
  add(new Date(year, 4, 1, 12), "Día del Trabajo");
  add(new Date(year, 4, 24, 12), "Batalla de Pichincha");
  add(new Date(year, 7, 10, 12), "Primer Grito de Independencia");
  add(new Date(year, 9, 9, 12), "Independencia de Guayaquil");
  add(new Date(year, 10, 2, 12), "Día de Difuntos");
  add(new Date(year, 10, 3, 12), "Independencia de Cuenca");
  add(new Date(year, 11, 6, 12), "Fundación de Quito");
  add(new Date(year, 11, 25, 12), "Navidad", false);
  return holidays;
}

function getEasterSunday(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return new Date(year, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1, 12);
}

function populateRoomSelect(select, floor, placeholderForForm = false) {
  const currentValue = select.value;
  const rooms = floor ? ROOM_CATALOG[floor] || [] : Object.values(ROOM_CATALOG).flat();
  const placeholder = placeholderForForm
    ? floor
      ? "Selecciona un aula"
      : "Selecciona primero el piso"
    : floor
      ? "Todas las aulas del piso"
      : "Todas las aulas";

  select.innerHTML = `<option value="">${placeholder}</option>`;
  rooms.forEach((room) => {
    const option = document.createElement("option");
    option.value = room.name;
    option.textContent = `${room.name} — ${room.type}`;
    select.append(option);
  });
  select.disabled = placeholderForForm && !floor;
  if (rooms.some((room) => room.name === currentValue)) select.value = currentValue;
}

function getRoomDetails(floor, roomName) {
  return (ROOM_CATALOG[floor] || []).find((room) => room.name === roomName) || null;
}

function updateRoomDetails() {
  const room = getRoomDetails(elements.floor.value, elements.room.value);
  elements.roomCards.forEach((button) => button.classList.toggle(
    "is-selected",
    button.dataset.floor === elements.floor.value && button.dataset.room === elements.room.value,
  ));
  if (!room) {
    elements.roomDetails.textContent = "";
    elements.capacityHelp.textContent = "Selecciona un aula para consultar su aforo.";
    elements.attendees.removeAttribute("max");
    elements.attendees.removeAttribute("min");
    elements.authorizationPanel.classList.add("is-hidden");
    elements.roomLayout.disabled = false;
    const placeholder = elements.roomLayout.querySelector('option[value=""]');
    if (placeholder) placeholder.textContent = "Selecciona una distribución";
    return;
  }
  const authorization = room.requiresAuthorization ? " Requiere autorización previa del equipo CFC." : "";
  const minimum = room.minAttendees ? ` Mínimo: ${room.minAttendees} personas.` : "";
  elements.roomDetails.textContent = `${room.type}. Aforo máximo: ${room.capacity} personas.${minimum}${authorization}`;
  elements.capacityHelp.textContent = `Permitido para ${room.name}: ${room.minAttendees || 1} a ${room.capacity} personas.`;
  elements.attendees.max = String(room.capacity);
  elements.attendees.min = String(room.minAttendees || 1);
  elements.authorizationPanel.classList.toggle("is-hidden", !room.requiresAuthorization);
  if (!room.requiresAuthorization) elements.authorizationConfirm.checked = false;
  applyRoomLayoutRule(room);
}

function applyRoomLayoutRule(room) {
  const hasFixedLayout = Object.prototype.hasOwnProperty.call(room, "fixedLayout");
  const placeholder = elements.roomLayout.querySelector('option[value=""]');
  if (placeholder) placeholder.textContent = room.fixedLayout === "" ? "No aplica para Platón" : "Selecciona una distribución";
  elements.roomLayout.disabled = hasFixedLayout;
  if (!hasFixedLayout) return;
  elements.roomLayout.value = room.fixedLayout;
}

function updateTimeSummary() {
  const total = calculateHours(elements.startTime.value, elements.endTime.value);
  elements.totalHours.textContent = total === null ? "—" : formatHours(total);
  updateAvailability();
}

function calculateHours(start, end) {
  if (!start || !end) return null;
  const startMinutes = timeToMinutes(start);
  const endMinutes = timeToMinutes(end);
  if (endMinutes <= startMinutes) return null;
  return (endMinutes - startMinutes) / 60;
}

function formatHours(hours) {
  const rounded = Math.round(hours * 100) / 100;
  return `${new Intl.NumberFormat("es-EC", { maximumFractionDigits: 2 }).format(rounded)} ${rounded === 1 ? "hora" : "horas"}`;
}

function updateAvailability() {
  const data = {
    id: elements.id.value,
    room: elements.room.value,
    startTime: elements.startTime.value,
    endTime: elements.endTime.value,
  };
  elements.availability.className = "availability-message";
  const reservationDates = [...state.selectedDates];
  if (!reservationDates.length || !data.room || calculateHours(data.startTime, data.endTime) === null) {
    elements.availability.textContent = "";
    return;
  }
  const conflict = reservationDates
    .map((date) => ({ date, reservation: findConflict({ ...data, date }) }))
    .find(({ reservation }) => reservation);
  if (conflict) {
    elements.availability.textContent = `Horario ocupado el ${formatCompactDate(conflict.date)} por ${conflict.reservation.responsible}: ${conflict.reservation.startTime} a ${conflict.reservation.endTime}.`;
    elements.availability.classList.add("is-conflict");
  } else {
    elements.availability.textContent =
      reservationDates.length === 1
        ? "Aula disponible en este horario."
        : `Aula disponible durante los ${reservationDates.length} días seleccionados.`;
    elements.availability.classList.add("is-available");
  }
}

function getReservationDateKeys(startDate, endDate) {
  if (Array.isArray(startDate)) return startDate.slice(0, MAX_RESERVATION_DAYS);
  if (!startDate) return [];
  return endDate && endDate !== startDate ? [startDate, endDate] : [startDate];
}

function findConflict(candidate) {
  return state.reservations.find(
    (item) =>
      item.id !== candidate.id &&
      item.date === candidate.date &&
      item.room === candidate.room &&
      timeToMinutes(candidate.startTime) < timeToMinutes(item.endTime) &&
      timeToMinutes(candidate.endTime) > timeToMinutes(item.startTime),
  );
}

async function handleSubmit(event) {
  event.preventDefault();
  clearFieldErrors();
  const data = collectFormData();
  if (!validateReservation(data)) return;

  const now = new Date().toISOString();
  const existingIndex = state.reservations.findIndex((item) => item.id === data.id);
  const { dates, ...reservationData } = data;
  let reservationsToSave;
  let nextReservations;
  if (existingIndex >= 0) {
    const updatedReservation = {
      ...reservationData,
      createdAt: state.reservations[existingIndex].createdAt,
      updatedAt: now,
    };
    reservationsToSave = [updatedReservation];
    nextReservations = [...state.reservations];
    nextReservations[existingIndex] = updatedReservation;
  } else {
    const reservationDates = data.dates;
    const seriesId = reservationDates.length > 1 ? createId() : "";
    reservationsToSave = reservationDates.map((date) => ({
      ...reservationData,
      id: createId(),
      date,
      seriesId,
      seriesStart: reservationDates[0],
      seriesEnd: reservationDates.at(-1),
      seriesDates: reservationDates,
      createdAt: now,
      updatedAt: now,
    }));
    nextReservations = [...state.reservations, ...reservationsToSave];
  }

  elements.saveButton.disabled = true;
  if (usesSharedStorage()) {
    if (!(await saveSharedReservations(reservationsToSave))) {
      elements.saveButton.disabled = false;
      return;
    }
  } else {
    if (!saveReservations(nextReservations)) {
      elements.saveButton.disabled = false;
      return;
    }
    state.reservations = nextReservations;
  }
  elements.saveButton.disabled = false;
  const activeReservation = reservationsToSave[0];
  state.activeEmailId = activeReservation.id;
  renderAll();
  showEmailPanel(activeReservation.id);
  resetForm();
  showToast(
    existingIndex >= 0
      ? "Reserva actualizada correctamente."
      : reservationsToSave.length === 1
        ? "Reserva guardada correctamente."
        : `${reservationsToSave.length} reservas guardadas, una por cada día seleccionado.`,
  );
}

function collectFormData() {
  const brands = getSelectedBrands();
  const selectedRoom = getRoomDetails(elements.floor.value, elements.room.value);
  const meeting = normalizeMeeting(elements.meetingType.value, elements.topic.value.trim());
  const meetingType = meeting.meetingType;
  const topicDetail = elements.topic.value.trim();
  return {
    id: elements.id.value,
    date: state.selectedDates[0] || "",
    dates: [...state.selectedDates],
    floor: elements.floor.value,
    room: elements.room.value,
    startTime: elements.startTime.value,
    endTime: elements.endTime.value,
    responsible: elements.responsible.value.trim(),
    department: brands.join(", "),
    brands,
    carDepartment: brands.includes("CAR") ? elements.carDepartment.value.trim() : "",
    meetingType,
    topic: meeting.topic,
    topicDetail: meeting.topicDetail,
    layout: elements.roomLayout.value,
    brandAttendees: getBrandAttendeesFromForm(),
    attendees: Number(elements.attendees.value),
    authorizationStatus: selectedRoom?.requiresAuthorization ? "Pendiente CFC" : "Confirmada",
    facilitator: elements.facilitator.value.trim(),
    notes: elements.notes.value.trim(),
    appVersion: APP_VERSION,
  };
}

function validateReservation(data) {
  let valid = true;
  const selectedRoomForLayout = getRoomDetails(data.floor, data.room);
  const layoutIsValid = selectedRoomForLayout && Object.prototype.hasOwnProperty.call(selectedRoomForLayout, "fixedLayout")
    ? true
    : data.layout;
  const required = [
    [elements.date, data.dates.length, "Añade al menos una fecha."],
    [elements.floor, data.floor, "Selecciona el piso."],
    [elements.room, data.room, "Selecciona el aula."],
    [elements.startTime, data.startTime, "Indica la hora de inicio."],
    [elements.endTime, data.endTime, "Indica la hora de fin."],
    [elements.responsible, data.responsible, "Indica el responsable."],
    [elements.brandField, data.brands.length, "Selecciona al menos una marca o departamento."],
    [elements.meetingType, data.meetingType, "Selecciona el motivo de la reunión."],
    [elements.roomLayout, layoutIsValid, "Selecciona la distribución del aula."],
    [elements.attendees, data.attendees > 0, "Ingresa al menos un asistente."],
  ];

  required.forEach(([input, value, message]) => {
    if (!value) {
      setFieldError(input, message);
      valid = false;
    }
  });

  if (data.brands.includes("CAR") && !data.carDepartment) {
    setFieldError(elements.carDepartment, "Escribe el departamento de CAR.");
    valid = false;
  }

  if (["Taller", "Otro"].includes(data.meetingType) && !data.topicDetail) {
    setFieldError(elements.topic, data.meetingType === "Taller" ? "Escribe el nombre del taller." : "Detalla el motivo.");
    valid = false;
  }

  if (Object.values(data.brandAttendees).some((value) => value <= 0) || Object.keys(data.brandAttendees).length !== data.brands.length) {
    setFieldError(elements.brandAttendees, "Ingresa una cantidad mayor que cero para cada marca.");
    valid = false;
  }

  const selectedRoom = getRoomDetails(data.floor, data.room);
  if (selectedRoom && data.attendees > selectedRoom.capacity) {
    setFieldError(
      elements.attendees,
      `${selectedRoom.name} admite un máximo de ${selectedRoom.capacity} personas.`,
    );
    valid = false;
  }
  if (selectedRoom?.minAttendees && data.attendees < selectedRoom.minAttendees) {
    setFieldError(elements.attendees, `${selectedRoom.name} requiere un mínimo de ${selectedRoom.minAttendees} personas.`);
    valid = false;
  }
  if (selectedRoom?.requiresAuthorization && !elements.authorizationConfirm.checked) {
    elements.authorizationPanel.classList.add("has-error");
    showToast("Confirma que entiendes el proceso de autorización del CFC.");
    valid = false;
  }

  if (data.startTime && data.endTime && calculateHours(data.startTime, data.endTime) === null) {
    setFieldError(elements.endTime, "La hora de fin debe ser posterior a la hora de inicio.");
    valid = false;
  }

  const reservationDates = data.dates;

  const conflict = valid
    ? reservationDates
        .map((date) => ({ date, reservation: findConflict({ ...data, date }) }))
        .find(({ reservation }) => reservation)
    : null;
  if (conflict) {
    setFieldError(elements.startTime, "Este horario se cruza con otra reserva.");
    setFieldError(elements.endTime, `${formatCompactDate(conflict.date)} · ${conflict.reservation.responsible}: ${conflict.reservation.startTime} a ${conflict.reservation.endTime}.`);
    elements.availability.textContent = `No se puede guardar: ${data.room} ya está reservada el ${formatCompactDate(conflict.date)} de ${conflict.reservation.startTime} a ${conflict.reservation.endTime}.`;
    elements.availability.className = "availability-message is-conflict";
    valid = false;
  }

  if (!valid) {
    elements.form.querySelector(".has-error input, .has-error select, .has-error textarea")?.focus();
    showToast("Revisa los campos señalados.");
  }
  return valid;
}

function setFieldError(input, message) {
  const field = input.closest(".field");
  if (!field) return;
  field.classList.add("has-error");
  const error = field.querySelector(".field-error");
  if (error) error.textContent = message;
}

function clearFieldErrors() {
  elements.form.querySelectorAll(".field").forEach((field) => field.classList.remove("has-error"));
  elements.form.querySelectorAll(".field-error").forEach((error) => (error.textContent = ""));
  elements.authorizationPanel.classList.remove("has-error");
}

function editReservation(id) {
  const item = state.reservations.find((reservation) => reservation.id === id);
  if (!item) return;
  elements.id.value = item.id;
  state.selectedDates = [item.date];
  elements.date.value = "";
  syncSelectedDates();
  elements.addDate.disabled = true;
  elements.floor.value = item.floor;
  populateRoomSelect(elements.room, item.floor, true);
  elements.room.value = item.room;
  updateRoomDetails();
  elements.startTime.value = item.startTime;
  elements.endTime.value = item.endTime;
  elements.responsible.value = item.responsible;
  setBrandValues(item);
  elements.carDepartment.value = item.carDepartment || "";
  updateDepartmentField();
  elements.meetingType.value = item.meetingType || "Otro";
  updateTopicField();
  elements.topic.value = item.topicDetail || (item.meetingType === "Otro" ? item.topic : "");
  elements.roomLayout.value = item.layout || "";
  const allocation = item.brandAttendees || distributeLegacyAttendees(getReservationBrands(item), Number(item.attendees || 0));
  elements.brandAttendeesGrid.querySelectorAll("[data-brand-attendees]").forEach((input) => {
    input.value = allocation[input.dataset.brandAttendees] || "";
  });
  updateAttendeeTotal();
  elements.authorizationConfirm.checked = Boolean(getRoomDetails(item.floor, item.room)?.requiresAuthorization);
  elements.facilitator.value = item.facilitator || "";
  elements.notes.value = item.notes || "";
  elements.formTitle.textContent = "Editar reserva";
  elements.saveButton.textContent = "Guardar cambios";
  elements.cancelEdit.classList.remove("is-hidden");
  clearFieldErrors();
  updateTimeSummary();
  showEmailPanel(id);
  showView("form");
}

async function deleteReservation(id) {
  const item = state.reservations.find((reservation) => reservation.id === id);
  if (!item) return;
  const confirmed = window.confirm(`¿Eliminar la reserva de ${item.room} del ${formatLongDate(item.date)}?`);
  if (!confirmed) return;
  const nextReservations = state.reservations.filter((reservation) => reservation.id !== id);
  if (usesSharedStorage()) {
    if (!(await deleteSharedReservation(id))) return;
  } else {
    if (!saveReservations(nextReservations)) return;
    state.reservations = nextReservations;
  }
  if (state.activeEmailId === id) hideEmailPanel();
  renderAll();
  showToast("Reserva eliminada.");
}

function renderAll() {
  state.reservations.sort(compareReservations);
  renderCalendar();
  renderMonthlyCalendar();
  renderHistory();
  renderSummary();
  renderDashboard();
}

function renderCalendar() {
  const days = Array.from({ length: 7 }, (_, index) => addDays(state.weekStart, index));
  const weekEnd = days[6];
  elements.weekLabel.textContent = `${formatShortDate(days[0])} – ${formatShortDate(weekEnd)}`;
  elements.weekBoard.innerHTML = "";

  const selectedFloor = elements.calendarFloor.value;
  const selectedRoom = elements.calendarRoom.value;
  const todayKey = formatDateKey(new Date());

  days.forEach((date) => {
    const key = formatDateKey(date);
    const column = document.createElement("article");
    column.className = `day-column${key === todayKey ? " is-today" : ""}`;
    const items = state.reservations.filter(
      (item) =>
        item.date === key &&
        (!selectedFloor || item.floor === selectedFloor) &&
        (!selectedRoom || item.room === selectedRoom),
    );
    column.innerHTML = `
      <header class="day-header">
        <span class="day-name">${new Intl.DateTimeFormat("es-EC", { weekday: "short" }).format(date)}</span>
        <span class="day-number">${date.getDate()}</span>
      </header>
      <div class="day-reservations"></div>
    `;
    const list = column.querySelector(".day-reservations");
    if (!items.length) {
      list.innerHTML = '<p class="day-empty">Sin reservas</p>';
    } else {
      items.forEach((item) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "reservation-card";
        button.innerHTML = `
          <span>${escapeHtml(item.startTime)} – ${escapeHtml(item.endTime)}</span>
          <strong>${escapeHtml(item.room)}</strong>
          <small>${escapeHtml(item.topic)}</small>
          <small>${escapeHtml(item.responsible)}</small>
          <small><b>Marca / departamento:</b> ${escapeHtml(formatDepartment(item))}</small>
          <small><b>Asistentes por marca:</b> ${escapeHtml(formatBrandAttendees(item))}</small>
          ${item.authorizationStatus === "Pendiente CFC" ? '<small class="pending-badge">Pendiente de autorización CFC</small>' : ""}
          <small>${escapeHtml(item.floor)} · ${Number(item.attendees)} ${Number(item.attendees) === 1 ? "persona" : "personas"}</small>
        `;
        button.addEventListener("click", () => editReservation(item.id));
        list.append(button);
      });
    }
    elements.weekBoard.append(column);
  });
  renderSummary();
}

function changeWeek(days) {
  state.weekStart = addDays(state.weekStart, days);
  renderCalendar();
}

function changeMonth(months) {
  state.monthDate = new Date(
    state.monthDate.getFullYear(),
    state.monthDate.getMonth() + months,
    1,
    12,
  );
  renderMonthlyCalendar();
}

function renderMonthlyCalendar() {
  const year = state.monthDate.getFullYear();
  const month = state.monthDate.getMonth();
  const monthStart = new Date(year, month, 1, 12);
  const gridStart = getStartOfWeek(monthStart);
  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
  const monthReservations = state.reservations.filter((item) => item.date.startsWith(monthKey));

  elements.monthLabel.textContent = new Intl.DateTimeFormat("es-EC", {
    month: "long",
    year: "numeric",
  }).format(monthStart);
  elements.monthTotalReservations.textContent = String(monthReservations.length);
  elements.monthTotalAttendees.textContent = String(
    monthReservations.reduce((total, item) => total + Number(item.attendees || 0), 0),
  );
  elements.monthUsedRooms.textContent = String(new Set(monthReservations.map((item) => item.room)).size);
  elements.monthCalendar.innerHTML = "";

  const todayKey = formatDateKey(new Date());
  Array.from({ length: 42 }, (_, index) => addDays(gridStart, index)).forEach((date) => {
    const dateKey = formatDateKey(date);
    const items = state.reservations.filter((item) => item.date === dateKey);
    const cell = document.createElement("article");
    cell.className = [
      "month-day",
      date.getMonth() !== month ? "is-outside" : "",
      dateKey === todayKey ? "is-today" : "",
    ]
      .filter(Boolean)
      .join(" ");
    cell.innerHTML = `
      <header class="month-day-header">
        <span class="month-day-number">${date.getDate()}</span>
        ${items.length ? `<span class="month-day-count">${items.length} ${items.length === 1 ? "reserva" : "reservas"}</span>` : ""}
      </header>
      <div class="month-reservations"></div>
    `;
    const list = cell.querySelector(".month-reservations");
    items.slice(0, 3).forEach((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "month-reservation";
      button.innerHTML = `
        <strong>${escapeHtml(item.startTime)} · ${escapeHtml(item.room)}</strong>
        <span><b>Marca / departamento:</b> ${escapeHtml(formatDepartment(item))}</span>
        <span>${Number(item.attendees)} ${Number(item.attendees) === 1 ? "persona" : "personas"}</span>
      `;
      button.addEventListener("click", () => editReservation(item.id));
      list.append(button);
    });
    if (items.length > 3) {
      const more = document.createElement("span");
      more.className = "month-more";
      more.textContent = `+ ${items.length - 3} más`;
      list.append(more);
    }
    elements.monthCalendar.append(cell);
  });
}

function renderHistory() {
  const search = normalizeText(elements.historySearch.value);
  const floor = elements.historyFloor.value;
  const period = elements.historyPeriod.value;
  const todayKey = formatDateKey(new Date());
  const filtered = state.reservations.filter((item) => {
    const searchable = normalizeText(
      [item.responsible, formatDepartment(item), item.topic, item.floor, item.room, item.facilitator].join(" "),
    );
    const matchesSearch = !search || searchable.includes(search);
    const matchesFloor = !floor || item.floor === floor;
    const matchesPeriod =
      period === "all" || (period === "upcoming" ? item.date >= todayKey : item.date < todayKey);
    return matchesSearch && matchesFloor && matchesPeriod;
  });

  elements.historyBody.innerHTML = "";
  elements.historyEmpty.classList.toggle("is-hidden", filtered.length > 0);
  filtered.forEach((item) => {
    const roomDetails = getRoomDetails(item.floor, item.room);
    const row = document.createElement("tr");
    row.innerHTML = `
      <td><strong>${escapeHtml(formatCompactDate(item.date))}</strong></td>
      <td>${escapeHtml(item.startTime)} – ${escapeHtml(item.endTime)}<small>${escapeHtml(formatHours(calculateHours(item.startTime, item.endTime)))}</small></td>
      <td><strong>${escapeHtml(item.room)}</strong><small>${escapeHtml(item.floor)}${roomDetails ? ` · ${escapeHtml(roomDetails.type)}` : ""}</small></td>
      <td>${escapeHtml(item.responsible)}<small>${escapeHtml(formatDepartment(item))}</small></td>
      <td>${escapeHtml(item.topic)}<small>${escapeHtml(formatLayout(item))} · ${escapeHtml(item.authorizationStatus || "Confirmada")}</small>${item.facilitator ? `<small>Facilitador: ${escapeHtml(item.facilitator)}</small>` : ""}</td>
      <td>${Number(item.attendees)}</td>
      <td>
        <div class="row-actions">
          <button type="button" class="row-button" data-action="email">Correo</button>
          <button type="button" class="row-button" data-action="edit">Editar</button>
          <button type="button" class="row-button delete" data-action="delete">Eliminar</button>
        </div>
      </td>
    `;
    row.querySelector('[data-action="email"]').addEventListener("click", () => {
      showEmailPanel(item.id);
      showView("form");
    });
    row.querySelector('[data-action="edit"]').addEventListener("click", () => editReservation(item.id));
    row.querySelector('[data-action="delete"]').addEventListener("click", () => deleteReservation(item.id));
    elements.historyBody.append(row);
  });
}

function renderSummary() {
  const todayKey = formatDateKey(new Date());
  const weekEndKey = formatDateKey(addDays(state.weekStart, 6));
  const weekStartKey = formatDateKey(state.weekStart);
  elements.summaryTotal.textContent = String(state.reservations.length);
  elements.summaryUpcoming.textContent = String(state.reservations.filter((item) => item.date >= todayKey).length);
  elements.summaryWeek.textContent = String(
    state.reservations.filter((item) => item.date >= weekStartKey && item.date <= weekEndKey).length,
  );
}

function renderDashboard() {
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const currentYear = String(now.getFullYear());
  const period = elements.dashboardPeriod.value;
  const mode = elements.dashboardMode.value;
  const metric = elements.dashboardMetric.value;
  const reservations = state.reservations.filter((item) => {
    if (period === "month") return item.date.startsWith(currentMonth);
    if (period === "year") return item.date.startsWith(currentYear);
    return true;
  });
  const totalHours = reservations.reduce((sum, item) => sum + (calculateHours(item.startTime, item.endTime) || 0), 0);
  const totalPeople = reservations.reduce((sum, item) => sum + Number(item.attendees || 0), 0);
  const activeBrands = new Set(reservations.flatMap(getReservationBrands).filter((brand) => BRAND_OPTIONS.includes(brand)));
  elements.dashboardTotalHours.textContent = formatDashboardNumber(totalHours);
  elements.dashboardTotalPeople.textContent = new Intl.NumberFormat("es-EC").format(totalPeople);
  elements.dashboardActiveBrands.textContent = String(activeBrands.size);
  elements.dashboardUnclassified.classList.add("is-hidden");
  elements.brandDashboardGrid.innerHTML = "";
  elements.analyticsDashboard.innerHTML = "";
  elements.brandDashboardGrid.classList.toggle("is-hidden", mode !== "brands");
  elements.analyticsDashboard.classList.toggle("is-hidden", mode === "brands");

  if (mode === "brands") {
    const brandValues = BRAND_CATALOG.map((brand) => {
      const rows = reservations.filter((item) => getReservationBrands(item).includes(brand.name));
      return {
        brand,
        rows,
        hours: rows.reduce((sum, item) => sum + (calculateHours(item.startTime, item.endTime) || 0), 0),
        people: rows.reduce((sum, item) => sum + Number(item.brandAttendees?.[brand.name] ?? item.attendees ?? 0), 0),
      };
    });
    const measured = applyDashboardMetric(brandValues, metric);
    measured.forEach(({ brand, rows: brandReservations, hours, people, percentage }) => {
      const card = document.createElement("article");
      card.className = `brand-dashboard-card${brandReservations.length ? " has-activity" : ""}`;
      card.innerHTML = `<div class="brand-logo-stage"><img src="${escapeHtml(brand.logo)}" alt="Logo de ${escapeHtml(brand.name)}" loading="lazy" /></div>
        <div class="brand-dashboard-content"><div class="brand-dashboard-title"><h3>${escapeHtml(brand.name)}</h3><strong>${formatDashboardNumber(percentage)}%</strong></div>
        <div class="brand-progress"><span style="width:${Math.min(percentage, 100).toFixed(2)}%"></span></div>
        <div class="brand-metrics"><div><span>Horas</span><strong>${formatDashboardNumber(hours)}</strong></div><div><span>Personas</span><strong>${new Intl.NumberFormat("es-EC").format(people)}</strong></div><div><span>Reservas</span><strong>${brandReservations.length}</strong></div></div></div>`;
      elements.brandDashboardGrid.append(card);
    });
    return;
  }

  const roomNames = Object.values(ROOM_CATALOG).flat().map((room) => room.name);
  if (mode === "rooms") {
    const values = roomNames.map((room) => {
      const rows = reservations.filter((item) => item.room === room);
      return summarizeDashboardRows(room, rows);
    });
    renderMetricAnalyticsGroup(`Uso de aulas · ${dashboardMetricLabel(metric)}`, values, metric);
    return;
  }
  if (mode === "responsibles") {
    const responsibleMap = new Map();
    reservations.forEach((item) => {
      const label = String(item.responsible || "Sin responsable").trim() || "Sin responsable";
      const key = normalizeText(label);
      const current = responsibleMap.get(key) || { label, count: 0, hours: 0, people: 0 };
      current.count += 1;
      current.hours += calculateHours(item.startTime, item.endTime) || 0;
      current.people += Number(item.attendees || 0);
      responsibleMap.set(key, current);
    });
    renderMetricAnalyticsGroup(`Reservas por responsable · ${dashboardMetricLabel(metric)}`, [...responsibleMap.values()], metric);
    return;
  }
  const groups = mode === "motives-brand" ? BRAND_OPTIONS : roomNames;
  groups.forEach((group) => {
    const rows = reservations.filter((item) => mode === "motives-brand" ? getReservationBrands(item).includes(group) : item.room === group);
    if (!rows.length) return;
    const bucket = new Map();
    rows.forEach((item) => {
      const key = mode === "brands-room" ? getReservationBrands(item) : [item.meetingType || item.topic || "Sin clasificar"];
      key.forEach((label) => {
        const current = bucket.get(label) || { label, hours: 0, people: 0, count: 0 };
        current.hours += calculateHours(item.startTime, item.endTime) || 0;
        current.people += mode === "brands-room" || mode === "motives-brand"
          ? Number(item.brandAttendees?.[mode === "motives-brand" ? group : label] ?? item.attendees ?? 0)
          : Number(item.attendees || 0);
        current.count += 1;
        bucket.set(label, current);
      });
    });
    renderMetricAnalyticsGroup(`${group} · ${dashboardMetricLabel(metric)}`, [...bucket.values()], metric);
  });
}

function summarizeDashboardRows(label, rows) {
  return {
    label,
    count: rows.length,
    hours: rows.reduce((sum, item) => sum + (calculateHours(item.startTime, item.endTime) || 0), 0),
    people: rows.reduce((sum, item) => sum + Number(item.attendees || 0), 0),
  };
}

function applyDashboardMetric(values, metric) {
  const totalHours = values.reduce((sum, item) => sum + Number(item.hours || 0), 0);
  const totalPeople = values.reduce((sum, item) => sum + Number(item.people || 0), 0);
  return values.map((item) => {
    const hoursShare = totalHours ? Number(item.hours || 0) / totalHours : 0;
    const peopleShare = totalPeople ? Number(item.people || 0) / totalPeople : 0;
    const percentage = (metric === "hours" ? hoursShare : metric === "people" ? peopleShare : (hoursShare + peopleShare) / 2) * 100;
    return { ...item, percentage, value: percentage };
  });
}

function dashboardMetricLabel(metric) {
  return metric === "hours" ? "por horas" : metric === "people" ? "por personas" : "balance general";
}

function renderMetricAnalyticsGroup(title, values, metric) {
  const measured = applyDashboardMetric(values, metric).map((item) => ({
    ...item,
    detail: `${formatDashboardNumber(item.hours || 0)} horas · ${new Intl.NumberFormat("es-EC").format(item.people || 0)} personas${item.count != null ? ` · ${item.count} reservas` : ""}`,
  }));
  renderAnalyticsGroup(title, measured, 100, "");
}
function formatDashboardNumber(value) {
  return new Intl.NumberFormat("es-EC", { maximumFractionDigits: 1 }).format(Math.round(value * 10) / 10);
}

function renderAnalyticsGroup(title, values, total, unit) {
  const card = document.createElement("article");
  card.className = "analytics-card";
  const sorted = values.filter((item) => item.value > 0).sort((a, b) => b.value - a.value);
  card.innerHTML = `<h3>${escapeHtml(title)}</h3><div class="analytics-bars">${sorted.length ? sorted.map((item) => {
    const percentage = total ? (item.value / total) * 100 : 0;
    return `<div class="analytics-row"><div><span>${escapeHtml(item.label)}</span><strong>${formatDashboardNumber(percentage)}%</strong></div><div class="analytics-track"><span style="width:${Math.min(percentage, 100).toFixed(2)}%"></span></div><small>${item.detail ? escapeHtml(item.detail) : `${formatDashboardNumber(item.value)} ${unit}${item.count != null ? ` · ${item.count} reservas` : ""}`}</small></div>`;
  }).join("") : '<p class="empty-state">Sin información en este período.</p>'}</div>`;
  elements.analyticsDashboard.append(card);
}

function showEmailPanel(id) {
  const item = state.reservations.find((reservation) => reservation.id === id);
  if (!item) return;
  state.activeEmailId = id;
  const subject = `Reserva de aula | ${item.room} | ${formatReservationPeriod(item, formatCompactDate)}`;
  const body = buildEmailBody(item);
  const floorNumber = item.floor.replace(/[^0-9]/g, "");
  elements.emailSubject.value = subject;
  elements.emailBody.value = body;
  elements.emailGreeting.textContent = getEmailGreeting();
  elements.emailName.textContent = item.responsible;
  elements.emailRoomText.textContent = item.room;
  elements.emailFloorNumber.textContent = floorNumber;
  if (item.authorizationStatus === "Pendiente CFC") {
    elements.emailConfirmationMessage.textContent = `Con mucho gusto, registramos tu solicitud para el aula ${item.room}, ubicada en el piso ${floorNumber}. El equipo CFC revisará la disponibilidad y confirmará la autorización.`;
  } else {
    elements.emailConfirmationMessage.textContent = `Con mucho gusto, te confirmo la reserva del aula ${item.room}, ubicada en el piso ${floorNumber}, para el período y el horario indicados.`;
  }
  elements.emailTableTitle.textContent = `RESERVA DE AULA - ${item.floor.toUpperCase()} / ${item.room.toUpperCase()}`;
  elements.emailTableDate.textContent = formatReservationPeriod(item, formatEmailDate);
  elements.emailTableResponsible.textContent = item.responsible.toUpperCase();
  elements.emailTableDepartment.textContent = formatDepartment(item).toUpperCase();
  elements.emailTableTopic.textContent = item.topic.toUpperCase();
  elements.emailTableAttendees.textContent = String(item.attendees);
  elements.emailTableBrandAttendees.textContent = formatBrandAttendees(item).toUpperCase();
  elements.emailTableLayout.textContent = formatLayout(item).toUpperCase();
  elements.emailTableStatus.textContent = (item.authorizationStatus || "Confirmada").toUpperCase();
  elements.emailTableSchedule.textContent = `${item.startTime} - ${item.endTime}`;
  elements.emailTableHours.textContent = formatHours(calculateHours(item.startTime, item.endTime));
  elements.emailTableRequester.textContent = item.responsible.toUpperCase();
  elements.emailEmpty.classList.add("is-hidden");
  elements.emailContent.classList.remove("is-hidden");
}
function hideEmailPanel() {
  state.activeEmailId = null;
  elements.emailContent.classList.add("is-hidden");
  elements.emailEmpty.classList.remove("is-hidden");
}

function buildEmailBody(item) {
  const floorNumber = item.floor.replace(/[^0-9]/g, "");
  const greeting = getEmailGreeting();
  return [
    `${greeting}, ${item.responsible}:`, "",
    item.authorizationStatus === "Pendiente CFC"
      ? `Con mucho gusto, registramos tu solicitud para el aula ${item.room}, ubicada en el piso ${floorNumber}. El equipo CFC revisará la disponibilidad y confirmará la autorización.`
      : `Con mucho gusto, te confirmo la reserva del aula ${item.room}, ubicada en el piso ${floorNumber}, para el período y el horario indicados.`,
    "", `RESERVA DE AULA - ${item.floor.toUpperCase()} / ${item.room.toUpperCase()}`, "DATOS | QUITO",
    `PERÍODO | ${formatReservationPeriod(item, formatEmailDate)}`,
    `RESPONSABLE DE LA RESERVA | ${item.responsible.toUpperCase()}`,
    `DEPARTAMENTO / MARCA | ${formatDepartment(item).toUpperCase()}`,
    `TEMA O MÓDULO | ${item.topic.toUpperCase()}`,
    `N.º DE ASISTENTES | ${item.attendees}`,
    `ASISTENTES POR MARCA | ${formatBrandAttendees(item).toUpperCase()}`,
    `DISTRIBUCIÓN | ${formatLayout(item).toUpperCase()}`,
    `ESTADO | ${(item.authorizationStatus || "Confirmada").toUpperCase()}`,
    `HORARIO | ${item.startTime} - ${item.endTime}`,
    `TOTAL DE HORAS | ${formatHours(calculateHours(item.startTime, item.endTime))}`,
    `SOLICITANTE | ${item.responsible.toUpperCase()}`, "",
    "Por favor, si existiera una cancelación, deberás realizarla con al menos 24 horas de anticipación.", "",
    "Adjunto te comparto las políticas de uso de las aulas y equipos del CFC.", "",
    "Te invitamos a ayudarnos a cuidar estos espacios, que son para el uso de todos.", "",
    "Desde el Departamento de Capacitación, siempre será un gusto servirles.", "",
    "Toma tus precauciones necesarias: no disponemos de parqueaderos. Si vas en auto o moto, puedes encontrar opciones cercanas en la Zona Azul, Metro Parqueos del Estadio o Quicentro Norte.", "",
    "Consultas: ariel.puente@kfc.com.ec | 096 811 9360", "", "Saludos,",
  ].join("\n");
}
function buildEmailHtml(item) {
  const floorNumber = item.floor.replace(/[^0-9]/g, "");
  const hours = formatHours(calculateHours(item.startTime, item.endTime));
  const greeting = getEmailGreeting();
  const row = (label, value, highlighted = false) => `
    <tr>
      <th style="width:44%;padding:7px 8px;color:#fff;background:#8f1537;border:2px solid #111;text-align:left;font-family:Arial,sans-serif;font-size:12px;">${label}</th>
      <td style="padding:7px 8px;color:${highlighted ? "#fff" : "#111"};background:${highlighted ? "#a90d27" : "#fff"};border:2px solid #111;text-align:center;font-family:Arial,sans-serif;font-size:12px;font-weight:700;">${escapeHtml(value)}</td>
    </tr>`;
  return `
    <div style="color:#231f20;font-family:Arial,sans-serif;font-size:14px;line-height:1.5;">
      <p>${escapeHtml(greeting)}, <strong>${escapeHtml(item.responsible)}</strong>:</p>
      <p>${item.authorizationStatus === "Pendiente CFC"
        ? `Con mucho gusto, registramos tu solicitud para el aula <strong>${escapeHtml(item.room)}</strong>, ubicada en el piso <strong>${escapeHtml(floorNumber)}</strong>. El equipo CFC revisará la disponibilidad y confirmará la autorización.`
        : `Con mucho gusto, te confirmo la reserva del aula <strong>${escapeHtml(item.room)}</strong>, ubicada en el piso <strong>${escapeHtml(floorNumber)}</strong>, para el período y el horario indicados.`}</p>
      <table cellpadding="0" cellspacing="0" style="width:100%;max-width:680px;margin:20px 0;border:3px solid #111;border-collapse:collapse;table-layout:fixed;">
        <tr><th colspan="2" style="padding:8px;color:#fff;background:#8f1537;border:2px solid #111;text-align:center;font-family:Arial,sans-serif;font-size:14px;">RESERVA DE AULA - ${escapeHtml(item.floor.toUpperCase())} / ${escapeHtml(item.room.toUpperCase())}</th></tr>
        <tr><th style="width:44%;padding:7px 8px;color:#fff;background:#8f1537;border:2px solid #111;text-align:center;font-family:Arial,sans-serif;font-size:12px;">DATOS</th><th style="padding:7px 8px;color:#fff;background:#681126;border:2px solid #111;text-align:center;font-family:Arial,sans-serif;font-size:12px;">QUITO</th></tr>
        <tr><th style="padding:7px 8px;color:#fff;background:#8f1537;border:2px solid #111;text-align:left;font-family:Arial,sans-serif;font-size:12px;">PERÍODO</th><td style="padding:7px 8px;color:#231f20;background:#d9dde1;border:2px solid #111;text-align:center;font-family:Arial,sans-serif;font-size:12px;font-weight:700;">${escapeHtml(formatReservationPeriod(item, formatEmailDate))}</td></tr>
        ${row("RESPONSABLE DE LA RESERVA", item.responsible.toUpperCase(), true)}
        ${row("DEPARTAMENTO / MARCA", formatDepartment(item).toUpperCase())}
        ${row("TEMA O MÓDULO", item.topic.toUpperCase())}
        ${row("N.º DE ASISTENTES", String(item.attendees))}
        ${row("ASISTENTES POR MARCA", formatBrandAttendees(item).toUpperCase())}
        ${row("DISTRIBUCIÓN", formatLayout(item).toUpperCase())}
        ${row("ESTADO", (item.authorizationStatus || "Confirmada").toUpperCase())}
        ${row("HORARIO", `${item.startTime} - ${item.endTime}`)}
        ${row("TOTAL DE HORAS", hours)}
        ${row("SOLICITANTE", item.responsible.toUpperCase())}
      </table>
      <p>Por favor, si existiera una cancelación, deberás realizarla con al menos 24 horas de anticipación.</p>
      <p><strong>Adjunto te comparto las políticas de uso de las aulas y equipos del CFC.</strong></p>
      <p>Te invitamos a ayudarnos a cuidar estos espacios, que son para el uso de todos.</p>
      <p>Desde el Departamento de Capacitación, <strong>siempre será un gusto servirles</strong>.</p>
      <p><strong>Toma tus precauciones necesarias: no disponemos de parqueaderos.</strong> Si vas en auto o moto, puedes encontrar opciones cercanas en la Zona Azul, Metro Parqueos del Estadio o Quicentro Norte.</p>
      <p>Consultas: <a href="mailto:ariel.puente@kfc.com.ec">ariel.puente@kfc.com.ec</a> · <a href="tel:+593968119360">096 811 9360</a></p>
      <p>Saludos,</p>
    </div>`;
}

async function copyEmailMessage() {
  const item = state.reservations.find((reservation) => reservation.id === state.activeEmailId);
  if (!item) return;
  const copied = await copyFormattedEmailToClipboard(item);
  showToast(copied ? "Correo con formato copiado. Pégalo en Outlook o Gmail." : "Se copió la versión en texto del correo.");
}

async function copyFormattedEmailToClipboard(item) {
  const text = elements.emailBody.value;
  const html = buildEmailHtml(item);
  try {
    if (navigator.clipboard?.write && window.ClipboardItem) {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([text], { type: "text/plain" }),
        }),
      ]);
    } else {
      await navigator.clipboard.writeText(text);
    }
    return true;
  } catch {
    elements.emailBody.select();
    document.execCommand("copy");
    return false;
  }
}

async function openFormattedEmail() {
  const item = state.reservations.find((reservation) => reservation.id === state.activeEmailId);
  if (!item) return;
  const copied = await copyFormattedEmailToClipboard(item);
  const subject = encodeURIComponent(elements.emailSubject.value);
  showToast(copied ? "Formato copiado. Pégalo con Ctrl + V en el correo." : "Texto copiado. Pégalo con Ctrl + V en el correo.");
  window.location.href = `mailto:?subject=${subject}`;
}

function exportWeeklyPdf() {
  const weekStart = getStartOfWeek(new Date());
  const weekEnd = addDays(weekStart, 6);
  const startKey = formatDateKey(weekStart);
  const endKey = formatDateKey(weekEnd);
  const rows = state.reservations.filter((item) => item.date >= startKey && item.date <= endKey).sort(compareReservations);
  if (!rows.length) return showToast("No hay reservas registradas para esta semana.");
  if (!window.jspdf?.jsPDF) return showToast("No se pudo preparar el PDF. Actualiza la página e inténtalo nuevamente.");
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  doc.setFillColor(143, 21, 55);
  doc.rect(0, 0, 297, 22, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("RESERVAS SEMANALES DE AULAS CFC", 10, 10);
  doc.setFontSize(9);
  doc.text(`${formatCompactDate(startKey)} al ${formatCompactDate(endKey)} · ${rows.length} reservas`, 10, 17);
  const body = rows.map((item) => [
    formatCompactDate(item.date), `${item.startTime}–${item.endTime}`, `${item.floor} / ${item.room}`,
    item.responsible, formatDepartment(item), item.topic, String(item.attendees), formatLayout(item), item.authorizationStatus || "Confirmada",
  ]);
  doc.autoTable({
    startY: 26,
    head: [["Fecha", "Horario", "Aula", "Responsable", "Marca(s)", "Motivo", "Personas", "Distribución", "Estado"]],
    body,
    theme: "grid",
    styles: { font: "helvetica", fontSize: Math.max(5.5, 8 - rows.length * 0.08), cellPadding: rows.length > 14 ? 1 : 1.8, overflow: "linebreak", valign: "middle" },
    headStyles: { fillColor: [200, 16, 46], textColor: 255, fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 20 }, 1: { cellWidth: 20 }, 2: { cellWidth: 33 }, 3: { cellWidth: 30 }, 4: { cellWidth: 42 }, 5: { cellWidth: 39 }, 6: { cellWidth: 16 }, 7: { cellWidth: 25 }, 8: { cellWidth: 29 } },
    margin: { left: 8, right: 8 },
  });
  if (doc.getNumberOfPages() > 1) {
    for (let page = doc.getNumberOfPages(); page > 1; page -= 1) doc.deletePage(page);
  }
  doc.save(`reservas-semana-${startKey}.pdf`);
  showToast("PDF semanal descargado.");
}

async function exportExcel() {
  if (!state.reservations.length) {
    showToast("No hay reservas para descargar.");
    return;
  }
  if (!window.ExcelJS) {
    showToast("No se pudo preparar el archivo de Excel. Actualiza la página e inténtalo nuevamente.");
    return;
  }

  const button = document.querySelector("#export-excel");
  const originalLabel = button.textContent;
  button.disabled = true;
  button.textContent = "Preparando Excel…";

  try {
    const workbook = new window.ExcelJS.Workbook();
    workbook.creator = "Centro de Formación Continua";
    workbook.company = "Grupo KFC";
    workbook.title = "Historial de reservas de aulas CFC";
    workbook.subject = "Listado completo de reservas";
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet("Reservas", {
      views: [{ state: "frozen", ySplit: 4 }],
      pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    });
    const headers = [
      "Código",
      "Fecha",
      "Día",
      "Piso",
      "Aula",
      "Tipo de aula",
      "Aforo máximo",
      "Hora de inicio",
      "Hora de fin",
      "Total de horas",
      "Responsable",
      "Marca(s) / departamento",
      "Asistentes por marca",
      "Departamento CAR",
      "Motivo / tema",
      "Distribución del aula",
      "N.° de asistentes",
      "Facilitador",
      "Observaciones",
      "Autorización",
      "Estado",
    ];
    const columnWidths = [28, 13, 13, 11, 24, 24, 14, 15, 13, 15, 25, 30, 34, 24, 30, 20, 17, 24, 38, 18, 14];

    worksheet.mergeCells(1, 1, 1, headers.length);
    const titleCell = worksheet.getCell("A1");
    titleCell.value = "HISTORIAL DE RESERVAS DE AULAS CFC";
    titleCell.font = { name: "Arial", size: 16, bold: true, color: { argb: "FFFFFFFF" } };
    titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF231F20" } };
    titleCell.alignment = { horizontal: "center", vertical: "middle" };
    worksheet.getRow(1).height = 28;

    worksheet.mergeCells(2, 1, 2, headers.length);
    const subtitleCell = worksheet.getCell("A2");
    subtitleCell.value = `Generado el ${new Intl.DateTimeFormat("es-EC", { dateStyle: "long", timeStyle: "short" }).format(new Date())} · ${state.reservations.length} ${state.reservations.length === 1 ? "reserva" : "reservas"}`;
    subtitleCell.font = { name: "Arial", size: 10, italic: true, color: { argb: "FF5F5B5D" } };
    subtitleCell.alignment = { horizontal: "left", vertical: "middle" };
    worksheet.getRow(2).height = 22;
    worksheet.getRow(3).height = 8;

    const headerRow = worksheet.getRow(4);
    headerRow.values = headers;
    headerRow.height = 32;
    headerRow.eachCell((cell) => {
      cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFC8102E" } };
      cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      cell.border = {
        top: { style: "thin", color: { argb: "FF9E0B24" } },
        left: { style: "thin", color: { argb: "FFFFFFFF" } },
        bottom: { style: "thin", color: { argb: "FF9E0B24" } },
        right: { style: "thin", color: { argb: "FFFFFFFF" } },
      };
    });

    const now = new Date();
    [...state.reservations].sort(compareReservations).forEach((item, index) => {
      const roomDetails = getRoomDetails(item.floor, item.room);
      const reservationEnd = new Date(`${item.date}T${item.endTime}:00`);
      const row = worksheet.addRow([
        item.id,
        new Date(`${item.date}T12:00:00`),
        new Intl.DateTimeFormat("es-EC", { weekday: "long" })
          .format(new Date(`${item.date}T12:00:00`))
          .replace(/^./, (letter) => letter.toUpperCase()),
        item.floor,
        item.room,
        roomDetails?.type || "",
        roomDetails?.capacity || "",
        item.startTime,
        item.endTime,
        calculateHours(item.startTime, item.endTime) || 0,
        item.responsible || "",
        formatDepartment(item),
        formatBrandAttendees(item),
        item.carDepartment || "",
        item.topic || "",
        formatLayout(item),
        Number(item.attendees || 0),
        item.facilitator || "",
        item.notes || "",
        item.authorizationStatus || "Confirmada",
        reservationEnd < now ? "Finalizada" : "Próxima",
      ]);
      row.height = 30;
      row.eachCell({ includeEmpty: true }, (cell) => {
        cell.font = { name: "Arial", size: 10, color: { argb: "FF231F20" } };
        cell.alignment = { vertical: "middle", wrapText: true };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: index % 2 === 0 ? "FFFFFFFF" : "FFF7F4F5" },
        };
        cell.border = {
          bottom: { style: "hair", color: { argb: "FFD8D2D4" } },
          right: { style: "hair", color: { argb: "FFE5E0E2" } },
        };
      });
      row.getCell(2).numFmt = "dd/mm/yyyy";
      row.getCell(7).numFmt = "#,##0";
      row.getCell(10).numFmt = "0.0";
      row.getCell(15).numFmt = "#,##0";
      [2, 3, 4, 7, 8, 9, 10, 15, 18].forEach((column) => {
        row.getCell(column).alignment = { ...row.getCell(column).alignment, horizontal: "center" };
      });
    });

    worksheet.columns.forEach((column, index) => {
      column.width = columnWidths[index];
    });
    worksheet.autoFilter = { from: { row: 4, column: 1 }, to: { row: Math.max(4, worksheet.rowCount), column: headers.length } };
    worksheet.getColumn(1).hidden = true;

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `reservas-cfc-${formatDateKey(new Date())}.xlsx`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    showToast("Archivo de Excel descargado.");
  } catch (error) {
    console.error("No se pudo generar el archivo de Excel.", error);
    showToast("No se pudo generar el archivo de Excel. Inténtalo nuevamente.");
  } finally {
    button.disabled = false;
    button.textContent = originalLabel;
  }
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("is-visible");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => elements.toast.classList.remove("is-visible"), 3000);
}

function compareReservations(a, b) {
  return `${a.date} ${a.startTime} ${a.room}`.localeCompare(`${b.date} ${b.startTime} ${b.room}`);
}

function createId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `res-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function parseLocalDate(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatLongDate(dateKey) {
  return new Intl.DateTimeFormat("es-EC", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parseLocalDate(dateKey));
}

function formatEmailDate(dateKey) {
  const date = parseLocalDate(dateKey);
  const weekday = new Intl.DateTimeFormat("es-EC", { weekday: "long" }).format(date).toUpperCase();
  const numericDate = new Intl.DateTimeFormat("es-EC", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
  return `${weekday}: ${numericDate}`;
}

function formatReservationPeriod(item, formatter) {
  if (Array.isArray(item.seriesDates) && item.seriesDates.length > 1) {
    return item.seriesDates.map(formatter).join(" · ");
  }
  const startDate = item.seriesStart || item.date;
  const endDate = item.seriesEnd || item.date;
  return startDate === endDate ? formatter(startDate) : `${formatter(startDate)} AL ${formatter(endDate)}`;
}

function getEmailGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

function formatCompactDate(dateKey) {
  return new Intl.DateTimeFormat("es-EC", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parseLocalDate(dateKey));
}

function formatShortDate(date) {
  return new Intl.DateTimeFormat("es-EC", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function getStartOfWeek(date) {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const day = result.getDay();
  result.setDate(result.getDate() - (day === 0 ? 6 : day - 1));
  return result;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
