# Reservas de aulas CFC

Aplicación web local para registrar y consultar reservas de aulas por fecha.

## Uso

1. Abre `index.html` en un navegador moderno.
2. En **Nueva reserva**, selecciona una o varias fechas, elige el aula directamente desde la guía visual por piso y completa el horario.
3. Completa los datos de la actividad y guarda la reserva. El formulario se limpiará automáticamente para registrar la siguiente.
4. Copia el mensaje preparado o usa **Copiar formato y abrir correo**. Cuando se abra Outlook u otra aplicación de correo, pega el cuadro con **Ctrl + V**.

En la versión publicada en Netlify, las reservas se almacenan de forma compartida mediante Netlify Blobs. Las altas, ediciones y eliminaciones quedan disponibles para todos los dispositivos y la aplicación consulta cambios automáticamente cada cuatro segundos. La primera apertura también migra las reservas locales existentes al almacenamiento compartido.

Si se abre directamente el archivo `index.html` desde una computadora, la aplicación continúa utilizando el almacenamiento local de ese navegador como modo de respaldo. Para compartir una copia completa del historial, usa **Descargar Excel**.

## Publicación en Netlify

El repositorio incluye `netlify.toml`, una función en `netlify/functions/reservations.mjs` y la dependencia oficial `@netlify/blobs`. En Netlify no se necesita comando de compilación y el directorio de publicación es `.`.

Los calendarios semanal y mensual incluyen la marca o departamento de cada reserva. El calendario mensual también muestra el total de reservas, asistentes y aulas utilizadas. La opción **Copiar formato y abrir correo** coloca el cuadro completo en el portapapeles y abre la aplicación de correo sin descargar archivos que activen advertencias del navegador.

El Dashboard permite comparar el balance general —una ponderación equilibrada entre horas y personas— o analizar únicamente horas o personas. Los motivos históricos se normalizan automáticamente: las inducciones se muestran como **Inducción corporativa**, las reuniones como **Otro** y RRHH se integra en **CAR — Recursos Humanos**.

## Espacios configurados

- Piso 1: Atenea (Centro de cómputo, 24 personas) y Manuela Sáenz (Sala de capacitación, 60 personas).
- Piso 2: Albert Einstein (Sala de capacitación, 40 personas) y Platón (Sala de meditación, 25 personas).
- Piso 3: Sócrates (Sala de conferencias, 12 personas) y Leonardo da Vinci (Sala multiuso, 25 personas).
- Piso 4: Aristóteles (Auditorio, 105 personas).

## Versionado

El archivo `CHANGELOG.md` registra los cambios. Cada entrega estable se conserva en el historial Git y en una carpeta independiente dentro de `versiones`.
