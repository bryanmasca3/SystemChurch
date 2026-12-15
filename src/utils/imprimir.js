/**
 * Impresión de documentos con formato (el diálogo del navegador permite "Guardar como PDF").
 * Se imprime desde un iframe oculto: no se abren ventanas que el navegador pueda bloquear y no se
 * imprime la página entera (menú, botones...).
 */
import IGLESIA from '../config/iglesia';
import { LOGO_URL } from '../components/Logo';
import { celda, leerRuta } from './formato';

export const NOMBRE_IGLESIA = `Iglesia Evangélica Peruana · ${IGLESIA.sede}`;

export const escapar = (texto) =>
  String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const fechaGenerado = () =>
  new Date().toLocaleString('es-PE', { timeZone: 'America/Lima', dateStyle: 'long', timeStyle: 'short' });

/** Abre el diálogo de impresión con este HTML. `titulo` es el nombre sugerido del PDF. */
export const imprimirHtml = (html) => {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  Object.assign(iframe.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();
  // El título del documento es el nombre sugerido del PDF
  const tituloAnterior = document.title;
  document.title = doc.title;
  let limpio = false;
  const limpiar = () => {
    if (limpio) return;
    limpio = true;
    document.title = tituloAnterior;
    setTimeout(() => iframe.remove(), 1000);
  };
  iframe.contentWindow.onafterprint = limpiar;
  // Espera a que cargue el logo antes de imprimir
  const imprimir = () => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(limpiar, 60000); // por si el navegador no dispara onafterprint
  };
  const logo = doc.querySelector('img');
  if (logo && !logo.complete) {
    logo.onload = imprimir;
    logo.onerror = imprimir;
  } else setTimeout(imprimir, 250);
};

/** Encabezado común: logo, iglesia, título y fecha de generación. */
export const encabezadoHtml = (titulo, subtitulo) => `
  <header>
    <img src="${LOGO_URL}" alt="">
    <div class="titulos">
      <div class="iglesia">${escapar(NOMBRE_IGLESIA)}</div>
      <h1>${escapar(titulo)}</h1>
      ${subtitulo ? `<div class="subtitulo">${subtitulo}</div>` : ''}
    </div>
    <div class="generado">Generado el<br>${escapar(fechaGenerado())}</div>
  </header>`;

export const ESTILO_BASE = `
  * { box-sizing: border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #1c2434; margin: 0; font-size: 10.5pt; }
  header { display: flex; align-items: center; gap: 14px; border-bottom: 2px solid #191f45; padding-bottom: 10px; margin-bottom: 14px; }
  header img { width: 52px; height: 52px; object-fit: contain; }
  .titulos { flex: 1; }
  .iglesia { font-size: 8.5pt; letter-spacing: 2px; text-transform: uppercase; color: #191f45; font-weight: 700; }
  h1 { font-size: 17pt; margin: 2px 0; color: #191f45; }
  .subtitulo { font-size: 10pt; color: #4a5568; }
  .generado { font-size: 8pt; color: #637381; text-align: right; }
`;

/** Valor de una columna como texto (igual que en pantalla). */
const textoCelda = (col, fila) => {
  if (col.render) {
    const r = col.render(fila);
    return typeof r === 'string' || typeof r === 'number' ? String(r) : '';
  }
  return celda(leerRuta(fila, col.campo), col.tipo);
};

/** Documento con una tabla: para imprimir un listado (eventos, etc.). */
export const htmlTabla = ({ titulo, columnas, filas, filtros = [] }) => {
  const fecha = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
  const sub = [
    ...filtros.map(([e, t]) => `${escapar(e)}: ${escapar(t)}`),
    `${filas.length} registro${filas.length === 1 ? '' : 's'}`
  ].join(' · ');
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${escapar(`${titulo} - ${fecha}`)}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  ${ESTILO_BASE}
  table { width: 100%; border-collapse: collapse; }
  th { background: #191f45; color: #fff; text-align: left; font-weight: 600; padding: 6px 8px; font-size: 9.5pt; }
  td { padding: 5px 8px; border-bottom: 1px solid #dfe3e8; vertical-align: top; }
  tr:nth-child(even) td { background: #f6f8fa; }
  tr { break-inside: avoid; }
  thead { display: table-header-group; }
  th, td { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .vacio { text-align: center; color: #637381; padding: 20px; }
</style>
</head>
<body>
  ${encabezadoHtml(titulo, sub)}
  <table>
    <thead><tr>${columnas.map((c) => `<th>${escapar(c.etiqueta)}</th>`).join('')}</tr></thead>
    <tbody>${
      filas.length
        ? filas.map((f) => `<tr>${columnas.map((c) => `<td>${escapar(textoCelda(c, f))}</td>`).join('')}</tr>`).join('')
        : `<tr><td class="vacio" colspan="${columnas.length}">Sin registros</td></tr>`
    }</tbody>
  </table>
</body>
</html>`;
};
