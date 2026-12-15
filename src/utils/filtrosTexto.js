import { objetoPorId } from '../components/crud/ReferenciaSelect';
import { enumTexto, etiqueta, fecha } from './formato';

/** Texto legible de un filtro aplicado (para el encabezado impreso y el Excel). */
export const textoFiltro = (campo, v) => {
  switch (campo.tipo) {
    case 'ref':
      return (Array.isArray(v) ? v : [v]).map((id) => etiqueta(objetoPorId(id)) || id).join(', ');
    case 'opciones': {
      const o = (campo.opciones || []).find((x) => (typeof x === 'object' ? x.valor : x) === v);
      return typeof o === 'object' ? o.etiqueta : enumTexto(v);
    }
    case 'fecha':
      return fecha(`${v}T12:00:00-05:00`);
    case 'booleano':
      return v ? 'Sí' : 'No';
    default:
      return String(v);
  }
};

/** [[etiqueta, texto], ...] de los filtros con valor. */
export const filtrosAplicados = (campos, valores) =>
  campos
    .filter((c) => valores[c.nombre] !== '' && valores[c.nombre] != null && !(Array.isArray(valores[c.nombre]) && !valores[c.nombre].length))
    .map((c) => [c.etiqueta, textoFiltro(c, valores[c.nombre])]);
