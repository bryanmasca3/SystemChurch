import PropTypes from 'prop-types';
import { useState } from 'react';
import {
  Alert,
  Box,
  Card,
  Chip,
  Container,
  FormControlLabel,
  Grid,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography
} from '@mui/material';
import Page from '../components/Page';
import Label from '../components/Label';
import Scrollbar from '../components/Scrollbar';
import { useAuth } from '../contexts/AuthContext';
import { enumTexto } from '../utils/formato';

/**
 * "Mis permisos": qué puede ver y editar el usuario en cada módulo, dónde (toda la iglesia o sus
 * departamentos) y por qué (su rol o cada cargo que se lo da). Todo sale de GET /login/perfil.
 */

// Módulos de permisos (backend: src/config/permisos.js), agrupados como en el menú
const GRUPOS = [
  {
    titulo: 'Personas',
    modulos: [
      ['personas', 'Personas y adherentes'],
      ['miembros', 'Miembros'],
      ['familias', 'Familias'],
      ['membresia', 'Historial de membresía'],
      ['padron', 'Padrón y reportes de membresía'],
      ['dones', 'Dones, capacidades y profesiones']
    ]
  },
  {
    titulo: 'Registro eclesiástico',
    modulos: [
      ['actas', 'Actas de bautismo, matrimonio y dedicación'],
      ['disciplina', 'Actas de disciplina (confidencial)'],
      ['oficiales', 'Oficiales'],
      ['composicion', 'Composición eclesial']
    ]
  },
  {
    titulo: 'Cultos y actividades',
    modulos: [
      ['calendario', 'Calendario'],
      ['servicios', 'Servicios'],
      ['sesiones', 'Cultos, programa y asistencia'],
      ['eventos', 'Eventos'],
      ['reuniones', 'Reuniones'],
      ['rolLimpieza', 'Rol de limpieza']
    ]
  },
  {
    titulo: 'Departamentos',
    modulos: [
      ['departamentos', 'Lista de departamentos'],
      ['integrantes', 'Integrantes e inscritos']
    ]
  },
  {
    titulo: 'Pastoral',
    modulos: [
      ['tablero', 'Tablero pastoral'],
      ['alertas', 'Alertas de inasistencia'],
      ['visitas', 'Visitas pastorales'],
      ['diaconia', 'Necesitados y enfermos'],
      ['oracion', 'Peticiones de oración']
    ]
  },
  {
    titulo: 'Inventario',
    modulos: [
      ['inventario', 'Bienes'],
      ['movimientosInventario', 'Préstamos, entradas y bajas'],
      ['inventarioAnual', 'Inventario anual']
    ]
  },
  {
    titulo: 'Finanzas',
    modulos: [
      ['movimientosFinancieros', 'Ingresos, egresos y transferencias'],
      ['fondos', 'Fondos'],
      ['cierres', 'Cierres de mes'],
      ['reportesFinancieros', 'Reportes financieros'],
      ['diezmos', 'Quién dio cada diezmo (confidencial)'],
      ['categoriasFinancieras', 'Categorías financieras'],
      ['cierresReabrir', 'Reabrir un mes cerrado']
    ]
  },
  {
    titulo: 'Administración',
    modulos: [
      ['usuarios', 'Usuarios'],
      ['bitacora', 'Bitácora'],
      ['catalogos', 'Catálogos'],
      ['ubigeo', 'Ubigeo']
    ]
  }
];

const ROL = {
  administrador: 'Administrador',
  pastor: 'Pastor',
  miembro: 'Miembro'
};

const TIPO_DEP = { consistorio: 'Consistorio', diaconia: 'Diaconía', liturgia: 'Ministerio de Liturgia' };

/** Ver y editar / Solo ver / Sin acceso. */
const nivel = (p) => {
  if (p?.escribir) return { texto: 'Ver y editar', color: 'success' };
  if (p?.leer) return { texto: 'Solo ver', color: 'info' };
  return { texto: 'Sin acceso', color: 'default' };
};

/** Toda la iglesia, o sus departamentos por nombre (+ lo de la iglesia). */
const alcance = (p, nombreDep) => {
  const valor = p?.escribir || p?.leer;
  if (!valor) return '—';
  if (valor === true) return 'Toda la iglesia';
  const deps = (p.departamentos || []).map((id) => nombreDep[id] || 'Departamento').join(', ');
  return [deps || 'Sus departamentos', p.iglesia && 'y lo de la iglesia (sin departamento)'].filter(Boolean).join(' ');
};

/** Por qué tiene el permiso: su rol, ser miembro, o cada cargo. */
const origenTexto = (o) => {
  const accion = o.valor === 'E' ? 'ver y editar' : 'ver';
  if (o.departamento) return `${o.cargo || 'Integrante'} en ${o.departamento} (${accion})`;
  if (o.rol === 'miembro') return `Todo miembro (${accion})`;
  return `Rol ${ROL[o.rol] || enumTexto(o.rol)} (${accion})`;
};

