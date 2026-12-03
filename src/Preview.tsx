import { useEffect, useRef, useState } from 'react'
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

import { downloadPdf } from './lib/download'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export default function Preview({ bytes, filename, onClose }: { bytes: Uint8Array; filename: string; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    let cancelled = false
    let task: ReturnType<typeof pdfjs.getDocument> | undefined
    ;(async () => {
      try {
        // pdf.js se queda con el buffer que recibe: se le pasa una copia para poder descargar después.
        task = pdfjs.getDocument({ data: bytes.slice() })
        const doc = await task.promise
        const page = await doc.getPage(1)
        if (cancelled || !canvas.current || !box.current) return
        const base = page.getViewport({ scale: 1 })
        const cssWidth = box.current.clientWidth
        const scale = cssWidth / base.width
        const dpr = Math.min(window.devicePixelRatio || 1, 3)
        const vp = page.getViewport({ scale: scale * dpr })
        const c = canvas.current
        c.width = Math.floor(vp.width)
        c.height = Math.floor(vp.height)
        c.style.width = `${cssWidth}px`
        c.style.height = `${(base.height * scale).toFixed(1)}px`
        await page.render({ canvas: c, viewport: vp }).promise
        if (!cancelled) setState('ready')
      } catch {
        if (!cancelled) setState('error')
      }
    })()
    return () => {
      cancelled = true
      void task?.destroy()
    }
  }, [bytes])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="pv-title">
      <div className="modal-bar">
        <h2 id="pv-title">Vista previa</h2>
        <button type="button" className="ghost" onClick={onClose}>← Editar datos</button>
      </div>
      <div className="modal-body">
        <p className="note">Así quedará el formulario. Revisa que los datos estén bien antes de descargar.</p>
        <div className="sheet" ref={box}>
          <canvas ref={canvas} role="img" aria-label="Vista previa del formulario" />
          {state === 'loading' && <p className="sheet-msg">Cargando vista previa…</p>}
          {state === 'error' && <p className="sheet-msg error">No se pudo mostrar la vista previa. Aun así puedes descargar el PDF.</p>}
        </div>
      </div>
      <div className="modal-foot">
        <button type="button" className="primary" onClick={() => downloadPdf(bytes, filename)}>Descargar PDF</button>
      </div>
    </div>
  )
}
