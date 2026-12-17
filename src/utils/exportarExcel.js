/**
 * Exporta un reporte a Excel (.xlsx) con exceljs, a partir de las mismas `secciones` que lo
 * muestran en pantalla (config/consultas.js). La librería se carga solo al exportar.
 *  - Una hoja de "Resumen" con el encabezado, los filtros y los indicadores.
 *  - Una hoja por cada tabla, con encabezados en negrita, filtros y anchos ajustados.
 */
import IGLESIA from '../config/iglesia';
import { celda, leerRuta } from './formato';

const NUMERICOS = ['moneda', 'numero'];
const AZUL = 'FF191F45';

/** Valor de una celda para Excel: números como números; lo demás como el texto que se ve en pantalla. */
const valorCelda = (col, fila) => {
  if (col.render) {
    const r = col.render(fila);
    return typeof r === 'string' || typeof r === 'number' ? r : '';
  }
  const v = leerRuta(fila, col.campo);
  if (NUMERICOS.includes(col.tipo) || typeof v === 'number') {
    const n = Number(v);
    return v == null || v === '' || Number.isNaN(n) ? '' : n;
  }
  return celda(v, col.tipo);
};

const valorDato = (d, datos) => {
  const v = d.valor(datos);
  if (NUMERICOS.includes(d.tipo) || typeof v === 'number') return v == null ? '' : Number(v);
  return celda(v, d.tipo);
};

// Nombre de hoja válido en Excel: sin []:*?/\ y de 31 caracteres como máximo, sin repetir
const nombreHoja = (texto, usados) => {
  const base = (texto || 'Hoja').replace(/[[\]:*?/\\]/g, ' ').slice(0, 28).trim() || 'Hoja';
  let nombre = base;
  let i = 2;
  while (usados.has(nombre.toLowerCase())) {
    nombre = `${base} ${i}`;
    i += 1;
  }
  usados.add(nombre.toLowerCase());
  return nombre;
};

const estiloEncabezado = (fila) => {
  fila.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  fila.eachCell((c) => {
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } };
    c.alignment = { vertical: 'middle' };
  });
};

const descargar = (buffer, archivo) => {
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = archivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export default async function exportarExcel({ titulo, secciones, datos, filtros = [] }) {
  const { default: ExcelJS } = await import('exceljs');
  const libro = new ExcelJS.Workbook();
  libro.creator = `${IGLESIA.nombre} ${IGLESIA.sede}`;
  libro.created = new Date();
  const usados = new Set();
  const generado = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima', dateStyle: 'long', timeStyle: 'short' });

  // Hoja de resumen: encabezado, filtros, avisos e indicadores
  const resumen = libro.addWorksheet(nombreHoja('Resumen', usados));
  resumen.columns = [{ width: 38 }, { width: 28 }];
  resumen.addRow([`Iglesia Evangélica Peruana · ${IGLESIA.sede}`]).font = { bold: true, color: { argb: AZUL } };
  resumen.addRow([titulo]).font = { bold: true, size: 14, color: { argb: AZUL } };
  resumen.addRow([`Generado el ${generado}`]).font = { italic: true, color: { argb: 'FF637381' } };
  filtros.forEach(([e, t]) => resumen.addRow([e, t]));
  secciones.forEach((s) => {
    if (s.aviso) {
      const texto = s.aviso(datos);
      if (texto) resumen.addRow([texto]).font = { italic: true };
      return;
    }
    if (!s.datos) return;
    resumen.addRow([]);
    if (s.titulo) resumen.addRow([s.titulo]).font = { bold: true };
    s.datos.forEach((d) => {
      const r = resumen.addRow([d.etiqueta, valorDato(d, datos)]);
      if (d.tipo === 'moneda') r.getCell(2).numFmt = '"S/" #,##0.00';
    });
  });

  // Una hoja por tabla
  secciones
    .filter((s) => s.filas)
    .forEach((s) => {
      const hoja = libro.addWorksheet(nombreHoja(s.titulo || titulo, usados), { views: [{ state: 'frozen', ySplit: 1 }] });
      const filas = s.filas(datos) || [];
      const columnas = typeof s.columnas === 'function' ? s.columnas(datos) : s.columnas;
      hoja.columns = columnas.map((c) => ({
        header: c.etiqueta,
        width: Math.min(Math.max(c.etiqueta.length + 4, 12), 45),
        style: c.tipo === 'moneda' ? { numFmt: '"S/" #,##0.00' } : {}
      }));
      estiloEncabezado(hoja.getRow(1));
      filas.forEach((f) => hoja.addRow(columnas.map((c) => valorCelda(c, f))));
      // Ancho según el contenido más largo (con tope)
      hoja.columns.forEach((col) => {
        let max = col.width;
        col.eachCell({ includeEmpty: false }, (c) => {
          max = Math.max(max, Math.min(String(c.value ?? '').length + 2, 60));
        });
        col.width = max;
      });
      if (filas.length) hoja.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columnas.length } };
    });

  const buffer = await libro.xlsx.writeBuffer();
  const fecha = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
  descargar(buffer, `${titulo} - ${fecha}.xlsx`);
}
