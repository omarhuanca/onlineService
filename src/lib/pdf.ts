import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import { LUGAR, formatDateEs, type FormData, type ServiceKey } from './form'
import { ESCUDO_PNG_BASE64 } from './escudo'

/**
 * Reproduce el formato oficial FORM. DDRR DJ 003 (A4, una página), tomado del PDF original
 * `plantillaFormularioFolio.pdf`. El original trae datos de ejemplo de una persona real impresos en el contenido,
 * por eso NO se rellena encima de él: se redibuja vacío y solo se escriben los datos del usuario.
 *
 * La letra va 2 pt más grande que en el original (10 → 12 pt) para que se lea mejor. Con ese tamaño el formulario
 * no cabe en las posiciones originales, así que se maqueta de arriba abajo con un cursor (`y`), sobre la misma
 * rejilla de 8 columnas del original (ensanchada a márgenes de 42 pt) y con los mismos textos, cajas y orden.
 *
 * Coordenadas: `y`/`top` se miden desde ARRIBA de la página; `box` y `text` los pasan a coordenadas PDF.
 */
const W = 595.304
const H = 841.89
const BLACK = rgb(0, 0, 0)

const L = 42 // margen izquierdo
const R = W - 42 // margen derecho
const COL = (R - L) / 8 // la rejilla del original: 8 columnas
const cx = (i: number) => L + i * COL
const PAD = 3 // sangría del texto dentro de una caja o columna

// Tamaños: el original usaba 12 / 10 / 9 / 8 pt.
const TITLE = 14
const BODY = 12
const SMALL = 11
const LABEL = 10
const LEAD = 1.18 // interlineado

const SERVICES: Record<ServiceKey, { label: string[]; col: number; row: 0 | 1 }> = {
  propiedad: { label: ['1) DE PROPIEDAD'], col: 0, row: 0 },
  alodial: { label: ['2) ALODIAL'], col: 3, row: 0 },
  gravamen: { label: ['3) GRAVAMEN'], col: 5.5, row: 0 },
  folioReal: { label: ['4) FOLIO REAL', 'ACTUALIZADO'], col: 0, row: 1 },
  // El original rotula este servicio "3) INFORME RÁPIDO" (repite el 3); se mantiene idéntico.
  informeRapido: { label: ['3) INFORME', 'RÁPIDO'], col: 3, row: 1 },
}
// Caja de cada servicio: en el original va 1,5 columnas a la derecha de su rótulo (gravamen: 1 columna).
const serviceBoxCols = (k: ServiceKey): [number, number] =>
  k === 'gravamen' ? [7, 8] : SERVICES[k].col === 0 ? [1.5, 2.5] : [4, 5]

