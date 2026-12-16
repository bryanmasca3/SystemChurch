import PropTypes from 'prop-types';
import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Icon } from '@iconify/react';
import peopleFill from '@iconify/icons-eva/people-fill';
import personFill from '@iconify/icons-eva/person-fill';
import personAddFill from '@iconify/icons-eva/person-add-fill';
import homeFill from '@iconify/icons-eva/home-fill';
import gridFill from '@iconify/icons-eva/grid-fill';
import archiveFill from '@iconify/icons-eva/archive-fill';
import creditCardFill from '@iconify/icons-eva/credit-card-fill';
import heartFill from '@iconify/icons-eva/heart-fill';
import brushFill from '@iconify/icons-eva/brush-fill';
import { alpha } from '@mui/material/styles';
import { Box, Card, CardActionArea, Container, Grid, Skeleton, Stack, Typography } from '@mui/material';
import Page from '../components/Page';
import { LOGO_URL } from '../components/Logo';
import cliente from '../api/cliente';
import { useAuth } from '../contexts/AuthContext';
import IGLESIA from '../config/iglesia';
import { diaRelativo } from '../utils/recordatorios';
import { enumTexto, etiqueta, fecha, moneda } from '../utils/formato';
import { CumpleanosDelMes, MisAsignaciones, RecordatoriosSemana } from '../components/inicio/PanelesInicio';

// Indicadores del tablero: cada uno se pide solo si el usuario tiene permiso de lectura.
// `color` es una clave de la paleta del tema.
const INDICADORES = [
  { titulo: 'Miembros', icono: peopleFill, color: 'primary', modulo: 'miembros', url: '/miembro', ruta: '/dashboard/r/miembros', valor: (d) => d.meta?.total },
  {
    titulo: 'Adherentes',
    icono: personAddFill,
    color: 'secondary',
    modulo: 'personas',
    url: '/persona',
    params: { condicion: 'adherente' },
    ruta: '/dashboard/r/adherentes',
    valor: (d) => d.meta?.total
  },
  { titulo: 'Personas', icono: personFill, color: 'info', modulo: 'personas', url: '/persona', ruta: '/dashboard/r/personas', valor: (d) => d.meta?.total },
  { titulo: 'Familias', icono: homeFill, color: 'success', modulo: 'familias', url: '/familia', ruta: '/dashboard/r/familias', valor: (d) => d.meta?.total },
  { titulo: 'Departamentos', icono: gridFill, color: 'secondary', modulo: 'integrantes', url: '/departamento', ruta: '/dashboard/r/departamentos', valor: (d) => d.length },
  { titulo: 'Bienes del inventario', icono: archiveFill, color: 'warning', modulo: 'inventario', url: '/inventario', ruta: '/dashboard/r/inventario', valor: (d) => d.meta?.total },
  {
    titulo: 'Saldo total de fondos',
    icono: creditCardFill,
    color: 'success',
    modulo: 'fondos',
    url: '/finanzas/fondos',
    params: { activo: true },
    ruta: '/dashboard/r/fondos',
    valor: (d) => moneda(d.reduce((s, f) => s + (Number(f.saldo_actual) || 0), 0))
  },
  {
    titulo: 'Casos pastorales abiertos',
    icono: heartFill,
    color: 'error',
    modulo: 'diaconia',
    url: '/pastoral/casos',
    params: { abiertos: true },
    ruta: '/dashboard/r/casos',
    valor: (d) => d.meta?.total
  },
  {
    titulo: 'Turno de limpieza actual',
    icono: brushFill,
    color: 'info',
    modulo: 'rolLimpieza',
    url: '/rol-limpieza/actual',
    ruta: '/dashboard/r/rolLimpieza',
    valor: (d) => (d ? etiqueta(d.responsables) : 'Sin turno'),
    detalle: (d) => (d?.date ? `${diaRelativo(d.date)} · ${fecha(d.date)}` : ''),
    texto: true
  }
];

