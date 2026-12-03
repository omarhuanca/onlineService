import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import { LUGAR, formatDateEs, type FormData, type ServiceKey } from './form'
import { ESCUDO_PNG_BASE64 } from './escudo'

/**
 * Reproduce el formato oficial FORM. DDRR DJ 003 (A4, una página), medido sobre el PDF original
 * `plantillaFormularioFolio.pdf`. El original trae datos de ejemplo de una persona real impresos en el contenido,
 * por eso NO se rellena encima de él: se redibuja vacío y solo se escriben los datos del usuario.
 *
 * Coordenadas: los textos usan la línea base medida desde ARRIBA (`top`); las cajas usan coordenadas PDF (desde abajo).
 */
const W = 595.304
const H = 841.89
const BLACK = rgb(0, 0, 0)

// [texto, x, línea base desde arriba, tamaño]
const STATIC_TEXT: [string, number, number, number][] = [
  ['DECLARACIÓN JURADA', 229.6, 93, 12],
  ['FORMULARIO DE DISTRIBUCIÓN GRATUITA', 173.8, 106.8, 12],
  ['SOLICITUD DE SERVICIOS EN LINEA', 195.6, 120.6, 12],
  ['IDENTIFICACIÓN DEL USUARIO', 59.5, 140.4, 12],
  ['FORM. DDRR DJ 003', 403.3, 140.4, 12],
  ['1. ESTA PRIMERA PARTE DEBE SER LLENADA SOLAMENTE POR EL (LA) PROPIETARIO (A) QUE', 56.8, 155.7, 10],
  ['AUTORIZA A SOLICITUD A FAVOR DE UN TERCERO.', 56.8, 167.2, 10],
  ['Señor (a):', 59.5, 182, 10],
  ['Registrador (a) de Derechos Reales', 59.5, 193.6, 10],
  ['Presente.-', 59.5, 205.1, 10],
  ['Por la presente autorizo al (la) señor (a) ……………………… con C.I. N.º ……………', 59.5, 216.7, 10],
  ['Expedida en ………….. recabar, información de “servicios en linea” (de propiedad, alodial, gravamen y Folio Real)', 59.5, 228.2, 10],
  ['Y para así conste y surta efectos correspondientes y oportunos, firma en constancia.', 59.5, 239.8, 10],
  ['MATRICULA Nº', 59.5, 251.3, 10],
  ['…………………………………….', 59.5, 330.1, 12],
  ['FIRMA DEL PROPIETARIO', 87.5, 348.1, 10],
  ['HUELLA DIGITAL', 399.6, 349.9, 12],
  ['PULGAR IZQUIERDO( ) PULGAR DERECHO( )', 324.1, 367.4, 10],
  ['2.- ESTA SEGUNDA PARTE DEBE SER LLENADA SOLAMENTE POR EL PROPIETARIO QUE SOLICITA LA', 56.8, 384.4, 10],
  ['INFORMACIÓN DE MANERA PERSONAL', 56.8, 396, 10],
  ['NOMBRE', 56.8, 419.1, 10],
  ['C.I. N', 297.7, 419.1, 10],
  ['EXP', 418.1, 419.1, 10],
  ['N.º MATRICULA (S)', 56.8, 442.2, 10],
  ['Nº', 59.5, 514.4, 8],
  ['TESTIMONIO', 59.5, 523.6, 8],
  ['Nro', 180, 515.3, 9],
  ['CELULAR', 180, 525.6, 9],
  ['DIRECCIÓN', 300.4, 515.3, 9],
  ['1) DE PROPIEDAD', 59.5, 570.2, 8],
  ['2) ALODIAL', 240.2, 570.2, 8],
  ['3) GRAVAMEN', 420.9, 570.2, 8],
  ['4) FOLIO REAL', 59.5, 599.8, 8],
  ['ACTUALIZADO', 59.5, 609, 8],
  ['3) INFORME', 240.2, 599.8, 8],
  ['RÁPIDO', 240.2, 609, 8],
  ['JURO LA EXACTITUD Y VERACIDAD DE LOS DATOS DECLARADOS EN EL PRESENTE FORMULARIO', 56.8, 631.4, 10],
  ['A LA FECHA DE SU PRESENTACIÓN.', 56.8, 642.9, 10],
  ['LUGAR Y', 59.5, 669.3, 10],
  ['FECHA', 119.8, 669.3, 10],
  ['FORMULARIO DE USO GRATUITO', 59.5, 704.4, 10],
  ['Amparado en el Art. 24 de la Constitución Política del Estado', 59.5, 721.9, 10],
  ['Plurinacional de Bolivia)', 59.5, 733.5, 10],
  ['Ap. Con resolución Administrativa N.º 5612011', 59.5, 751, 10],
  ['FIRMA DEL (A) PROPIETARIO (A)', 372.5, 768.6, 10],
]

