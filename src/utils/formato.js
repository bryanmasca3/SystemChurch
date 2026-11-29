// Formato de valores que devuelve la API (fechas ISO, referencias pobladas, enums con guion bajo)

const ZONA = 'America/Lima';

/** Una fecha guardada a medianoche UTC (datos antiguos) se muestra en UTC; el resto, en hora de Perú. */
const zonaDe = (iso) => (/T00:00:00(\.000)?Z$/.test(iso) ? 'UTC' : ZONA);

export const esFechaIso = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v);

export const fecha = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString('es-PE', { timeZone: zonaDe(String(iso)), day: '2-digit', month: '2-digit', year: 'numeric' });
};

export const fechaHora = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('es-PE', {
    timeZone: ZONA,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const moneda = (n) =>
  n == null || n === '' ? '' : `S/ ${Number(n).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** "suspension_santa_cena" -> "Suspension santa cena" */
export const enumTexto = (v) => {
  if (v == null || v === '') return '';
  const s = String(v).replace(/_/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** Texto legible de una referencia poblada (persona, miembro, catálogo, departamento...). */
export const etiqueta = (v) => {
  if (v == null) return '';
  if (typeof v !== 'object') return String(v);
  if (Array.isArray(v)) return v.map(etiqueta).filter(Boolean).join(', ');
  if (v.person) return etiqueta(v.person);
  if (v.name || v.surname) return [v.name, v.surname].filter(Boolean).join(' ');
  if (v.invitado) return `${v.invitado}${v.iglesia ? ` (${v.iglesia})` : ''}`;
  if (v.miembro) return etiqueta(v.miembro);
  const texto =
    v.description ?? v.nombre ?? v.titulo ?? v.subject ?? v.nombre_ubigeo ?? v.periodo ?? v.correo ?? v.code;
  if (texto != null) return String(texto);
  if (v.date) return fechaHora(v.date);
  return v._id ? String(v._id) : '';
};

/** Valor anidado por ruta "a.b.c". */
export const leerRuta = (obj, ruta) => ruta.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);

/** Asigna un valor anidado por ruta "a.b.c" (muta el objeto). */
export const escribirRuta = (obj, ruta, valor) => {
  const claves = ruta.split('.');
  let o = obj;
  claves.slice(0, -1).forEach((k) => {
    if (o[k] == null || typeof o[k] !== 'object') o[k] = {};
    o = o[k];
  });
  o[claves[claves.length - 1]] = valor;
  return obj;
};

/** Muestra cualquier valor en una celda. */
export const celda = (v, tipo) => {
  if (v == null || v === '') return '';
  switch (tipo) {
    case 'fecha':
      return fecha(v);
    case 'fechaHora':
      return fechaHora(v);
    case 'moneda':
      return moneda(v);
    case 'enum':
      return enumTexto(v);
    case 'booleano':
      return v ? 'Sí' : 'No';
    default:
      break;
  }
  if (typeof v === 'boolean') return v ? 'Sí' : 'No';
  if (esFechaIso(v)) return fecha(v);
  if (typeof v === 'object') return etiqueta(v);
  return String(v);
};
