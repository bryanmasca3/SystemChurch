import PropTypes from 'prop-types';
import { Alert, Box, Card, Grid, Typography } from '@mui/material';
import TablaDatos from '../crud/TablaDatos';
import { celda } from '../../utils/formato';

/**
 * Reporte con secciones definidas en config/consultas.js (`secciones`):
 *  - { titulo, datos: [{ etiqueta, valor: (d) => v, tipo? }] }   → ficha de indicadores
 *  - { titulo, filas: (d) => [], columnas: [{ campo | render, etiqueta, tipo? }] | (d) => [...], vacio? } → tabla
 *  - { aviso: (d) => texto }                                     → aviso (si devuelve texto)
 * La misma definición se usa para exportar a Excel (utils/exportarExcel.js).
 */
function Indicadores({ titulo, datos, respuesta }) {
  return (
    <Card sx={{ p: 2.5, mb: 3 }}>
      {titulo && (
        <Typography variant="subtitle1" sx={{ mb: 1.5 }}>
          {titulo}
        </Typography>
      )}
      <Grid container spacing={2}>
        {datos.map((d) => {
          const v = d.valor(respuesta);
          return (
            <Grid item xs={6} sm={4} md={3} key={d.etiqueta}>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                {d.etiqueta}
              </Typography>
              <Typography variant="h6" sx={{ color: 'primary.main' }}>
                {celda(v, d.tipo) || '—'}
              </Typography>
            </Grid>
          );
        })}
      </Grid>
    </Card>
  );
}

Indicadores.propTypes = { titulo: PropTypes.string, datos: PropTypes.array, respuesta: PropTypes.any };

export default function ReporteVista({ secciones, datos }) {
  if (datos == null) return null;
  return (
    <Box>
      {secciones.map((s, i) => {
        if (s.aviso) {
          const texto = s.aviso(datos);
          return texto ? (
            <Alert key={i} severity="info" sx={{ mb: 3 }}>
              {texto}
            </Alert>
          ) : null;
        }
        if (s.datos) return <Indicadores key={i} titulo={s.titulo} datos={s.datos} respuesta={datos} />;
        const filas = s.filas(datos) || [];
        const columnas = typeof s.columnas === 'function' ? s.columnas(datos) : s.columnas;
        return (
          <Card key={i} sx={{ mb: 3 }}>
            {s.titulo && (
              <Typography variant="subtitle1" sx={{ p: 2, pb: 1 }}>
                {s.titulo} ({filas.length})
              </Typography>
            )}
            <TablaDatos columnas={columnas} filas={filas} vacio={s.vacio || 'Sin datos'} />
          </Card>
        );
      })}
    </Box>
  );
}

ReporteVista.propTypes = { secciones: PropTypes.array.isRequired, datos: PropTypes.any };