function Indicador({ def }) {
  const [estado, setEstado] = useState({ valor: undefined, detalle: '' });

  useEffect(() => {
    let activo = true;
    cliente
      .get(def.url, { params: { limite: 1, ...def.params } })
      .then(({ data }) => activo && setEstado({ valor: def.valor(data), detalle: def.detalle?.(data) || '' }))
      .catch(() => activo && setEstado({ valor: '—', detalle: '' }));
    return () => {
      activo = false;
    };
  }, [def]);

  return (
    <Card sx={{ height: '100%', transition: 'transform .2s, box-shadow .2s', '&:hover': { transform: 'translateY(-2px)' } }}>
      <CardActionArea component={RouterLink} to={def.ruta} sx={{ p: 3, height: '100%' }}>
        <Stack direction="row" alignItems="flex-start" spacing={2}>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              {def.titulo}
            </Typography>
            {estado.valor === undefined ? (
              <Skeleton width={90} height={44} />
            ) : (
              <Typography
                variant={def.texto ? 'subtitle1' : 'h3'}
                sx={{ mt: def.texto ? 1 : 0.5, color: 'primary.main', fontWeight: 700, lineHeight: 1.3 }}
              >
                {estado.valor ?? '—'}
              </Typography>
            )}
            {estado.detalle && (
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {estado.detalle}
              </Typography>
            )}
          </Box>
          <Box
            sx={{
              width: 48,
              height: 48,
              flexShrink: 0,
              borderRadius: 1.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: `${def.color}.main`,
              bgcolor: (t) => alpha(t.palette[def.color].main, 0.12)
            }}
          >
            <Icon icon={def.icono} width={26} height={26} />
          </Box>
        </Stack>
      </CardActionArea>
    </Card>
  );
}

Indicador.propTypes = { def: PropTypes.object.isRequired };

function Bienvenida({ usuario }) {
  const hoy = new Date().toLocaleDateString('es-PE', {
    timeZone: 'America/Lima',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  return (
    <Card
      sx={{
        mb: 4,
        p: { xs: 3, md: 4 },
        border: 'none',
        color: 'common.white',
        overflow: 'hidden',
        background: (t) => `linear-gradient(120deg, ${t.palette.primary.main} 0%, ${t.palette.primary.light} 160%)`
      }}
    >
      {/* Logo de fondo como marca de agua */}
      <Box
        component="img"
        src={LOGO_URL}
        alt=""
        sx={{
          position: 'absolute',
          right: { xs: -60, md: 24 },
          top: '50%',
          transform: 'translateY(-50%)',
          width: { xs: 160, md: 190 },
          opacity: { xs: 0.12, md: 0.9 },
          borderRadius: '50%',
          bgcolor: 'common.white',
          p: 0.5,
          boxShadow: '0 12px 32px rgba(0,0,0,0.3)'
        }}
      />
      <Box sx={{ position: 'relative', maxWidth: { md: 'calc(100% - 240px)' } }}>
        <Typography variant="overline" sx={{ color: 'common.white', fontWeight: 700, opacity: 0.85, letterSpacing: 1.5 }}>
          {IGLESIA.nombre} {IGLESIA.sede}
        </Typography>
        <Typography variant="h3" sx={{ mt: 0.5 }}>
          Hola, {usuario?.nombre}
        </Typography>
        <Typography sx={{ mt: 1, opacity: 0.8, textTransform: 'capitalize' }}>{hoy}</Typography>
        <Typography variant="body2" sx={{ mt: 2, opacity: 0.7 }}>
          Ingresaste como {enumTexto(usuario?.rol)}. Usa el menú para ver y registrar la información de la iglesia según
          tus permisos.
        </Typography>
      </Box>
    </Card>
  );
}

Bienvenida.propTypes = { usuario: PropTypes.object };

export default function Inicio() {
  const { usuario, puede } = useAuth();
  const visibles = INDICADORES.filter((i) => puede(i.modulo, 'leer'));

  return (
    <Page title={`Inicio | ${IGLESIA.nombre} ${IGLESIA.sede}`}>
      <Container maxWidth="xl">
        <Bienvenida usuario={usuario} />
        <Typography variant="h6" sx={{ mb: 2, color: 'text.primary' }}>
          Resumen
        </Typography>
        <Grid container spacing={3}>
          {visibles.map((def) => (
            <Grid item xs={12} sm={6} md={3} key={def.titulo}>
              <Indicador def={def} />
            </Grid>
          ))}
        </Grid>

        <Grid container spacing={3} sx={{ mt: 0.5 }}>
          {/* Lo que le toca al usuario (si está vinculado a un miembro) */}
          {usuario?.miembro && (
            <Grid item xs={12} md={6} lg={4}>
              <MisAsignaciones />
            </Grid>
          )}
          {/* Para quien organiza los cultos de su departamento */}
          {puede('sesiones', 'escribir') && (
            <Grid item xs={12} md={6} lg={4}>
              <RecordatoriosSemana />
            </Grid>
          )}
          <Grid item xs={12} md={6} lg={4}>
            <CumpleanosDelMes />
          </Grid>
        </Grid>
      </Container>
    </Page>
  );
}