function TablaGrupo({ titulo, filas }) {
  return (
    <Card sx={{ mb: 3 }}>
      <Typography variant="subtitle1" sx={{ p: 2, pb: 1 }}>
        {titulo}
      </Typography>
      <Scrollbar>
        <Table size="small" sx={{ minWidth: 720 }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: '30%' }}>Módulo</TableCell>
              <TableCell sx={{ width: 130 }}>Acceso</TableCell>
              <TableCell>Dónde</TableCell>
              <TableCell>Por qué</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filas.map((f) => (
              <TableRow key={f.clave} hover sx={!f.permiso?.leer ? { opacity: 0.55 } : undefined}>
                <TableCell>{f.nombre}</TableCell>
                <TableCell>
                  <Label color={f.nivel.color}>{f.nivel.texto}</Label>
                </TableCell>
                <TableCell>{f.alcance}</TableCell>
                <TableCell>
                  {f.origen.length ? (
                    f.origen.map((t) => (
                      <Typography key={t} variant="body2">
                        {t}
                      </Typography>
                    ))
                  ) : (
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      Ningún rol o cargo tuyo lo da
                    </Typography>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Scrollbar>
    </Card>
  );
}

TablaGrupo.propTypes = { titulo: PropTypes.string, filas: PropTypes.array };

export default function MisPermisos() {
  const { usuario } = useAuth();
  const [soloConAcceso, setSoloConAcceso] = useState(true);
  if (!usuario) return null;

  const permisos = usuario.permisos || {};
  const cargos = usuario.cargos || [];
  const nombreDep = Object.fromEntries(cargos.map((c) => [c.departamento, c.nombre]));
  const esMiembro = usuario.rol === 'miembro';

  const grupos = GRUPOS.map((g) => ({
    titulo: g.titulo,
    filas: g.modulos
      .map(([clave, nombre]) => {
        const permiso = permisos[clave];
        return {
          clave,
          nombre,
          permiso,
          nivel: nivel(permiso),
          alcance: alcance(permiso, nombreDep),
          origen: [...new Set((permiso?.origen || []).map(origenTexto))]
        };
      })
      .filter((f) => !soloConAcceso || f.permiso?.leer)
  })).filter((g) => g.filas.length);

  return (
    <Page title="Mis permisos | IEP">
      <Container maxWidth="xl">
        <Typography variant="h4">Mis permisos</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
          Qué puedes ver y editar en el sistema, dónde y por qué. Si necesitas otro acceso, habla con el administrador.
        </Typography>

        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={5}>
            <Card sx={{ p: 2.5, height: '100%' }}>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Tu cuenta
              </Typography>
              <Typography variant="h6">{usuario.nombre}</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
                {usuario.correo}
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                <Chip label={`Rol: ${ROL[usuario.rol] || enumTexto(usuario.rol)}`} color="primary" size="small" />
                <Chip
                  label={usuario.ve_toda_la_iglesia ? 'Ve toda la iglesia' : 'Ve solo sus departamentos'}
                  size="small"
                  variant="outlined"
                />
                {(usuario.oficios || []).map((o) => (
                  <Chip key={o} label={enumTexto(o)} size="small" variant="outlined" />
                ))}
              </Stack>
              <Typography variant="body2" sx={{ mt: 2 }}>
                {permisos.personas?.eliminar
                  ? 'Como administrador, eres el único que puede eliminar registros.'
                  : 'Eliminar registros: solo el administrador.'}
              </Typography>
            </Card>
          </Grid>
          <Grid item xs={12} md={7}>
            <Card sx={{ p: 2.5, height: '100%' }}>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {esMiembro ? 'Tus cargos (de ellos salen tus permisos)' : 'Tus cargos'}
              </Typography>
              {esMiembro && !usuario.miembro && (
                <Alert severity="warning" sx={{ mt: 1 }}>
                  Tu cuenta no está vinculada a tu ficha de miembro, así que no recibe los permisos de tus cargos. Pídele al
                  administrador que la vincule en Usuarios.
                </Alert>
              )}
              {cargos.length ? (
                <Box component="ul" sx={{ pl: 2.5, mt: 1, mb: 0 }}>
                  {cargos.map((c) => (
                    <Typography component="li" variant="body2" key={`${c.departamento}-${c.cargo}`} sx={{ mb: 0.5 }}>
                      <b>{c.cargo || 'Integrante'}</b> en {c.nombre}
                      {TIPO_DEP[c.tipo] && (
                        <Chip label={TIPO_DEP[c.tipo]} size="small" variant="outlined" sx={{ ml: 1, height: 20 }} />
                      )}
                    </Typography>
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                  {esMiembro
                    ? 'No tienes cargos en ningún departamento: tienes los permisos básicos de todo miembro.'
                    : `Tu rol de ${ROL[usuario.rol]?.toLowerCase() || usuario.rol} ya te da acceso a toda la iglesia.`}
                </Typography>
              )}
            </Card>
          </Grid>
        </Grid>

        <FormControlLabel
          sx={{ mb: 2 }}
          control={<Switch checked={soloConAcceso} onChange={(e) => setSoloConAcceso(e.target.checked)} />}
          label="Mostrar solo lo que puedo usar"
        />

        {grupos.map((g) => (
          <TablaGrupo key={g.titulo} titulo={g.titulo} filas={g.filas} />
        ))}
      </Container>
    </Page>
  );
}
