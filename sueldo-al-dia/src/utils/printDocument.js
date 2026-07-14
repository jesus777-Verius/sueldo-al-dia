// Genera un documento imprimible/descargable como PDF real usando el diálogo de
// impresión del navegador (sin dependencias). El usuario elige "Guardar como PDF".
// `bodyHtml` es el contenido; se envuelve en una plantilla con la marca SueldoAlDía.
export function printDocument(title, bodyHtml) {
  const win = window.open('', '_blank', 'width=850,height=1000')
  if (!win) {
    alert('Habilita las ventanas emergentes para descargar el documento.')
    return
  }
  const today = new Date().toLocaleDateString('es-VE', { year: 'numeric', month: 'long', day: 'numeric' })
  win.document.write(`<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>${title}</title>
<style>
  @page { size: A4; margin: 20mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, 'Segoe UI', Roboto, sans-serif; color: #431407; line-height: 1.6; margin: 0; }
  .doc-brand { display: flex; align-items: center; gap: 12px; border-bottom: 3px solid #f97316; padding-bottom: 14px; margin-bottom: 24px; }
  .doc-brand .logo { width: 42px; height: 42px; border-radius: 11px; background: linear-gradient(135deg,#f97316,#fb923c); color:#fff; display:flex; align-items:center; justify-content:center; font-size: 24px; font-weight: 800; }
  .doc-brand h1 { font-size: 22px; margin: 0; color: #ea580c; }
  .doc-brand .sub { font-size: 12px; color: #9a3412; margin: 0; }
  .doc-title { font-size: 20px; color: #431407; margin: 0 0 4px; }
  .doc-date { font-size: 12px; color: #9a3412; margin: 0 0 20px; }
  h2 { font-size: 15px; color: #ea580c; margin: 22px 0 8px; border-left: 4px solid #f97316; padding-left: 10px; }
  p { font-size: 13px; margin: 0 0 10px; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 12.5px; }
  th { background: #f97316; color: #fff; text-align: left; padding: 8px 10px; }
  td { padding: 7px 10px; border-bottom: 1px solid #ffedd5; }
  tr:nth-child(even) td { background: #fff7ed; }
  .kv { display: flex; justify-content: space-between; padding: 7px 0; border-bottom: 1px solid #ffedd5; font-size: 13px; }
  .kv strong { color: #431407; }
  .kv span { color: #9a3412; }
  .signatures { display: flex; gap: 40px; margin-top: 60px; }
  .sig { flex: 1; text-align: center; }
  .sig-line { border-top: 1px solid #431407; padding-top: 6px; font-size: 12px; color: #9a3412; }
  .doc-footer { margin-top: 40px; padding-top: 14px; border-top: 1px solid #ffedd5; font-size: 11px; color: #c2410c; text-align: center; }
  .total-row td { background: #ffedd5 !important; font-weight: 700; }
</style></head>
<body>
  <div class="doc-brand">
    <div class="logo">$</div>
    <div>
      <h1>SueldoAlDía</h1>
      <p class="sub">Plataforma de adelantos salariales</p>
    </div>
  </div>
  <p class="doc-title">${title}</p>
  <p class="doc-date">Generado el ${today}</p>
  ${bodyHtml}
  <div class="doc-footer">
    Documento generado por SueldoAlDía · hola@sueldoaldia.com · Este documento es válido sin firma manuscrita cuando se emite desde la plataforma.
  </div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 300); };</script>
</body></html>`)
  win.document.close()
}
