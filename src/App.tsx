import { lazy, Suspense, useCallback, useState, type FormEvent } from 'react'
import { LUGAR, MATRICULA_FORMAT, MATRICULA_PREFIX, formatMatricula, matriculaBody, REQUISITOS, SERVICES, emptyForm, todayISO, validate, type Errors, type FormData } from './lib/form'
import './App.css'

const Preview = lazy(() => import('./Preview'))

function Field({ label, hint, error, children, htmlFor, required }: { label: string; hint?: string; error?: string; children: React.ReactNode; htmlFor?: string; required?: boolean }) {
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={htmlFor}>{label}{required && <span className="req" aria-hidden="true"> *</span>}</label>
      {hint && <p className="hint">{hint}</p>}
      {children}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
}

export default function App() {
  const [data, setData] = useState<FormData>(emptyForm)
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [pdf, setPdf] = useState<{ bytes: Uint8Array; filename: string } | null>(null)

  const set = <K extends keyof FormData>(k: K, v: FormData[K]) => {
    setData((d) => ({ ...d, [k]: v }))
  }

  const closePreview = useCallback(() => setPdf(null), [])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const errs = validate(data)
    setErrors(errs)
    if (Object.keys(errs).length) {
      document.querySelector('.has-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setBusy(true)
    try {
      const { buildPdf } = await import('./lib/pdf')
      const [{ pdfFilename }, bytes] = await Promise.all([import('./lib/download'), buildPdf(data)])
      setPdf({ bytes, filename: pdfFilename(data.matricula, data.fecha) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="wrap">
      <header>
        <p className="code">FORM. DDRR DJ 003</p>
        <h1>Solicitud de servicios en línea</h1>
        <p className="sub">Formulario de distribución gratuita · Derechos Reales</p>
        <p className="req-note"><span className="req">*</span> Campo obligatorio</p>
        <p className="note">Llena tus datos, descarga el PDF, imprímelo y fírmalo. Tus datos no se guardan ni salen de tu dispositivo.</p>
      </header>

      <aside className="reqs" aria-labelledby="reqs-title">
        <h2 id="reqs-title">Requisitos</h2>
        <div className="reqs-grid">
          {REQUISITOS.map((r) => (
            <article className="req-card" key={r.titulo}>
              <h3>{r.titulo}</h3>
              <p className="price">Precio básico <strong>{r.precio} Bs</strong> <small>(sube según la cantidad de hojas)</small></p>
              <ol>
                {r.items.map((it) => <li key={it}>{it}</li>)}
              </ol>
            </article>
          ))}
        </div>
      </aside>

      <form onSubmit={onSubmit} noValidate>
        <section>
          <h2>Tus datos</h2>
          <Field label="Nombre" required htmlFor="nombre" error={errors.nombre}>
            <input id="nombre" maxLength={60} aria-required="true" autoComplete="name" value={data.nombre} onChange={(e) => set('nombre', e.target.value)} />
          </Field>
          <div className="row">
            <Field label="Cédula de identidad" required htmlFor="ci" error={errors.ci}>
              <input id="ci" aria-required="true" inputMode="numeric" value={data.ci} onChange={(e) => set('ci', e.target.value)} />
            </Field>
            <Field label="Celular (opcional)" htmlFor="cel" error={errors.celular}>
              <input id="cel" type="tel" inputMode="numeric" autoComplete="tel-national" value={data.celular} onChange={(e) => set('celular', e.target.value)} />
            </Field>
          </div>
          <Field label="Dirección" required htmlFor="dir" error={errors.direccion}>
            <input id="dir" maxLength={90} aria-required="true" autoComplete="street-address" value={data.direccion} onChange={(e) => set('direccion', e.target.value)} />
          </Field>
        </section>

        <section>
          <h2>Inmueble</h2>
          <Field label="N.º de matrícula" required hint={`Formato ${MATRICULA_FORMAT}. Escribe solo los números: los puntos se ponen solos.`} htmlFor="mat" error={errors.matricula}>
            <div className="prefixed">
              <span aria-hidden="true">{MATRICULA_PREFIX}</span>
              <input id="mat" aria-required="true" inputMode="numeric" autoComplete="off" placeholder="##.#.##.#######" value={matriculaBody(data.matricula)} onChange={(e) => set('matricula', formatMatricula(e.target.value))} />
            </div>
          </Field>
        </section>

        <section>
          <h2>¿Qué necesitas? <span className="req" aria-hidden="true">*</span> <small>(elige uno)</small></h2>
          <fieldset className={errors.servicio ? 'has-error' : ''}>
            <legend className="sr">Servicio solicitado (elige uno)</legend>
            {SERVICES.map((s) => (
              <label className="check" key={s.key}>
                <input type="radio" name="servicio" value={s.key} checked={data.servicio === s.key} onChange={() => set('servicio', s.key)} />
                <span><strong>{s.label}</strong><small>{s.help}</small></span>
              </label>
            ))}
            {errors.servicio && <p className="error" role="alert">{errors.servicio}</p>}
          </fieldset>
        </section>

        <section>
          <h2>Fecha</h2>
          <Field label={`Fecha de presentación (${LUGAR})`} required htmlFor="fecha" error={errors.fecha}>
            <input id="fecha" aria-required="true" type="date" min={todayISO()} value={data.fecha} onChange={(e) => set('fecha', e.target.value)} />
          </Field>
        </section>

        <p className="decl">Al firmar, juras la exactitud y veracidad de los datos declarados a la fecha de su presentación.</p>
        <button className="primary" type="submit" disabled={busy}>{busy ? 'Generando…' : 'Ver vista previa'}</button>
      </form>
      {pdf && (
        <Suspense fallback={null}>
          <Preview bytes={pdf.bytes} filename={pdf.filename} onClose={closePreview} />
        </Suspense>
      )}
    </main>
  )
}
