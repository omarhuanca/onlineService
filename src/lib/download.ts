/** Nombre del archivo: matrícula + fecha (ej. `3.01.0.23.1234567_2026-12-03.pdf`), para distinguir una descarga de otra. */
export function pdfFilename(matricula: string, fecha: string): string {
  const safe = (s: string) => s.replace(/[^0-9A-Za-z.-]/g, '')
  return `${safe(matricula)}_${safe(fecha)}.pdf`
}

export function downloadPdf(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
