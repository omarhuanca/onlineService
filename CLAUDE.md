# officialRecord

Formulario web para que ciudadanos llenen el **FORM. DDRR DJ 003** (Declaración jurada, distribución gratuita, solicitud de servicios en línea, Derechos Reales de Bolivia) y descarguen el PDF para imprimir y firmar.

## Decisiones
- 2026-12-03 (Omar): solo ciudadanos directos (no oficinas ni gestoras). Sin backend ni base de datos: el PDF se genera en el navegador con `pdf-lib`. Los datos no se guardan ni se envían.
- 2026-12-03 (Omar): la **Parte 1** (autorización a un tercero) queda fuera de esta etapa. Solo Parte 2 + servicios.
- 2026-12-03 (Omar): el formato a previsualizar y descargar es el del PDF `formularioFolio.pdf` (última versión recibida; se compararon 3 versiones: caja de huella dividida en dos, "Expedida" con mayúscula y caja de dirección de UN solo renglón). A4, una página, incluye la Parte 1 impresa en blanco para llenar a mano. Se redibuja con `pdf-lib` midiendo el original (textos, cajas, escudo); NO se rellena encima porque los PDF de ejemplo traen datos reales de una persona. Las cajas sin dato (EXP, N.º testimonio, matrículas 2-4, huella, firma) quedan en blanco.

- 2026-12-03 (Omar): se quita el N.º de testimonio; el lugar es fijo: Cochabamba (sin input).

- 2026-12-03 (Omar): el servicio solicitado es de elección única (radio button), una de las 5 opciones.

- 2026-12-03 (Omar): se quita "Expedido en"; el celular es opcional.

- 2026-12-03 (Omar): la matrícula es un solo input, solo números (antes eran varias).

- 2026-12-03 (Omar): la matrícula tiene formato `3.##.#.##.#######` (12 dígitos tras el 3 fijo; puntos automáticos; cambió el 2026-12-03, antes tenía un `#.` más).

- 2026-12-03 (Omar): el botón principal es "Ver vista previa"; la descarga se hace desde la vista previa. La vista previa dibuja el PDF real con `pdfjs-dist` (no un iframe, que no funciona en Android/iOS).

- 2026-12-03 (Omar): la fecha no puede ser anterior a hoy (`min` en el input + validación al enviar).

- 2026-12-08 (Omar): toda la letra del PDF sube 2 pt (texto 10 → 12 pt, títulos 12 → 14 pt). Ya no cabe en las posiciones medidas del original: `pdf.ts` maqueta de arriba abajo con un cursor sobre la misma rejilla de 8 columnas, con márgenes de 42 pt. Se mantienen los textos, las cajas y el orden del original.

- 2026-12-08 (Omar): se quita del PDF el texto «FORMULARIO DE USO GRATUITO» (pie, a la izquierda).

- 2026-12-03 (Omar): el archivo se llama `<matrícula>_<fecha>.pdf` (ej. `3.01.0.23.1234567_2026-12-03.pdf`) para distinguir descargas.
- 2026-12-16 (Omar): sobre el formulario (fuera del `<form>`, no en el PDF) se muestran los requisitos y precio básico de Folio real (166 Bs) e Información rápida (136 Bs); datos en `REQUISITOS` de `form.ts`.

## Estructura
- `src/lib/form.ts`: modelo, servicios, validación.
- `src/lib/pdf.ts`: generador del PDF con el formato oficial (carga dinámica desde `App.tsx`); `src/lib/escudo.ts`: escudo en base64.
- `src/App.tsx`: formulario (mobile first).
- `src/Preview.tsx`: modal de vista previa (pdf.js, carga diferida) con botón de descarga; `src/lib/download.ts`: descarga.

## Comandos
`npm run dev` · `npm test` · `npm run build` · `npm run lint`

## Abierto
- El original rotula el servicio "3) INFORME RÁPIDO" (repite el 3); se mantuvo idéntico. Confirmar si debe ser 5).
- No guardar los PDF de ejemplo en el repo: traen datos personales reales (nombre, C.I., celular, dirección) que NO se copian.
- Probar la descarga/impresión en iOS Safari y Android reales.
- Sin E2E ni despliegue todavía.
