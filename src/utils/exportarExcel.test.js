import ExcelJS from 'exceljs';
import exportarExcel from './exportarExcel';
import { CONSULTAS } from '../config/consultas';

// Respuesta real (recortada) de GET /finanzas/reportes/mensual
const MENSUAL = {
  periodo: '2026-11',
  cerrado: false,
  fondos: [{ fondo: 'f1', nombre: 'CAJA', saldo_inicial: 100, ingresos: 50, egresos: 20, transferencias_entrada: 0, transferencias_salida: 0, saldo_final: 130 }],
  ingresos: { total: 50, detalle: [{ concepto: 'Diezmos', total: 50, cantidad: 1 }] },
  egresos: { total: 20, detalle: [{ concepto: 'LUZ', total: 20, cantidad: 1 }] },
  resultado: 30,
  saldo_inicial: 100,
  saldo_final: 130
};

const leerDescarga = async () => {
  const blob = URL.createObjectURL.mock.calls[0][0];
  const buffer = await new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.readAsArrayBuffer(blob);
  });
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.load(buffer);
  return libro;
};

beforeEach(() => {
  URL.createObjectURL = jest.fn(() => 'blob:x');
  URL.revokeObjectURL = jest.fn();
  jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});

test('el reporte mensual se exporta con una hoja por tabla, números y montos reales', async () => {
  const c = CONSULTAS.finanzasMensual;
  await exportarExcel({ titulo: c.titulo, secciones: c.secciones, datos: MENSUAL, filtros: [['Periodo', '2026-11']] });
  const libro = await leerDescarga();

  expect(libro.worksheets.map((h) => h.name)).toEqual(['Resumen', 'Ingresos por concepto', 'Egresos por concepto', 'Saldos por fondo']);

  const resumen = libro.getWorksheet('Resumen');
  expect(resumen.getCell('A2').value).toBe('Reporte financiero mensual');
  const filaSaldo = resumen.getColumn(1).values.indexOf('Saldo final');
  expect(resumen.getRow(filaSaldo).getCell(2).value).toBe(130);

  const fondos = libro.getWorksheet('Saldos por fondo');
  expect(fondos.getRow(1).values.slice(1)).toEqual(['Fondo', 'Saldo inicial', 'Ingresos', 'Egresos', 'Transf. recibidas', 'Transf. enviadas', 'Saldo final']);
  expect(fondos.getRow(2).values.slice(1)).toEqual(['CAJA', 100, 50, 20, 0, 0, 130]);
  expect(fondos.getRow(2).getCell(7).numFmt).toBe('"S/" #,##0.00');
});

test('todas las consultas definen secciones válidas', () => {
  Object.entries(CONSULTAS).forEach(([clave, c]) => {
    expect(Array.isArray(c.secciones)).toBe(true);
    c.secciones.forEach((s) => {
      const tipos = [s.datos, s.filas, s.aviso].filter(Boolean).length;
      expect(`${clave}:${tipos}`).toBe(`${clave}:1`);
      // Columnas fijas, o calculadas con los datos (p. ej. una por fecha)
      const columnas = typeof s.columnas === 'function' ? s.columnas({ cultos: [{ fecha: '2026-12-13T15:00:00Z' }] }) : s.columnas;
      if (s.filas) columnas.forEach((col) => expect(col.etiqueta).toBeTruthy());
    });
  });
});