// Cajas [x1, x2, yAbajo, yArriba] en coordenadas PDF.
type Box = [number, number, number, number]
const BOXES: Box[] = [
  [378, 539.1, 695.09, 715.39], // FORM. DDRR DJ 003
  [56.7, 539.1, 466.39, 671.99], // marco de la parte 1
  [86.8, 237.4, 564.89, 585.19], // matrícula (parte 1)
  [357.9, 508.5, 505.49, 585.19], // huella digital
  [116.9, 297.6, 378.99, 397.09], // matrícula 1
  [357.9, 539.1, 378.99, 397.09], // matrícula 2
  [116.9, 297.6, 349.39, 367.49], // matrícula 3
  [357.9, 539.1, 349.39, 367.49], // matrícula 4
  [116.9, 177.2, 310.69, 337.89], // N.º testimonio
  [237.4, 297.6, 310.69, 337.89], // N.º celular
  [357.9, 539.1, 310.69, 337.89], // dirección (un solo renglón)
  [147, 207.3, 263.99, 282.09], // 1) propiedad
  [297.6, 357.9, 263.99, 282.09], // 2) alodial
  [478.3, 539.1, 263.99, 282.09], // 3) gravamen
  [147, 207.3, 219.39, 252.49], // 4) folio real
  [297.6, 357.9, 219.39, 252.49], // informe rápido
  [357.9, 539.1, 84.99, 184.79], // firma del propietario
]

const SERVICE_BOX: Record<ServiceKey, Box> = {
  propiedad: BOXES[11],
  alodial: BOXES[12],
  gravamen: BOXES[13],
  folioReal: BOXES[14],
  informeRapido: BOXES[15],
}

function wrap(text: string, font: PDFFont, size: number, maxW: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const test = line ? `${line} ${word}` : word
    if (font.widthOfTextAtSize(test, size) <= maxW) line = test
    else {
      if (line) lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  return lines
}

export async function buildPdf(data: FormData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  pdf.setTitle('Formulario de distribución gratuita - FORM. DDRR DJ 003')
  const page: PDFPage = pdf.addPage([W, H])
  const font = await pdf.embedFont(StandardFonts.TimesRoman)
  const supported = new Set(font.getCharacterSet())
  // Las fuentes estándar solo codifican WinAnsi: lo demás (emojis, etc.) se reemplaza por "?".
  const clean = (s: string) => [...s.replace(/\s+/g, ' ').trim()].map((c) => (supported.has(c.codePointAt(0)!) ? c : '?')).join('')

  const text = (s: string, x: number, top: number, size: number) =>
    page.drawText(s, { x, y: H - top, size, font, color: BLACK })
  // Texto de usuario que se reduce hasta caber en `maxW`.
  const fit = (s: string, x: number, top: number, size: number, maxW: number) => {
    let sz = size
    while (sz > 6 && font.widthOfTextAtSize(s, sz) > maxW) sz -= 0.5
    let out = s
    while (out.length > 1 && font.widthOfTextAtSize(out, sz) > maxW) out = out.slice(0, -1) // último recurso: recortar
    text(out, x, top, sz)
  }

  const escudo = await pdf.embedPng(ESCUDO_PNG_BASE64)
  page.drawImage(escudo, { x: 86, y: 735.239, width: 34.1, height: 25.85 })

  // Subrayados del encabezado
  page.drawLine({ start: { x: 195.55, y: 719.889 }, end: { x: 399.85, y: 719.889 }, thickness: 0.7, color: BLACK })
  page.drawLine({ start: { x: 59.55, y: 700.089 }, end: { x: 238.35, y: 700.089 }, thickness: 0.7, color: BLACK })

  for (const [x1, x2, y1, y2] of BOXES) {
    page.drawRectangle({ x: x1, y: y1, width: x2 - x1, height: y2 - y1, borderColor: BLACK, borderWidth: 0.5 })
  }
  // División de la caja de huella digital (pulgar izquierdo | pulgar derecho)
  page.drawLine({ start: { x: 433.2, y: 505.49 }, end: { x: 433.2, y: 585.19 }, thickness: 0.5, color: BLACK })

  for (const [s, x, top, size] of STATIC_TEXT) text(s, x, top, size)

  // --- Datos del usuario ---
  fit(clean(data.nombre), 117, 419.1, 10, 175)
  fit(clean(data.ci), 357.9, 419.1, 10, 56)
  fit(clean(data.matricula), 119.8, 457, 10, 175)
  const cel = clean(data.celular).replace(/\s/g, '')
  if (cel) fit(cel, 240.2, 515.3, 9, 55)

  // Dirección: la caja es de un solo renglón (alto ~27 pt). Cabe en una línea a 10 pt; si no, hasta 2 líneas más chicas dentro de la caja.
  const dir = clean(data.direccion)
  if (font.widthOfTextAtSize(dir, 10) <= 175) text(dir, 360.7, 516.2, 10)
  else {
    for (const size of [9, 8, 7, 6]) {
      const lines = wrap(dir, font, size, 175)
      if (lines.length <= 2 || size === 6) {
        lines.slice(0, 2).forEach((l, k) => text(l, 360.7, k === 0 ? 514.5 : 525.5, size))
        break
      }
    }
  }

  if (data.servicio) {
    const [x1, x2, y1, y2] = SERVICE_BOX[data.servicio]
    const w = font.widthOfTextAtSize('X', 12)
    page.drawText('X', { x: (x1 + x2) / 2 - w / 2, y: (y1 + y2) / 2 - 4, size: 12, font, color: BLACK })
  }

  text(clean(`${LUGAR}, ${formatDateEs(data.fecha)}`), 180, 669.3, 10)

  return pdf.save()
}
