# Historial de versiones

## 3.3.0 — 7 de diciembre de 2026

- Se eliminaron las referencias explicativas a “Multimarca” del Dashboard.
- Se incorporó un selector de balance general, solo horas o solo personas; el balance general pondera horas y personas en partes iguales.
- Se normalizaron los motivos históricos para evitar duplicados por mayúsculas, tildes o variantes de escritura.
- Todas las variantes de inducción se unifican como “Inducción corporativa” y las reuniones se clasifican como “Otro”.
- Se eliminó “Reunión” de la lista de motivos; ahora debe detallarse mediante la opción “Otro”.
- Las aulas se seleccionan directamente desde las tarjetas visuales por piso y las que requieren autorización tienen una advertencia destacada.
- Atenea asigna automáticamente la distribución “Aula”, Platón queda sin distribución y Sócrates usa “Sala de reuniones”.
- Se añadió un calendario visual para seleccionar hasta siete fechas en una sola vista.
- RRHH se eliminó como marca independiente y sus registros se migran automáticamente a CAR — Recursos Humanos.

## 3.2.1 — 4 de diciembre de 2026

- Se corrigió la superposición entre el nombre de las aulas y sus aforos en la guía de pisos.
- El nombre, el aforo y el tipo de cada aula ahora se muestran en líneas separadas.
- Las tarjetas de los pisos tienen mayor ancho y se adaptan correctamente a pantallas pequeñas.

## 3.2.0 — 4 de diciembre de 2026

- Se añadió la vista “Reservas por responsable” al Dashboard.
- El porcentaje se calcula según la participación de cada responsable en el total de reservas del período seleccionado.
- Cada responsable muestra también su cantidad de reservas, horas reservadas y asistentes acumulados.

## 3.1.0 — 4 de diciembre de 2026

- La guía de espacios muestra todas las aulas agrupadas por piso, con su tipo y aforo individual.
- Platón y Aristóteles aparecen identificadas en la guía como espacios que requieren autorización del CFC.
- Se añadió la marca El Español a las reservas, distribución de asistentes, correos, Excel y dashboards.
- Se incorporó el logo de El Español con fondo transparente y relieve 3D.

## 3.0.0 — 2 de diciembre de 2026

- Se habilitó la selección de hasta siete fechas consecutivas o separadas.
- Se bloquearon fines de semana y feriados nacionales del Ecuador, además del feriado local de Quito, con un correo preparado para solicitar excepciones.
- Platón y Aristóteles requieren aceptación y quedan como solicitudes pendientes de autorización del equipo CFC.
- Aristóteles exige un mínimo de 40 asistentes.
- Se agregó una guía visible de pisos, aulas, aforos y requisitos de autorización.
- Las reservas multimarca ahora registran asistentes por marca y calculan automáticamente el total.
- Se incorporaron motivos de reunión y distribuciones del aula mediante listas desplegables.
- El correo incluye estado, distribución, asistentes por marca, contacto del CFC y advertencia sobre parqueaderos.
- Se amplió el Dashboard con análisis por aula, motivo y marca.
- Se añadió la descarga del Excel completo y del PDF semanal en formato horizontal de una página.
- Se optimizó la interfaz completa para teléfonos y pantallas pequeñas.

## 2.3.0 — 26 de octubre de 2026

- Se agregó una pestaña Dashboard con balance total de horas, personas y marcas activas.
- Se incorporaron indicadores por marca con porcentaje de uso, horas, personas y reservas.
- Las reservas ahora permiten seleccionar una o varias marcas y acreditan la información completa a cada una.
- El balance general evita duplicar horas y personas en reservas multimarca.
- Baskin Robbins se actualizó a “Baskin Robbins & Cinnabon”.
- Se añadieron logos transparentes con relieve 3D para todas las marcas, RRHH y CAR.

## 2.2.1 — 22 de octubre de 2026

- Se ajustó el cierre del correo para decir “siempre será un gusto servirles”.

## 2.2.0 — 21 de octubre de 2026

- Se sustituyó el campo libre de departamento o marca por una lista desplegable con las marcas autorizadas.
- Al seleccionar CAR, aparece un campo obligatorio para especificar el departamento.
- La marca y el departamento de CAR se muestran correctamente en calendarios, historial, correo y CSV.
- El saludo del correo cambia entre “Buenos días”, “Buenas tardes” y “Buenas noches” según la hora local.
- El texto inicial del correo ahora comienza con “Con mucho gusto”.

## 2.1.0 — 17 de octubre de 2026

