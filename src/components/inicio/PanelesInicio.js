import PropTypes from 'prop-types';
import { useEffect, useState } from 'react';
import { Icon } from '@iconify/react';
import giftFill from '@iconify/icons-eva/gift-fill';
import bellFill from '@iconify/icons-eva/bell-fill';
import calendarFill from '@iconify/icons-eva/calendar-fill';
import messageCircleFill from '@iconify/icons-eva/message-circle-fill';
import { alpha } from '@mui/material/styles';
import { Alert, Box, Button, Card, Chip, Divider, Skeleton, Stack, Tooltip, Typography } from '@mui/material';
import cliente from '../../api/cliente';
import { NOMBRE_IGLESIA } from '../../utils/imprimir';
import { cuandoCorto, fechaCorta, diaRelativo, enlaceWhatsApp, esLimpieza, horaDe, mensajeRecordatorio, VERBO_FUNCION } from '../../utils/recordatorios';

const ZONA = 'America/Lima';

/** Pide `url` al montar; devuelve { datos, cargando, error }. */
function useDatos(url, params) {
  const [estado, setEstado] = useState({ datos: null, cargando: true, error: '' });
  const clave = JSON.stringify(params || {});
  useEffect(() => {
    let activo = true;
    cliente
      .get(url, { params })
      .then(({ data }) => activo && setEstado({ datos: data, cargando: false, error: '' }))
      .catch(() => activo && setEstado({ datos: null, cargando: false, error: 'No se pudo cargar' }));
    return () => {
      activo = false;
    };
  }, [url, clave]);
  return estado;
}

function Panel({ titulo, icono, color = 'primary', children, accion }) {
  return (
    <Card sx={{ p: 2.5, height: '100%' }}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: `${color}.main`,
            bgcolor: (t) => alpha(t.palette[color].main, 0.12)
          }}
        >
          <Icon icon={icono} width={22} height={22} />
        </Box>
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          {titulo}
        </Typography>
        {accion}
      </Stack>
      {children}
    </Card>
  );
}

Panel.propTypes = {
  titulo: PropTypes.string,
  icono: PropTypes.object,
  color: PropTypes.string,
  children: PropTypes.node,
  accion: PropTypes.node
};

const Cargando = () => (
  <Stack spacing={1}>
    <Skeleton height={28} />
    <Skeleton height={28} />
    <Skeleton height={28} />
  </Stack>
);

const Vacio = ({ texto }) => (
  <Typography variant="body2" sx={{ color: 'text.secondary', py: 1 }}>
    {texto}
  </Typography>
);
Vacio.propTypes = { texto: PropTypes.string };

// ------------------------------------------------------------------ mis asignaciones

/** Cuándo me toca dirigir, predicar o leer (usuarios vinculados a un miembro). */
export function MisAsignaciones() {
  const { datos, cargando, error } = useDatos('/calendario/mis-asignaciones');
  const proximas = (datos || []).slice(0, 5);
  const enLaSemana = proximas.filter((a) => new Date(a.fecha) - Date.now() < 7 * 864e5);

  return (
    <Panel titulo="Mis próximas asignaciones" icono={bellFill} color="warning">
      {cargando && <Cargando />}
      {error && <Vacio texto={error} />}
      {!cargando && !error && !proximas.length && <Vacio texto="No tienes asignaciones programadas." />}
      {enLaSemana.map((a) => (
        <Alert key={`${a.sesion || a.turno}-${a.funcion}`} severity="warning" icon={<Icon icon={bellFill} />} sx={{ mb: 1 }}>
          <strong>{diaRelativo(a.fecha)}</strong> te toca <strong>{VERBO_FUNCION[a.funcion]}</strong>
          {esLimpieza(a) ? (a.con ? ` junto con ${a.con}` : '') : ` en el ${a.servicio} (${horaDe(a.fecha)})`}
          {a.tema ? ` · Tema: «${a.tema}»` : ''}
          {a.pasaje ? ` · Pasaje: ${a.pasaje}` : ''}
        </Alert>
      ))}
      {proximas.length > enLaSemana.length && (
        <Stack divider={<Divider flexItem />} spacing={1} sx={{ mt: 1 }}>
          {proximas
            .filter((a) => !enLaSemana.includes(a))
            .map((a) => (
              <Stack key={`${a.sesion || a.turno}-${a.funcion}`} direction="row" spacing={1} justifyContent="space-between">
                <Typography variant="body2">
                  {esLimpieza(a) ? `Limpieza${a.con ? ` · con ${a.con}` : ''}` : `${a.funcion_etiqueta} · ${a.servicio}`}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
                  {cuandoCorto(a)}
                </Typography>
              </Stack>
            ))}
        </Stack>
      )}
    </Panel>
  );
}

