import { escribirRuta, leerRuta } from '../../utils/formato';

/**
 * Definición de un campo de formulario:
 * {
 *   nombre: 'person.name' (ruta en el body; admite anidados),
 *   etiqueta, tipo, requerido, ayuda, opciones (enum), url (ref), buscar (ref grande),
 *   multiple (ref), soloCrear, soloEditar, nulo (al vaciarlo en edición envía null),
 *   visible: (valores, registro) => boolean, ancho: 6 | 12
 * }
 * Tipos: texto, textoLargo, numero, correo, contrasena, fecha, fechaHora, hora, booleano,
 *        opciones, ref, lista (arreglo de textos separados por coma),
 *        lineas (arreglo de textos, uno por línea y en orden: canciones, orden del culto...)
 */

const OFFSET_PERU = '-05:00';
const PERU_MS = 5 * 60 * 60 * 1000;

/** ISO -> "AAAA-MM-DD" para <input type="date"> (en hora de Perú salvo datos a medianoche UTC). */
const aInputFecha = (iso) => {
  if (!iso) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  if (/T00:00:00(\.000)?Z$/.test(iso)) return iso.slice(0, 10);
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : new Date(d.getTime() - PERU_MS).toISOString().slice(0, 10);
};

/** ISO -> "AAAA-MM-DDTHH:mm" (hora de Perú) para <input type="datetime-local">. */
const aInputFechaHora = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : new Date(d.getTime() - PERU_MS).toISOString().slice(0, 16);
};

const idDe = (v) => (v && typeof v === 'object' ? v._id : v);

// `visible(valores, registro)`: registro es el documento que se edita (null al crear)
export const camposVisibles = (campos, valores, modo, registro) =>
  campos.filter(
    (c) =>
      !(modo === 'editar' && c.soloCrear) &&
      !(modo === 'crear' && c.soloEditar) &&
      (!c.visible || c.visible(valores, modo === 'editar' ? registro : null))
  );

/** Valores iniciales del formulario a partir de un registro (o vacíos al crear). */
export const valoresIniciales = (campos, registro) => {
  const valores = {};
  campos.forEach((c) => {
    const v = registro ? leerRuta(registro, c.nombre) : c.porDefecto;
    let r;
    switch (c.tipo) {
      case 'ref':
        r = c.multiple ? (v || []).map(idDe) : idDe(v) ?? '';
        break;
      case 'fecha':
        r = aInputFecha(v);
        break;
      case 'fechaHora':
        r = aInputFechaHora(v);
        break;
      case 'booleano':
        r = Boolean(v);
        break;
      case 'lista':
        r = Array.isArray(v) ? v.join(', ') : v || '';
        break;
      case 'lineas':
        r = Array.isArray(v) ? v.join('\n') : v || '';
        break;
      default:
        r = v == null ? '' : String(v);
    }
    valores[c.nombre] = r;
  });
  return valores;
};

/** Convierte el valor del formulario al formato que espera la API. `undefined` = no enviar. */
const aApi = (c, v) => {
  const vacio = v === '' || v == null || (Array.isArray(v) && !v.length && !c.multiple);
  if (vacio) return undefined;
  switch (c.tipo) {
    case 'numero':
      return Number(v);
    case 'fecha':
      return `${v}T00:00:00${OFFSET_PERU}`;
    case 'fechaHora':
      return `${v}:00${OFFSET_PERU}`;
    case 'lista':
      return String(v)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    case 'lineas': {
      const lineas = String(v)
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      return lineas.length ? lineas : undefined;
    }
    case 'contrasena':
    case 'texto':
    case 'textoLargo':
    case 'correo':
      return String(v).trim();
    default:
      return v;
  }
};

/**
 * Arma el body. Al crear se omiten los vacíos. Al editar solo se envía lo que cambió
 * (los esquemas de actualización del backend son parciales y rechazan algunos campos).
 */
export const construirBody = (campos, valores, modo, iniciales) => {
  const body = {};
  campos.forEach((c) => {
    if (c.soloLectura || c.seccion) return;
    const v = valores[c.nombre];
    if (modo === 'editar' && JSON.stringify(v) === JSON.stringify(iniciales[c.nombre])) return;
    let api = aApi(c, v);
    if (api === undefined) {
      if (modo !== 'editar') return;
      if (c.tipo === 'booleano') api = false;
      else if (c.nulo) api = null;
      else if (['texto', 'textoLargo'].includes(c.tipo)) api = '';
      else if (c.tipo === 'lista' || c.tipo === 'lineas' || c.multiple) api = [];
      else return;
    }
    escribirRuta(body, c.nombre, api);
  });
  return body;
};

/** Valida los obligatorios visibles. Devuelve { campo: mensaje }. */
export const validar = (campos, valores) => {
  const errores = {};
  campos.forEach((c) => {
    const v = valores[c.nombre];
    const vacio = v === '' || v == null || (Array.isArray(v) && !v.length);
    if (c.requerido && vacio && c.tipo !== 'booleano') errores[c.nombre] = 'Obligatorio';
  });
  return errores;
};