- Se agregó la selección de fecha inicial y fecha final para reservar hasta siete días consecutivos en una sola operación.
- Cada día del período se registra y aparece individualmente en los calendarios semanal y mensual.
- La disponibilidad se valida para todo el período antes de guardar; si existe un conflicto, no se crea una reserva parcial.
- El correo de confirmación muestra el período completo cuando la reserva incluye varios días.

## 2.0.0 — 17 de octubre de 2026

- Se incorporó almacenamiento centralizado mediante Netlify Blobs para compartir reservas entre dispositivos.
- Las altas, ediciones y eliminaciones se guardan en una función del sitio y se reflejan automáticamente cada cuatro segundos.
- Se agregó migración inicial de las reservas locales existentes al almacenamiento compartido.
- El modo local se conserva como respaldo cuando se abre la aplicación fuera de Netlify.

## 1.5.0 — 17 de octubre de 2026

- Se reforzó la persistencia local para que una reserva, edición o eliminación solo se refleje después de guardarse correctamente en el navegador.
- Las reservas permanecen disponibles después de cerrar o recargar la página.
- Los cambios se sincronizan automáticamente entre pestañas abiertas del mismo navegador.
- Se documentó la diferencia entre almacenamiento local y un calendario compartido entre varios equipos.

## 1.4.1 — 17 de octubre de 2026

- La celda con la fecha del correo ahora utiliza un fondo gris claro y texto oscuro para mejorar su legibilidad.
- El nuevo contraste se aplica tanto a la vista previa como al cuadro copiado para Outlook o Gmail.

## 1.4.0 — 17 de octubre de 2026

- El formulario se reinicia automáticamente después de guardar o actualizar una reserva y queda listo para el siguiente registro.
- Las tarjetas del calendario semanal ahora muestran la marca o departamento que realizó la reserva.
- Las reservas del calendario mensual ahora muestran la marca o departamento junto con el número de asistentes.

## 1.3.0 — 17 de octubre de 2026

- Se eliminó la descarga automática de archivos `.eml` que generaba la advertencia de seguridad del navegador.
- El botón de correo ahora copia el cuadro con formato y abre la aplicación de correo con el asunto preparado.
- Se añadieron dos logotipos independientes, transparentes y con relieve 3D sutil en las esquinas superiores.
- Los logotipos se muestran directamente sobre la franja institucional, sin recuadros blancos.

## 1.2.0 — 17 de octubre de 2026

- Se cambió la ubicación del correo de Guayaquil a Quito.
- La tabla del correo ahora utiliza el color conchevino institucional y texto blanco en las celdas destacadas.
- Se agregó la generación de borradores `.eml` con formato HTML para Outlook.
- Se sustituyó el indicador de guardado y la versión visible por el logotipo institucional.
- Se incorporó un logotipo transparente con relieve 3D sutil.
- Las tarjetas semanales ahora muestran el piso y la cantidad reservada de asistentes.
- Se agregó un calendario mensual con total de reservas, asistentes y aulas utilizadas.
- Las entregas estables se conservan en carpetas separadas por versión.

## 1.1.0 — 17 de octubre de 2026

- Se incorporó el logo proporcionado y la paleta institucional roja, negra, gris y blanca.
- Se actualizaron los nombres, tipos y aforos máximos de las siete aulas.
- Se agregó validación para impedir reservas que superen el aforo del aula.
- El correo ahora presenta una tabla visual con el detalle de la reserva.
- Se agregó copiado enriquecido para pegar el correo con formato en Outlook o Gmail.
- Se corrigieron tildes, mayúsculas y redacción de los textos visibles.

## 1.0.0 — 17 de octubre de 2026

- Primera versión funcional.
- Registro de reservas por fecha, piso, aula y horario.
- Aulas configuradas para los pisos 1 a 4.
- Detección de cruces de horario para una misma aula.
- Calendario semanal con filtros.
- Historial con búsqueda, edición y eliminación.
- Mensaje para correo listo para copiar o abrir en el cliente de correo.
- Descarga del historial en formato CSV.
- Persistencia local en el navegador.

## v2.3.1 - 26 de octubre de 2026

- Los logotipos del Dashboard permanecen nítidos aunque la marca todavía no tenga actividad.
- Todos los logotipos se ajustan dentro de su tarjeta sin invadir el nombre, el porcentaje ni las métricas.

## v2.4.0 - 13 de noviembre de 2026

- Se reemplazó la descarga CSV por un archivo Excel real con todas las reservas.
- El archivo incluye filtros, encabezados fijos, columnas ajustadas y datos completos de aula, marcas, responsable, asistentes y estado.
