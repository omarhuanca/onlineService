import { describe, expect, it } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { emptyForm, todayISO, formatDateEs, formatMatricula, matriculaBody, validate, type FormData } from './form'
import { buildPdf } from './pdf'
import { pdfFilename } from './download'

const valid = (): FormData => ({
  ...emptyForm(),
  nombre: 'Juan Pérez Ñandú',
  ci: '1234567',
  matricula: '3.01.0.23.1234567',
  celular: '71234567',
  direccion: 'Calle Comercio 123, zona Central',
  servicio: 'gravamen',
  fecha: todayISO(),
})

describe('validate', () => {
  it('acepta un formulario completo', () => expect(validate(valid())).toEqual({}))
  it('un formulario vacío falla en todo lo obligatorio', () => {
    const e = validate(emptyForm())
    expect(Object.keys(e).sort()).toEqual(['ci', 'direccion', 'matricula', 'nombre', 'servicio'])
  })
  it('celular: valor límite', () => {
    expect(validate({ ...valid(), celular: '7123456' }).celular).toBeDefined()
    expect(validate({ ...valid(), celular: '5123456 7' }).celular).toBeDefined()
    expect(validate({ ...valid(), celular: '7123 4567' }).celular).toBeUndefined()
    expect(validate({ ...valid(), celular: '' }).celular).toBeUndefined()
  })
  it('servicio: solo acepta una de las 5 opciones', () => {
    expect(validate({ ...valid(), servicio: '' }).servicio).toBeDefined()
    expect(validate({ ...valid(), servicio: 'otro' as never }).servicio).toBeDefined()
    expect(validate({ ...valid(), servicio: 'informeRapido' }).servicio).toBeUndefined()
  })
  it('matrícula: formato 3.##.#.##.#######', () => {
    expect(validate({ ...valid(), matricula: '' }).matricula).toBeDefined()
    expect(validate({ ...valid(), matricula: '3.01.0.23.123456' }).matricula).toBeDefined() // 1 dígito menos
    expect(validate({ ...valid(), matricula: '2.01.0.23.1234567' }).matricula).toBeDefined() // no empieza con 3
    expect(validate({ ...valid(), matricula: '301023123456' }).matricula).toBeDefined() // sin puntos
    expect(validate({ ...valid(), matricula: '3.01.0.23.1234567' }).matricula).toBeUndefined()
  })
  it('fecha: no admite fechas pasadas', () => {
    const hoy = '2026-12-03'
    expect(validate({ ...valid(), fecha: '2026-12-02' }, hoy).fecha).toBeDefined()
    expect(validate({ ...valid(), fecha: '2025-12-31' }, hoy).fecha).toBeDefined()
    expect(validate({ ...valid(), fecha: '2026-12-03' }, hoy).fecha).toBeUndefined()
    expect(validate({ ...valid(), fecha: '2026-12-04' }, hoy).fecha).toBeUndefined()
    expect(validate({ ...valid(), fecha: '' }, hoy).fecha).toBeDefined()
  })
  it('todayISO usa la fecha local', () => expect(todayISO(new Date(2026, 0, 5))).toBe('2026-01-05'))
  it('C.I. con complemento', () => expect(validate({ ...valid(), ci: '1234567-1A' }).ci).toBeUndefined())
})

describe('formatDateEs', () => {
  it('formatea', () => expect(formatDateEs('2026-12-03')).toBe('3 de diciembre de 2026'))
})

describe('buildPdf', () => {
  it('genera un PDF de una página', async () => {
    const bytes = await buildPdf(valid())
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-')
    const doc = await PDFDocument.load(bytes)
    expect(doc.getPageCount()).toBe(1)
  })
  it('no falla con emojis, caracteres raros ni textos largos', async () => {
    const f = { ...valid(), nombre: 'Ana 😀 漢字', direccion: 'x '.repeat(300), matricula: '3.99.9.99.9999999' }
    const doc = await PDFDocument.load(await buildPdf(f))
    expect(doc.getPageCount()).toBe(1)
  })
})

describe('formatMatricula', () => {
  it('pone los puntos mientras se escribe', () => {
    expect(formatMatricula('')).toBe('')
    expect(formatMatricula('0')).toBe('3.0')
    expect(formatMatricula('01')).toBe('3.01')
    expect(formatMatricula('010')).toBe('3.01.0')
    expect(formatMatricula('010231234567')).toBe('3.01.0.23.1234567')
  })
  it('ignora letras y corta en 13 dígitos', () => {
    expect(formatMatricula('0a1b')).toBe('3.01')
    expect(formatMatricula('0102312345678999')).toBe('3.01.0.23.1234567')
  })
  it('acepta pegar la matrícula completa', () => {
    expect(formatMatricula('3.01.0.23.1234567')).toBe('3.01.0.23.1234567')
    expect(formatMatricula('3010231234567')).toBe('3.01.0.23.1234567')
  })
  it('un 3 como primer dígito editable se conserva', () => expect(formatMatricula('3')).toBe('3.3'))
  it('matriculaBody quita el 3. fijo', () => expect(matriculaBody('3.01.0')).toBe('01.0'))
})

describe('pdfFilename', () => {
  it('matrícula + fecha', () => expect(pdfFilename('3.01.0.23.1234567', '2026-12-03')).toBe('3.01.0.23.1234567_2026-12-03.pdf'))
  it('no deja caracteres peligrosos para un nombre de archivo', () => expect(pdfFilename('3/..\\x:1', '2026-12-03')).toBe('3..x1_2026-12-03.pdf'))
})
