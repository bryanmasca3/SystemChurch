import PropTypes from 'prop-types';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Icon } from '@iconify/react';
import printerFill from '@iconify/icons-eva/printer-fill';
import downloadFill from '@iconify/icons-eva/download-fill';
import { Alert, Box, Button, Card, CircularProgress, Container, Grid, Stack, Typography } from '@mui/material';
import Page from '../components/Page';
import { LOGO_URL } from '../components/Logo';
import Campo from '../components/crud/Campo';
import { objetoPorId } from '../components/crud/ReferenciaSelect';
import IGLESIA from '../config/iglesia';
import { enumTexto, etiqueta, fecha } from '../utils/formato';
import ResultadoVista from '../components/crud/ResultadoVista';
import ReporteVista from '../components/reportes/ReporteVista';
import exportarExcel from '../utils/exportarExcel';
import cliente, { mensajeError } from '../api/cliente';
import { CONSULTAS } from '../config/consultas';
import { useAuth } from '../contexts/AuthContext';
import Page404 from './Page404';

const parametros = (valores) =>
  Object.fromEntries(Object.entries(valores).filter(([, v]) => v !== '' && v != null));

/** Texto legible de un filtro aplicado (para el encabezado impreso). */
const textoFiltro = (campo, v) => {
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

/** Encabezado que solo aparece al imprimir o guardar en PDF. */
function EncabezadoImpresion({ titulo, filtros }) {
  const ahora = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima', dateStyle: 'long', timeStyle: 'short' });
  return (
    <Box className="solo-impresion" sx={{ mb: 3 }}>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ pb: 1.5, borderBottom: '2px solid', borderColor: 'primary.main' }}>
        <Box component="img" src={LOGO_URL} alt="" sx={{ width: 56, height: 56 }} />
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="overline" sx={{ color: 'primary.main', fontWeight: 700, lineHeight: 1.4 }}>
            Iglesia Evangélica Peruana · {IGLESIA.sede}
          </Typography>
          <Typography variant="h5" sx={{ color: 'primary.main' }}>
            {titulo}
          </Typography>
        </Box>
        <Typography variant="caption" sx={{ color: 'text.secondary', textAlign: 'right' }}>
          Generado el
          <br />
          {ahora}
        </Typography>
      </Stack>
      {filtros.length > 0 && (
        <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
          {filtros.map(([e, t]) => `${e}: ${t}`).join(' · ')}
        </Typography>
      )}
    </Box>
  );
}

EncabezadoImpresion.propTypes = { titulo: PropTypes.string, filtros: PropTypes.array };

function ConsultaPage({ config }) {
  const campos = config.campos || [];
  const [valores, setValores] = useState(() => Object.fromEntries(campos.map((c) => [c.nombre, c.porDefecto ?? ''])));
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [aplicados, setAplicados] = useState({});
  const [exportando, setExportando] = useState(false);

  const consultar = useCallback(
    async (v) => {
      setCargando(true);
      setError('');
      try {
        const { data } = await cliente.get(config.url, { params: { ...parametros(v), limite: 100 } });
        setDatos(data);
        setAplicados(parametros(v));
      } catch (e) {
        setError(mensajeError(e));
        setDatos(null);
      } finally {
        setCargando(false);
      }
    },
    [config.url]
  );

  // Se ejecuta al abrir si no faltan campos obligatorios
  useEffect(() => {
    const listos = campos.every((c) => !c.requerido || valores[c.nombre]);
    if (listos) consultar(valores);
  }, []);

  const filtrosTexto = campos.filter((c) => aplicados[c.nombre] != null).map((c) => [c.etiqueta, textoFiltro(c, aplicados[c.nombre])]);

  // El título del documento es el nombre sugerido del PDF
  const imprimir = () => {
    const anterior = document.title;
    document.title = `${config.titulo} - ${new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' })}`;
    window.print();
    document.title = anterior;
  };

  const exportar = async () => {
    setExportando(true);
    setError('');
    try {
      await exportarExcel({ titulo: config.titulo, secciones: config.secciones, datos, filtros: filtrosTexto });
    } catch (e) {
      setError(`No se pudo generar el Excel: ${e.message}`);
    } finally {
      setExportando(false);
    }
  };

  return (
    <Page title={`${config.titulo} | IEP`}>
      <Container maxWidth="xl">
        <EncabezadoImpresion titulo={config.titulo} filtros={filtrosTexto} />
        <Stack className="no-imprimir" direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} justifyContent="space-between" sx={{ mb: 3 }}>
          <Box>
            <Typography variant="h4">{config.titulo}</Typography>
            {config.descripcion && (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {config.descripcion}
              </Typography>
            )}
          </Box>
          <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
            {config.secciones && (
              <Button
                variant="outlined"
                startIcon={exportando ? <CircularProgress size={16} /> : <Icon icon={downloadFill} />}
                onClick={exportar}
                disabled={!datos || cargando || exportando}
              >
                Exportar a Excel
              </Button>
            )}
            <Button variant="outlined" startIcon={<Icon icon={printerFill} />} onClick={imprimir} disabled={!datos || cargando}>
              Imprimir / PDF
            </Button>
          </Stack>
        </Stack>

        {campos.length > 0 && (
          <Card className="no-imprimir" sx={{ p: 2, mb: 3 }}>
            <Grid
              container
              spacing={2}
              alignItems="center"
              component="form"
              onSubmit={(e) => {
                e.preventDefault();
                consultar(valores);
              }}
            >
              {campos.map((c) => (
                <Grid item xs={12} sm={6} md={3} key={c.nombre}>
                  <Campo campo={c} valor={valores[c.nombre]} valores={valores} onChange={(v) => setValores((p) => ({ ...p, [c.nombre]: v }))} />
                </Grid>
              ))}
              <Grid item xs={12} sm={6} md={3}>
                <Button type="submit" variant="contained">
                  Consultar
                </Button>
              </Grid>
            </Grid>
          </Card>
        )}

        {error && (
          <Alert className="no-imprimir" severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {cargando ? (
          <Box sx={{ textAlign: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          // Con `secciones` el reporte tiene columnas propias; sin ellas, vista genérica
          (config.secciones ? <ReporteVista secciones={config.secciones} datos={datos} /> : <ResultadoVista datos={datos} />)
        )}
      </Container>
    </Page>
  );
}

export default function Consulta() {
  const { clave } = useParams();
  const { puede } = useAuth();
  const config = CONSULTAS[clave];
  if (!config || !puede(config.modulo, 'leer')) return <Page404 />;
  return <ConsultaPage key={clave} config={config} />;
}
