# Encuadre: requisitos sobre el formulario (issue/SRV-2)

1. **Para qué sirve**: el ciudadano ve qué llevar y cuánto cuesta antes de llenar el formulario.
2. **Qué bloquea y qué avisa**: nada bloquea; es informativo. Avisa: «Folio real: desde 166 Bs (sube según la cantidad de hojas)» + 3 requisitos; «Información rápida: desde 136 Bs» + 2 requisitos.
3. **Terminado cuando**: en móvil y escritorio se ven dos tarjetas con requisitos y precio entre la cabecera y el formulario, fuera del `<form>`, con el texto de Omar; el PDF no cambia.
4. **Tamaño**: P.

Aceptado por Omar el 2026-12-16 (los requisitos no van en el PDF).

## Suposiciones
- «Folio real» = servicio «Folio real actualizado»; «Información rápida» = «Informe rápido».
- Las dos tarjetas se muestran siempre, sin depender del servicio elegido.
- «formulario debajo» → «formulario de abajo».
- Propiedad, Alodial y Gravamen sin requisitos ni precio por ahora.
