import PropTypes from 'prop-types';
import { Box, Card, Grid, Typography } from '@mui/material';
import TablaDatos from './TablaDatos';
import { celda, enumTexto, esFechaIso, etiqueta } from '../../utils/formato';
import { objetoPorId } from './ReferenciaSelect';

// Campos internos que no aportan al usuario
const OCULTOS = new Set(['_id', '__v', 'id', 'createdAt', 'updatedAt', 'contrasena']);

// Nombres de campos del backend (en inglés o abreviados) que no vienen en la configuración de la pantalla
const DICCIONARIO = {
  name: 'Nombres',
  surname: 'Apellidos',
  doi: 'DNI',
  phone: 'Teléfono',
  mail: 'Correo',
  dob: 'Fecha de nacimiento',
  gender: 'Género',
  civilstatus: 'Estado civil',
  address: 'Dirección',
  reference: 'Referencia',
  departament: 'Departamento',
  province: 'Provincia',
  district: 'Distrito',
  departamentdob: 'Departamento de nacimiento',
  provincedob: 'Provincia de nacimiento',
  districtdob: 'Distrito de nacimiento',
  person: 'Persona',
  state: 'Estado',
  datebaptism: 'Fecha de bautismo',
  placebaptism: 'Lugar de bautismo',
  dateconvert: 'Fecha de conversión',
  placeconvert: 'Lugar de conversión',
  testimony: 'Testimonio',
  service: 'Servicio',
  date: 'Fecha',
  day: 'Día',
  begintime: 'Hora de inicio',
  endtime: 'Hora de fin',
  observation: 'Observación',
  description: 'Descripción',
  typemeeting: 'Tipo de reunión',
  subject: 'Asunto',
  member: 'Miembro',
  membermain: 'Responsable',
  meeting: 'Reunión',
  role: 'Cargo',
  code: 'Código',
  adhesion: 'Adhesión',
  invitado_por: 'Invitado por',
  registrado_por: 'Registrado por',
  condicion: 'Condición'
};

// Un id suelto (24 hex) no le dice nada al usuario: se muestra el nombre si está cargado, o se oculta
const esId = (v) => typeof v === 'string' && /^[0-9a-f]{24}$/i.test(v);
const legible = (v) => {
  if (esId(v)) return etiqueta(objetoPorId(v)) || null;
  if (Array.isArray(v) && v.length && v.every(esId)) {
    const textos = v.map((x) => etiqueta(objetoPorId(x))).filter(Boolean);
    return textos.length ? textos.join(', ') : null;
  }
  return v;
};

const esPrimitivo = (v) => v == null || ['string', 'number', 'boolean'].includes(typeof v);
const esReferencia = (v) => v && typeof v === 'object' && !Array.isArray(v) && Boolean(etiqueta(v)) && '_id' in v;

/** Columnas automáticas para un arreglo de objetos: claves con valores simples o referencias. */
const columnasDe = (filas, rotulo) => {
  const claves = [];
  filas.slice(0, 50).forEach((f) =>
    Object.entries(f || {}).forEach(([k, v]) => {
      if (OCULTOS.has(k) || claves.includes(k)) return;
      if (esPrimitivo(v) || esReferencia(v) || (Array.isArray(v) && v.every(esPrimitivo))) claves.push(k);
    })
  );
  return claves.slice(0, 12).map((k) => ({
    campo: k,
    etiqueta: rotulo(k),
    render: (f) => {
      const v = legible(f[k]);
      if (v == null) return '';
      if (Array.isArray(v)) return v.join(', ');
      if (typeof v === 'number') return v.toLocaleString('es-PE');
      return celda(v);
    }
  }));
};

/**
 * Muestra cualquier respuesta JSON de la API de forma legible:
 * arreglos de objetos como tablas, objetos como fichas y valores simples como texto.
 */
export default function ResultadoVista({ datos, titulo, nivel = 0, etiquetas = {}, prefijo = '' }) {
  if (datos == null) return null;
  // Etiqueta de un campo: la de la pantalla (config), la del diccionario o el nombre legible
  const rotulo = (k) => etiquetas[`${prefijo}${k}`] ?? etiquetas[k] ?? DICCIONARIO[k] ?? enumTexto(k);

  if (Array.isArray(datos)) {
    if (!datos.length) {
      return (
        <Box sx={{ mb: 2 }}>
          {titulo && <Typography variant="subtitle1">{titulo}</Typography>}
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Sin datos
          </Typography>
        </Box>
      );
    }
    if (datos.every(esPrimitivo)) {
      return (
        <Box sx={{ mb: 2 }}>
          {titulo && <Typography variant="subtitle1">{titulo}</Typography>}
          <Typography variant="body2">{datos.map((d) => celda(d)).join(', ')}</Typography>
        </Box>
      );
    }
    return (
      <Card sx={{ mb: 3 }}>
        {titulo && (
          <Typography variant="subtitle1" sx={{ p: 2, pb: 1 }}>
            {titulo} ({datos.length})
          </Typography>
        )}
        <TablaDatos columnas={columnasDe(datos, rotulo)} filas={datos} />
      </Card>
    );
  }

  if (typeof datos !== 'object') {
    return <Typography variant="body2">{celda(datos)}</Typography>;
  }

  // Respuesta paginada { data, meta }
  if (Array.isArray(datos.data) && datos.meta) {
    return <ResultadoVista datos={datos.data} titulo={titulo} nivel={nivel} etiquetas={etiquetas} prefijo={prefijo} />;
  }

  const entradas = Object.entries(datos)
    .filter(([k]) => !OCULTOS.has(k))
    .map(([k, v]) => [k, legible(v)])
    .filter(([, v]) => v != null);
  const simples = entradas.filter(([, v]) => esPrimitivo(v) || esFechaIso(v) || esReferencia(v) || (Array.isArray(v) && v.every(esPrimitivo)));
  const compuestas = entradas.filter(([e]) => !simples.some(([s]) => s === e));

  return (
    <Box sx={{ mb: 2 }}>
      {titulo && (
        <Typography variant={nivel ? 'subtitle1' : 'h6'} sx={{ mb: 1 }}>
          {titulo}
        </Typography>
      )}
      {simples.length > 0 && (
        <Card sx={{ p: 2, mb: 2 }}>
          <Grid container spacing={1.5}>
            {simples.map(([k, v]) => (
              <Grid item xs={12} sm={6} md={4} key={k}>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {rotulo(k)}
                </Typography>
                <Typography variant="body2" sx={{ wordBreak: 'break-word' }}>
                  {Array.isArray(v) ? v.join(', ') : celda(v) || '—'}
                </Typography>
              </Grid>
            ))}
          </Grid>
        </Card>
      )}
      {compuestas.map(([k, v]) => (
        <ResultadoVista key={k} datos={v} titulo={rotulo(k)} nivel={nivel + 1} etiquetas={etiquetas} prefijo={`${prefijo}${k}.`} />
      ))}
    </Box>
  );
}

ResultadoVista.propTypes = {
  datos: PropTypes.any,
  titulo: PropTypes.string,
  nivel: PropTypes.number,
  etiquetas: PropTypes.object,
  prefijo: PropTypes.string
};
