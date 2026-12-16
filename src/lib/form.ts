export const SERVICES = [
  { key: 'propiedad', label: 'De propiedad', help: 'Informe de quién figura como propietario del inmueble.' },
  { key: 'alodial', label: 'Alodial', help: 'Informe de que el inmueble es de dominio pleno y libre.' },
  { key: 'gravamen', label: 'Gravamen', help: 'Informe de hipotecas, embargos u otras cargas sobre el inmueble.' },
  { key: 'folioReal', label: 'Folio real actualizado', help: 'Copia actualizada del registro completo del inmueble.' },
  { key: 'informeRapido', label: 'Informe rápido', help: 'Resumen breve de la situación del inmueble.' },
] as const

/** Requisitos y precio básico que se muestran sobre el formulario (no van en el PDF). */
export const REQUISITOS = [
  {
    titulo: 'Folio real',
    precio: 166,
    items: [
      'Dos copias de cédula de identidad.',
      'Dos copias de folio antiguo y/o testimonio de compra venta.',
      'Luego de llenar el formulario de abajo, imprimir dos ejemplares.',
    ],
  },
  {
    titulo: 'Información rápida',
    precio: 136,
    items: [
      'Dos copias de cédula de identidad.',
      'Luego de llenar el formulario de abajo, imprimir dos ejemplares.',
    ],
  },
] as const

export const LUGAR = 'Cochabamba'

// Formato de matrícula: 3.##.#.##.####### (el "3." es fijo; el usuario escribe 12 dígitos).
export const MATRICULA_PREFIX = '3.'
export const MATRICULA_FORMAT = '3.##.#.##.#######'
const MATRICULA_GROUPS = [2, 1, 2, 7]
const MATRICULA_RE = /^3\.\d{2}\.\d\.\d{2}\.\d{7}$/

/** Toma lo que escribió o pegó el usuario (con o sin "3." y puntos) y devuelve el valor guardado: '' o "3.##.…" parcial/completo. */
export function formatMatricula(raw: string): string {
  let digits = raw.replace(/\D/g, '')
  if (digits.length === 13 && digits[0] === '3') digits = digits.slice(1) // pegó la matrícula completa
  digits = digits.slice(0, 12)
  if (!digits) return ''
  const parts: string[] = []
  let i = 0
  for (const g of MATRICULA_GROUPS) {
    if (i >= digits.length) break
    parts.push(digits.slice(i, i + g))
    i += g
  }
  return MATRICULA_PREFIX + parts.join('.')
}

/** Parte editable (sin el "3." fijo) para mostrar en el input. */
export function matriculaBody(value: string): string {
  return value.startsWith(MATRICULA_PREFIX) ? value.slice(MATRICULA_PREFIX.length) : value
}

export type ServiceKey = (typeof SERVICES)[number]['key']

export interface FormData {
  nombre: string
  ci: string
  matricula: string
  celular: string
  direccion: string
  servicio: ServiceKey | ''
  fecha: string // YYYY-MM-DD
}

export type Errors = Partial<Record<'nombre' | 'ci' | 'matricula' | 'celular' | 'direccion' | 'servicio' | 'fecha', string>>

export function todayISO(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function emptyForm(): FormData {
  return {
    nombre: '',
    ci: '',
    matricula: '',
    celular: '',
    direccion: '',
    servicio: '',
    fecha: todayISO(),
  }
}

export function validate(f: FormData, today: string = todayISO()): Errors {
  const e: Errors = {}
  if (f.nombre.trim().length < 3) e.nombre = 'Escribe tu nombre.'
  if (!/^[0-9]{5,10}(-?[0-9A-Za-z]{1,2})?$/.test(f.ci.trim())) e.ci = 'Escribe tu cédula de identidad (solo números, con complemento si lo tienes).'
  if (!MATRICULA_RE.test(f.matricula)) e.matricula = `La matrícula debe tener el formato ${MATRICULA_FORMAT} (12 números después del 3).`
  const cel = f.celular.replace(/\s/g, '')
  if (cel !== '' && !/^[67][0-9]{7}$/.test(cel)) e.celular = 'Si lo escribes, debe tener 8 dígitos y empezar con 6 o 7.'
  if (f.direccion.trim().length < 3) e.direccion = 'Escribe tu dirección.'
  if (!SERVICES.some((s) => s.key === f.servicio)) e.servicio = 'Elige el servicio que necesitas.'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.fecha)) e.fecha = 'Elige una fecha.'
  else if (f.fecha < today) e.fecha = 'La fecha no puede ser anterior a hoy.' // ISO: la comparación de texto equivale a la de fechas
  return e
}

export function formatDateEs(iso: string): string {
  const [y, m, d] = iso.split('-')
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
  return `${Number(d)} de ${meses[Number(m) - 1]} de ${y}`
}
