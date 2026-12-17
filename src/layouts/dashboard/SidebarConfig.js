import { Icon } from '@iconify/react';
import homeFill from '@iconify/icons-eva/home-fill';
import peopleFill from '@iconify/icons-eva/people-fill';
import bookFill from '@iconify/icons-eva/book-fill';
import calendarFill from '@iconify/icons-eva/calendar-fill';
import gridFill from '@iconify/icons-eva/grid-fill';
import heartFill from '@iconify/icons-eva/heart-fill';
import archiveFill from '@iconify/icons-eva/archive-fill';
import creditCardFill from '@iconify/icons-eva/credit-card-fill';
import barChartFill from '@iconify/icons-eva/bar-chart-fill';
import settingsFill from '@iconify/icons-eva/settings-fill';
import { RECURSOS } from '../../config/recursos';
import { CONSULTAS } from '../../config/consultas';
import { CATALOGOS } from '../../config/opciones';

const getIcon = (name) => <Icon icon={name} width={22} height={22} />;

// r = recurso CRUD (config/recursos.js) · c = consulta/reporte (config/consultas.js)
const r = (clave) => ({ title: RECURSOS[clave].titulo, path: `/dashboard/r/${clave}`, modulo: RECURSOS[clave].modulo });
const c = (clave) => ({ title: CONSULTAS[clave].titulo, path: `/dashboard/c/${clave}`, modulo: CONSULTAS[clave].modulo });

const MENU = [
  { title: 'Inicio', path: '/dashboard/inicio', icon: getIcon(homeFill) },
  {
    title: 'Personas',
    icon: getIcon(peopleFill),
    children: [
      r('personas'),
      r('miembros'),
      r('adherentes'),
      r('familias'),
      r('eventosMembresia'),
      c('padron'),
      c('dones')
    ]
  },
  {
    title: 'Registro eclesiástico',
    icon: getIcon(bookFill),
    children: [
      r('actasBautismo'),
      r('actasMatrimonio'),
      r('actasDedicacion'),
      r('actasDisciplina'),
      r('oficiales'),
      c('composicion')
    ]
  },
  {
    title: 'Cultos y actividades',
    icon: getIcon(calendarFill),
    children: [
      c('calendario'),
      { ...c('misAsignaciones'), requiereMiembro: true },
      r('servicios'),
      r('sesiones'),
      // Tomar y consultar la asistencia de los cultos (según los permisos de cada departamento)
      { title: 'Asistencia', path: '/dashboard/asistencia', modulo: 'sesiones' },
      r('eventos'),
      r('reuniones'),
      r('rolLimpieza')
    ]
  },
  // Departamentos: quien gestiona integrantes (cada uno ve solo los suyos)
  { title: 'Departamentos', path: '/dashboard/r/departamentos', modulo: 'integrantes', icon: getIcon(gridFill) },
  {
    title: 'Pastoral',
    icon: getIcon(heartFill),
    children: [c('pastoralResumen'), c('alertas'), r('visitas'), r('casos'), r('oracion')]
  },
  {
    title: 'Inventario',
    icon: getIcon(archiveFill),
    children: [r('inventario'), r('prestamos'), r('movimientosInventario'), c('inventarioAnual')]
  },
  {
    title: 'Finanzas',
    icon: getIcon(creditCardFill),
    children: [
      r('movimientosFinancieros'),
      r('fondos'),
      r('categoriasFinancieras'),
      r('cierres'),
      c('finanzasMensual'),
      c('finanzasAnual'),
      c('diezmos')
    ]
  },
  // Reportes que cruzan información (se irán agregando)
  {
    title: 'Reportes',
    icon: getIcon(barChartFill),
    children: [c('asistenciaPeriodo')]
  },
  {
    title: 'Administración',
    icon: getIcon(settingsFill),
    children: [r('usuarios'), r('bitacora'), ...CATALOGOS.map(({ ruta }) => r(`catalogo-${ruta}`))]
  }
];

/** Menú visible para el usuario según sus permisos de lectura (GET /login/perfil). */
export const menuPara = (puede, usuario) =>
  MENU.map((item) => {
    if (!item.children) return !item.modulo || puede(item.modulo, 'leer') ? item : null;
    // "Mis asignaciones" solo tiene sentido si el usuario está vinculado a un miembro
    const children = item.children.filter((h) => puede(h.modulo, h.accion || 'leer') && (!h.requiereMiembro || usuario?.miembro));
    return children.length ? { ...item, children } : null;
  }).filter(Boolean);