// ------------------------------------------------------------------ recordatorios (organizadores)

/** Quién dirige, predica, lee y limpia esta semana, con un botón para avisarle por WhatsApp. */
export function RecordatoriosSemana() {
  const { datos, cargando, error } = useDatos('/calendario/recordatorios', { dias: 7 });
  const asignaciones = datos?.asignaciones || [];
  const sinAsignar = datos?.sin_asignar || [];

  return (
    <Panel titulo="Recordatorios de la semana" icono={calendarFill} color="info">
      {cargando && <Cargando />}
      {error && <Vacio texto={error} />}
      {!cargando && !error && !asignaciones.length && !sinAsignar.length && (
        <Vacio texto="No hay cultos ni turnos de limpieza en los próximos 7 días." />
      )}
      {sinAsignar.map((c) => (
        <Alert key={c.sesion} severity="error" sx={{ mb: 1 }}>
          {c.servicio} · {fechaCorta(c.fecha)}: falta asignar <strong>{c.funciones.join(', ').toLowerCase()}</strong>
        </Alert>
      ))}
      <Stack divider={<Divider flexItem />} spacing={1}>
        {asignaciones.map((a) => {
          const enlace = !a.invitado && enlaceWhatsApp(a.telefono, mensajeRecordatorio(a, NOMBRE_IGLESIA));
          return (
            <Stack key={`${a.sesion || a.turno}-${a.funcion}-${a.nombre}`} direction="row" spacing={1.5} alignItems="center">
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography variant="body2" noWrap>
                  <strong>{a.nombre}</strong>
                  {a.invitado && a.iglesia ? ` (${a.iglesia})` : ''}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {esLimpieza(a) ? `Limpieza${a.con ? ` · con ${a.con}` : ''}` : `${a.funcion_etiqueta} · ${a.servicio}`} · {cuandoCorto(a)}
                </Typography>
              </Box>
              {enlace ? (
                <Button
                  size="small"
                  variant="outlined"
                  color="success"
                  startIcon={<Icon icon={messageCircleFill} />}
                  href={enlace}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp
                </Button>
              ) : (
                <Tooltip title={a.invitado ? 'Invitado: avísale por tu cuenta' : 'Sin teléfono registrado en su ficha'}>
                  <Chip size="small" label={a.invitado ? 'Invitado' : 'Sin teléfono'} />
                </Tooltip>
              )}
            </Stack>
          );
        })}
      </Stack>
    </Panel>
  );
}

// ------------------------------------------------------------------ cumpleaños

const nombreMes = (mes) =>
  new Intl.DateTimeFormat('es-PE', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, mes - 1, 1)));

export function CumpleanosDelMes() {
  const { datos, cargando, error } = useDatos('/persona/cumpleanos');
  const hoy = Number(new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, day: 'numeric' }).format(new Date()));
  const lista = datos?.cumpleanos || [];
  const titulo = datos ? `Cumpleaños de ${nombreMes(datos.mes)}` : 'Cumpleaños del mes';

  return (
    <Panel titulo={titulo} icono={giftFill} color="secondary">
      {cargando && <Cargando />}
      {error && <Vacio texto={error} />}
      {!cargando && !error && !lista.length && (
        <Vacio texto="Nadie cumple años este mes (o falta registrar las fechas de nacimiento)." />
      )}
      <Stack divider={<Divider flexItem />} spacing={1} sx={{ maxHeight: 320, overflowY: 'auto' }}>
        {lista.map((c) => {
          const esHoy = c.dia === hoy;
          return (
            <Stack key={c._id} direction="row" spacing={1.5} alignItems="center">
              <Box
                sx={{
                  width: 36,
                  textAlign: 'center',
                  fontWeight: 700,
                  color: esHoy ? 'secondary.main' : 'text.secondary'
                }}
              >
                {c.dia}
              </Box>
              <Typography variant="body2" sx={{ flexGrow: 1, fontWeight: esHoy ? 700 : 400 }}>
                {c.nombre}
              </Typography>
              {esHoy && <Chip size="small" color="secondary" label="¡Hoy!" />}
              <Typography variant="caption" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
                {c.cumple} años
              </Typography>
            </Stack>
          );
        })}
      </Stack>
    </Panel>
  );
}