export function wrap(text: string, font: PDFFont, size: number, maxW: number): string[] {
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

  const width = (s: string, size: number) => font.widthOfTextAtSize(s, size)
  const text = (s: string, x: number, top: number, size: number) =>
    page.drawText(s, { x, y: H - top, size, font, color: BLACK })
  const center = (s: string, x1: number, x2: number, top: number, size: number) =>
    text(s, (x1 + x2) / 2 - width(s, size) / 2, top, size)
  const line = (x1: number, x2: number, top: number) =>
    page.drawLine({ start: { x: x1, y: H - top }, end: { x: x2, y: H - top }, thickness: 0.7, color: BLACK })
  const box = (x1: number, x2: number, top: number, bottom: number) =>
    page.drawRectangle({ x: x1, y: H - bottom, width: x2 - x1, height: bottom - top, borderColor: BLACK, borderWidth: 0.5 })
  // Texto que se reduce hasta caber en `maxW` (y como último recurso se recorta).
  const fit = (s: string, x: number, top: number, size: number, maxW: number) => {
    let sz = size
    while (sz > 6 && width(s, sz) > maxW) sz -= 0.5
    let out = s
    while (out.length > 1 && width(out, sz) > maxW) out = out.slice(0, -1)
    text(out, x, top, sz)
  }
  // Párrafo que se parte en renglones; devuelve el `top` de la línea base siguiente.
  const para = (s: string, x: number, top: number, size: number, maxW: number) => {
    for (const l of wrap(s, font, size, maxW)) {
      text(l, x, top, size)
      top += size * LEAD
    }
    return top
  }
  // Línea base para centrar verticalmente un texto de `size` en una caja.
  const mid = (top: number, bottom: number, size: number) => (top + bottom) / 2 + size * 0.33

  // --- Encabezado ---
  let y = 48
  const escudo = await pdf.embedPng(ESCUDO_PNG_BASE64)
  page.drawImage(escudo, { x: L + 30, y: H - (y + 22), width: 41, height: 31 })
  const titles = ['DECLARACIÓN JURADA', 'FORMULARIO DE DISTRIBUCIÓN GRATUITA', 'SOLICITUD DE SERVICIOS EN LINEA']
  titles.forEach((t, i) => center(t, 0, W, y + i * TITLE * 1.15, TITLE))
  y += 2 * TITLE * 1.15
  const lastW = width(titles[2], TITLE)
  line(W / 2 - lastW / 2, W / 2 + lastW / 2, y + 2)

  y += 22
  text('IDENTIFICACIÓN DEL USUARIO', L + PAD, y, TITLE)
  line(L + PAD, L + PAD + width('IDENTIFICACIÓN DEL USUARIO', TITLE), y + 2)
  const formW = width('FORM. DDRR DJ 003', TITLE) + 30
  box(R - formW, R, y - TITLE - 4, y + 7)
  center('FORM. DDRR DJ 003', R - formW, R, y, TITLE)

  // --- Parte 1 (autorización a un tercero): se imprime en blanco para llenar a mano ---
  y = para(
    '1. ESTA PRIMERA PARTE DEBE SER LLENADA SOLAMENTE POR EL (LA) PROPIETARIO (A) QUE AUTORIZA A SOLICITUD A FAVOR DE UN TERCERO.',
    L, y + 18, BODY, R - L,
  )
  const part1Top = y - BODY + 1
  y += 4
  const inner = R - L - 2 * PAD
  for (const s of [
    'Señor (a):',
    'Registrador (a) de Derechos Reales',
    'Presente.-',
    'Por la presente autorizo al (la) señor (a) ……………………… con C.I. N.º ……………',
    'Expedida en ………….. recabar, información de “servicios en linea” (de propiedad, alodial, gravamen y Folio Real)',
    'Y para así conste y surta efectos correspondientes y oportunos, firma en constancia.',
    'MATRICULA Nº',
  ]) y = para(s, L + PAD, y, BODY, inner)

  // Matrícula (izquierda) y huella digital dividida en dos pulgares (derecha)
  const fpTop = y - 2
  const fpBottom = fpTop + 80
  box(cx(0.5), cx(3), fpTop, fpTop + 24)
  box(cx(5), cx(7.5), fpTop, fpBottom)
  page.drawLine({ start: { x: cx(6.25), y: H - fpTop }, end: { x: cx(6.25), y: H - fpBottom }, thickness: 0.5, color: BLACK })
  text('…………………………………….', L + PAD, fpBottom - 4, BODY)
  center('FIRMA DEL PROPIETARIO', L + PAD, L + PAD + width('…………………………………….', BODY), fpBottom + 16, BODY)
  center('HUELLA DIGITAL', cx(5), cx(7.5), fpBottom + 16, TITLE)
  const pulgar = 'PULGAR IZQUIERDO( ) PULGAR DERECHO( )'
  y = fpBottom + 16 + BODY * 1.4
  text(pulgar, R - PAD - width(pulgar, BODY), y, BODY)
  box(L, R, part1Top, y + 5)

  // --- Parte 2: la llena el propietario ---
  y = para(
    '2.- ESTA SEGUNDA PARTE DEBE SER LLENADA SOLAMENTE POR EL PROPIETARIO QUE SOLICITA LA INFORMACIÓN DE MANERA PERSONAL',
    L, y + 5 + BODY * 1.4, BODY, R - L,
  )

  y += 10
  text('NOMBRE', L, y, BODY)
  fit(clean(data.nombre), cx(1) + PAD, y, BODY, cx(4) - cx(1) - 2 * PAD)
  text('C.I. N', cx(4), y, BODY)
  fit(clean(data.ci), cx(5) + PAD, y, BODY, COL - PAD)
  text('EXP', cx(6), y, BODY)

  y += 20
  text('N.º MATRICULA (S)', L, y, BODY)
  // Matrículas: 4 cajas en 2 filas; solo la primera lleva dato.
  const mH = 22
  let t = y + 8
  box(cx(1), cx(4), t, t + mH)
  box(cx(5), cx(8), t, t + mH)
  fit(clean(data.matricula), cx(1) + PAD, mid(t, t + mH, BODY), BODY, cx(4) - cx(1) - 2 * PAD)
  t += mH + 12
  box(cx(1), cx(4), t, t + mH)
  box(cx(5), cx(8), t, t + mH)

  // N.º testimonio (en blanco), celular y dirección
  t += mH + 16
  const rH = 32
  box(cx(1), cx(2), t, t + rH)
  box(cx(3), cx(4), t, t + rH)
  box(cx(5), cx(8), t, t + rH)
  const two = (a: string, b: string, x: number, size: number, maxW: number) => {
    fit(a, x, t + size + 2, size, maxW)
    fit(b, x, t + 2 * size + 4, size, maxW)
  }
  two('Nº', 'TESTIMONIO', L + PAD, LABEL, COL - 2 * PAD)
  two('Nro', 'CELULAR', cx(2) + PAD, SMALL, COL - 2 * PAD)
  fit('DIRECCIÓN', cx(4) + PAD, t + SMALL + 2, SMALL, COL - 2 * PAD)

  const cel = clean(data.celular).replace(/\s/g, '')
  if (cel) fit(cel, cx(3) + PAD, t + BODY + 2, BODY, COL - 2 * PAD)

  // Dirección: cabe en un renglón a 12 pt; si no, hasta 2 renglones más chicos dentro de la caja.
  const dir = clean(data.direccion)
  const dirX = cx(5) + PAD
  const dirW = cx(8) - cx(5) - 2 * PAD
  if (width(dir, BODY) <= dirW) text(dir, dirX, mid(t, t + rH, BODY), BODY)
  else {
    for (const size of [11, 10, 9, 8, 7, 6]) {
      const lines = wrap(dir, font, size, dirW)
      if (lines.length <= 2 || size === 6) {
        lines.slice(0, 2).forEach((l, k) => fit(l, dirX, t + 4 + size + k * (size + 3), size, dirW))
        break
      }
    }
  }

  // Servicios: una X en la caja elegida
  t += rH + 16
  const rowTop = [t, t + 22 + 10]
  const rowH = [22, 40]
  for (const k of Object.keys(SERVICES) as ServiceKey[]) {
    const { label, col, row } = SERVICES[k]
    const [c1, c2] = serviceBoxCols(k)
    const top = rowTop[row]
    const bottom = top + rowH[row]
    box(cx(c1), cx(c2), top, bottom)
    label.forEach((l, i) => fit(l, cx(col) + PAD, top + LABEL + 2 + i * (LABEL + 2), LABEL, cx(c1) - cx(col) - 2 * PAD))
    if (data.servicio === k) center('X', cx(c1), cx(c2), mid(top, bottom, TITLE), TITLE)
  }

  // --- Declaración, lugar y fecha, firma ---
  y = para(
    'JURO LA EXACTITUD Y VERACIDAD DE LOS DATOS DECLARADOS EN EL PRESENTE FORMULARIO A LA FECHA DE SU PRESENTACIÓN.',
    L, rowTop[1] + rowH[1] + 20, BODY, R - L,
  )

  y += 12
  const signTop = y - BODY - 2
  const signBottom = signTop + 92
  box(cx(5), cx(8), signTop, signBottom)
  center('FIRMA DEL (A) PROPIETARIO (A)', cx(5), cx(8), signBottom + 15, BODY)

  text('LUGAR Y', L + PAD, y, BODY)
  text('FECHA', cx(1) + PAD, y, BODY)
  fit(clean(`${LUGAR}, ${formatDateEs(data.fecha)}`), cx(2) + PAD, y, BODY, cx(5) - cx(2) - 2 * PAD)

  const leftW = cx(5) - L - 2 * PAD - 6
  y = para('FORMULARIO DE USO GRATUITO', L + PAD, y + 34, BODY, leftW)
  y = para('Amparado en el Art. 24 de la Constitución Política del Estado Plurinacional de Bolivia)', L + PAD, y + 6, BODY, leftW)
  para('Ap. Con resolución Administrativa N.º 5612011', L + PAD, y + 6, BODY, leftW)

  return pdf.save()
}
