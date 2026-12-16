import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Icon } from '@iconify/react';
import checkmarkCircle2Fill from '@iconify/icons-eva/checkmark-circle-2-fill';
import radioButtonOffFill from '@iconify/icons-eva/radio-button-off-fill';
import searchFill from '@iconify/icons-eva/search-fill';
import refreshFill from '@iconify/icons-eva/refresh-fill';
import {
  Alert,
  Box,
  Card,
  Chip,
  CircularProgress,
  Container,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Snackbar,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material';
import Page from '../components/Page';
import cliente, { listarTodo, mensajeError, normalizarListado } from '../api/cliente';
import { escribeEnDepartamento } from '../contexts/AuthContext';
import { departamentoAsistencia } from '../config/recursos';
import { etiqueta, fechaHora } from '../utils/formato';

/**
 * Tomar asistencia desde el celular: se elige el culto y se toca a cada miembro o adherente presente.
 * Cada toque se guarda al instante (POST o DELETE /asistencia); si falla, se deshace y se avisa.
 * En el culto con Santa Cena, la segunda pestaña marca la participación (solo miembros).
 * Solo aparecen los cultos cuya asistencia puede registrar el usuario (permiso "sesiones" en el
 * departamento a cargo de la asistencia del servicio); el backend lo vuelve a validar.
 */

const ZONA = 'America/Lima';
const hoyLima = () => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date());
const sinTildes = (t) =>
  String(t ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
const nombreLista = (p) => [p.surname, p.name].filter(Boolean).join(', ');
const puedeMarcar = (culto) => escribeEnDepartamento('sesiones', departamentoAsistencia(culto));

/** Cultos de un día cuya asistencia puede tomar el usuario. */
async function cultosDelDia(dia) {
  const { data } = await cliente.get('/sesion-servicio', {
    params: { desde: `${dia}T00:00:00-05:00`, hasta: `${dia}T23:59:59-05:00`, limite: 100 }
  });
  return normalizarListado(data)
    .filas.filter(puedeMarcar)
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}

export default function TomarAsistencia() {
  const [params, setParams] = useSearchParams();
  const [dia, setDia] = useState(hoyLima());
  const [cultos, setCultos] = useState([]);
  const [culto, setCulto] = useState(null);
  const [personas, setPersonas] = useState([]); // miembros y adherentes
  const [miembroDe, setMiembroDe] = useState(new Map()); // persona → miembro (para la Santa Cena)
  const [asistencia, setAsistencia] = useState(new Map()); // persona → id del registro
  const [cena, setCena] = useState(new Map()); // miembro → id del registro
  const [pendientes, setPendientes] = useState(new Set());
  const [pestana, setPestana] = useState('asistencia');
  const [filtro, setFiltro] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  // Personas (una sola vez): miembros y adherentes, y el miembro de cada una
  useEffect(() => {
    Promise.all([listarTodo('/persona', { condicion: 'miembro' }), listarTodo('/persona', { condicion: 'adherente' }), listarTodo('/miembro')])
      .then(([miembros, adherentes, registros]) => {
        setPersonas(
          [...miembros, ...adherentes].sort((a, b) => nombreLista(a).localeCompare(nombreLista(b), 'es'))
        );
        setMiembroDe(new Map(registros.map((m) => [String(m.person?._id ?? m.person), m._id])));
      })
      .catch((e) => setError(mensajeError(e)));
  }, []);

  // Cultos del día (o el de ?sesion= al venir desde Cultos)
  useEffect(() => {
    let activo = true;
    setCargando(true);
    setError('');
    const idSesion = params.get('sesion');
    const carga = idSesion
      ? cliente.get(`/sesion-servicio/${idSesion}`).then(({ data }) => (puedeMarcar(data) ? [data] : []))
      : cultosDelDia(dia);
    carga
      .then((lista) => {
        if (!activo) return;
        setCultos(lista);
        setCulto(lista.length === 1 ? lista[0] : null);
        if (idSesion && lista[0]) setDia(new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date(lista[0].date)));
      })
      .catch((e) => activo && setError(mensajeError(e)))
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, [dia, params]);

  // Lo ya marcado en el culto elegido
  const cargarMarcas = useCallback(async () => {
    if (!culto) return;
    setCargando(true);
    try {
      const [asis, santa] = await Promise.all([
        listarTodo('/asistencia', { sesion: culto._id }),
        culto.service?.santa_cena ? listarTodo('/asistencia-santa-cena', { sesion: culto._id }) : Promise.resolve([])
      ]);
      setAsistencia(new Map(asis.map((a) => [String(a.person?._id ?? a.person), a._id])));
      setCena(new Map(santa.map((s) => [String(s.miembro?._id ?? s.miembro), s._id])));
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setCargando(false);
    }
  }, [culto]);

  useEffect(() => {
    setPestana('asistencia');
    setFiltro('todos');
    cargarMarcas();
  }, [cargarMarcas]);

  const esCena = pestana === 'cena';
  // En la Santa Cena: solo miembros, primero los que asistieron
  const lista = useMemo(() => {
    const base = esCena ? personas.filter((p) => miembroDe.has(String(p._id))) : personas;
    if (!esCena) return base;
    return [...base].sort((a, b) => Number(asistencia.has(String(b._id))) - Number(asistencia.has(String(a._id))));
  }, [esCena, personas, miembroDe, asistencia]);

  const marcado = (p) => (esCena ? cena.has(String(miembroDe.get(String(p._id)))) : asistencia.has(String(p._id)));
  const presentes = lista.filter(marcado).length;
  const q = sinTildes(busqueda.trim());
  const visibles = lista.filter(
    (p) =>
      (!q || sinTildes(`${p.name} ${p.surname} ${p.doi ?? ''}`).includes(q)) &&
      (filtro === 'todos' || (filtro === 'presentes' ? marcado(p) : !marcado(p)))
  );

  const alternar = async (p) => {
    const persona = String(p._id);
    const miembro = miembroDe.get(persona);
    const clave = esCena ? String(miembro) : persona;
    if (pendientes.has(clave)) return;
    const mapa = esCena ? cena : asistencia;
    const setMapa = esCena ? setCena : setAsistencia;
    const existente = mapa.get(clave);
    const url = esCena ? '/asistencia-santa-cena' : '/asistencia';

    setPendientes((s) => new Set(s).add(clave));
    // Se marca de inmediato (optimista) y se deshace si la API falla
    setMapa((m) => {
      const n = new Map(m);
      if (existente) n.delete(clave);
      else n.set(clave, 'pendiente');
      return n;
    });
    try {
      if (existente && existente !== 'pendiente') {
        await cliente.delete(`${url}/${existente}`);
      } else {
        const { data } = await cliente.post(url, esCena ? { sesion: culto._id, miembro } : { sesion: culto._id, person: persona });
        setMapa((m) => new Map(m).set(clave, data._id));
      }
    } catch (e) {
      // Ya marcado desde otro celular: se recarga lo marcado en vez de deshacer
      if (e?.response?.status === 409) cargarMarcas();
      else {
        setMapa((m) => {
          const n = new Map(m);
          if (existente) n.set(clave, existente);
          else n.delete(clave);
          return n;
        });
        setAviso(`No se guardó (${nombreLista(p)}): ${mensajeError(e)}`);
      }
    } finally {
      setPendientes((s) => {
        const n = new Set(s);
        n.delete(clave);
        return n;
      });
    }
  };

  return (
    <Page title="Tomar asistencia | IEP">
      <Container maxWidth="sm" sx={{ px: { xs: 1, sm: 2 } }}>
        <Typography variant="h4">Tomar asistencia</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
          Toca a cada miembro o adherente presente. Se guarda al instante; tócalo otra vez para quitarlo.
        </Typography>

        {/* Día y culto */}
        <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
          <TextField
            type="date"
            label="Día"
            size="small"
            value={dia}
            onChange={(e) => {
              setParams({});
              setDia(e.target.value || hoyLima());
            }}
            InputLabelProps={{ shrink: true }}
            sx={{ width: 170, flexShrink: 0 }}
          />
          <TextField
            select
            fullWidth
            size="small"
            label="Culto"
            value={culto?._id ?? ''}
            onChange={(e) => setCulto(cultos.find((c) => c._id === e.target.value) || null)}
            disabled={!cultos.length}
          >
            {cultos.map((c) => (
              <MenuItem key={c._id} value={c._id}>
                {etiqueta(c.service)} · {fechaHora(c.date)}
              </MenuItem>
            ))}
          </TextField>
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {!cargando && !cultos.length && !error && (
          <Alert severity="info">
            No hay cultos ese día cuya asistencia te toque registrar. Si debería haberlo, revisa que el culto esté generado (Cultos →
            Generar cultos) y tus cargos en Mis permisos.
          </Alert>
        )}

        {culto && (
          <>
            {culto.service?.santa_cena && (
              <Tabs value={pestana} onChange={(_, v) => setPestana(v)} variant="fullWidth" sx={{ mb: 1 }}>
                <Tab value="asistencia" label={`Asistencia (${asistencia.size})`} />
                <Tab value="cena" label={`Santa Cena (${cena.size})`} />
              </Tabs>
            )}

            <TextField
              fullWidth
              size="small"
              placeholder="Buscar por nombre o DNI…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Icon icon={searchFill} width={20} />
                  </InputAdornment>
                )
              }}
              sx={{ mb: 1 }}
            />

            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1, flexWrap: 'wrap', rowGap: 1 }}>
              <Typography variant="subtitle1" sx={{ flexGrow: 1 }}>
                {esCena ? 'Participaron' : 'Presentes'} {presentes} / {lista.length}
              </Typography>
              {['todos', 'presentes', 'faltan'].map((f) => (
                <Chip
                  key={f}
                  label={{ todos: 'Todos', presentes: esCena ? 'Participaron' : 'Presentes', faltan: 'Faltan' }[f]}
                  color={filtro === f ? 'primary' : 'default'}
                  variant={filtro === f ? 'filled' : 'outlined'}
                  onClick={() => setFiltro(f)}
                  size="small"
                />
              ))}
              <IconButton size="small" onClick={cargarMarcas} aria-label="Actualizar" title="Actualizar (si otra persona también marca)">
                <Icon icon={refreshFill} width={20} />
              </IconButton>
            </Stack>

            <Card sx={{ maxHeight: { xs: 'calc(100vh - 330px)', sm: 'calc(100vh - 360px)' }, minHeight: 240, overflow: 'auto' }}>
              {cargando ? (
                <Box sx={{ textAlign: 'center', py: 6 }}>
                  <CircularProgress />
                </Box>
              ) : (
                <List disablePadding>
                  {visibles.map((p) => {
                    const ok = marcado(p);
                    const clave = esCena ? String(miembroDe.get(String(p._id))) : String(p._id);
                    return (
                      <ListItemButton
                        key={p._id}
                        onClick={() => alternar(p)}
                        divider
                        sx={{ py: 1.25, ...(ok && { bgcolor: (t) => t.palette.success.lighter }) }}
                      >
                        <ListItemIcon sx={{ minWidth: 40 }}>
                          {pendientes.has(clave) ? (
                            <CircularProgress size={22} />
                          ) : (
                            <Box
                              component={Icon}
                              icon={ok ? checkmarkCircle2Fill : radioButtonOffFill}
                              sx={{ width: 26, height: 26, color: ok ? 'success.main' : 'text.disabled' }}
                            />
                          )}
                        </ListItemIcon>
                        <ListItemText
                          primary={nombreLista(p)}
                          secondary={
                            esCena && !asistencia.has(String(p._id))
                              ? 'No marcado en la asistencia'
                              : p.condicion === 'adherente'
                                ? 'Adherente'
                                : null
                          }
                          primaryTypographyProps={{ fontWeight: ok ? 700 : 400 }}
                        />
                      </ListItemButton>
                    );
                  })}
                  {!visibles.length && (
                    <Typography variant="body2" sx={{ p: 3, textAlign: 'center', color: 'text.secondary' }}>
                      {busqueda ? 'Nadie coincide con la búsqueda' : 'No hay personas en esta lista'}
                    </Typography>
                  )}
                </List>
              )}
            </Card>
          </>
        )}

        <Snackbar open={Boolean(aviso)} autoHideDuration={6000} onClose={() => setAviso('')}>
          <Alert severity="error" onClose={() => setAviso('')} sx={{ width: '100%' }}>
            {aviso}
          </Alert>
        </Snackbar>
      </Container>
    </Page>
  );
}
