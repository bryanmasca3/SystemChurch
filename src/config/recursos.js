/**
 * Recursos de la API del backend (/api/v1) y cómo se muestran en el frontend.
 * Cada entrada alimenta a RecursoPage: columnas de la tabla, campos del formulario
 * (según los esquemas Joi del backend), filtros, acciones y listas anidadas.
 * `modulo` es la clave de permisos del backend (src/config/permisos.js).
 */
import * as O from './opciones';
import { etiqueta, fecha, fechaHora, enumTexto, moneda } from '../utils/formato';
import { alcanceDeEscritura, escribeEnDepartamento, puedeEnSesion } from '../contexts/AuthContext';
import { imprimirProgramaCulto } from '../utils/programaCulto';

// ---------------------------------------------------------------- ayudantes de campos

const texto = (nombre, etiq, extra) => ({ nombre, etiqueta: etiq, tipo: 'texto', ...extra });
const largo = (nombre, etiq, extra) => ({ nombre, etiqueta: etiq, tipo: 'textoLargo', ...extra });
const numero = (nombre, etiq, extra) => ({ nombre, etiqueta: etiq, tipo: 'numero', ...extra });
const dia = (nombre, etiq, extra) => ({ nombre, etiqueta: etiq, tipo: 'fecha', ...extra });
const momento = (nombre, etiq, extra) => ({ nombre, etiqueta: etiq, tipo: 'fechaHora', ...extra });
const sino = (nombre, etiq, extra) => ({ nombre, etiqueta: etiq, tipo: 'booleano', ...extra });
const lista = (nombre, etiq, extra) => ({ nombre, etiqueta: etiq, tipo: 'lista', ...extra });
const lineas = (nombre, etiq, extra) => ({ nombre, etiqueta: etiq, tipo: 'lineas', ...extra });
const opcion = (nombre, etiq, opciones, extra) => ({ nombre, etiqueta: etiq, tipo: 'opciones', opciones, ...extra });
const ref = (nombre, etiq, url, extra) => ({ nombre, etiqueta: etiq, tipo: 'ref', url, ...extra });

const persona = (nombre, etiq = 'Persona', extra) => ref(nombre, etiq, '/persona', { buscar: true, ...extra });
const miembro = (nombre, etiq = 'Miembro', extra) => ref(nombre, etiq, '/miembro', extra);
const departamento = (nombre, etiq = 'Departamento', extra) => ref(nombre, etiq, '/departamento', extra);
const catalogo = (nombre, etiq, ruta, extra) => ref(nombre, etiq, `/catalogo/${ruta}`, extra);

const rango = [dia('desde', 'Desde'), dia('hasta', 'Hasta')];

const formatoSesion = (s) => (s ? `${etiqueta(s.service)} · ${fechaHora(s.date)}` : '');
const sesion = (nombre, etiq = 'Culto', extra) =>
  ref(nombre, etiq, '/sesion-servicio', { formatear: formatoSesion, ...extra });

// Columnas frecuentes
const col = (campo, etiq, tipo, extra) => ({ campo, etiqueta: etiq, tipo, ...extra });
const colPersona = (campo, etiq = 'Persona') => col(campo, etiq);

// Anular (actas y movimientos financieros): no se borran, se anulan con motivo
const anular = (url, campoAnulado = 'anulada') => ({
  etiqueta: 'Anular',
  peligro: true,
  ruta: (f) => `${url}/${f._id}/anular`,
  visible: (f) => !f[campoAnulado],
  descripcion: 'El registro no se borra: queda anulado con el motivo y deja de contar.',
  campos: [largo('motivo', 'Motivo', { requerido: true, ayuda: 'Mínimo 5 caracteres' })]
});

// ---------------------------------------------------------------- programa de un culto

// Director, predicador y lectura bíblica en el formulario del culto: un miembro o un invitado (con su iglesia)
const camposPrograma = (prefijo = 'programa.') => [
  { nombre: `_s_dir${prefijo.replace(/\W/g, '')}`, seccion: 'Director' },
  miembro(`${prefijo}director.miembro`, 'Miembro'),
  texto(`${prefijo}director.invitado`, 'o invitado'),
  texto(`${prefijo}director.iglesia`, 'Iglesia del invitado'),
  { nombre: `_s_pred${prefijo.replace(/\W/g, '')}`, seccion: 'Predicador' },
  miembro(`${prefijo}predicador.miembro`, 'Miembro'),
  texto(`${prefijo}predicador.invitado`, 'o invitado'),
  texto(`${prefijo}predicador.iglesia`, 'Iglesia del invitado'),
  texto(`${prefijo}predicador.tema`, 'Tema'),
  texto(`${prefijo}predicador.texto_biblico`, 'Texto bíblico'),
  { nombre: `_s_lec${prefijo.replace(/\W/g, '')}`, seccion: 'Lectura bíblica' },
  miembro(`${prefijo}lectura_biblica.miembro`, 'Miembro'),
  texto(`${prefijo}lectura_biblica.invitado`, 'o invitado'),
  texto(`${prefijo}lectura_biblica.iglesia`, 'Iglesia del invitado'),
  texto(`${prefijo}lectura_biblica.pasaje`, 'Pasaje')
];

const EXTRAS_FUNCION = { director: [], predicador: ['tema', 'texto_biblico'], lectura_biblica: ['pasaje'] };

/**
 * Arma el programa completo desde los valores del formulario del culto (no solo lo que cambió, porque
 * cada función se guarda entera). Al crear, solo las funciones con alguien; al editar, todas
 * (una función vacía = quitarla).
 */
const conPrograma = (body, valores, modo) => {
  const { programa, ...resto } = body;
  const v = (campo) => String(valores[`programa.${campo}`] ?? '').trim();
  const funciones = Object.fromEntries(
    Object.entries(EXTRAS_FUNCION).map(([f, extras]) => {
      const miembroId = v(`${f}.miembro`);
      const invitado = v(`${f}.invitado`);
      if (!miembroId && !invitado) return [f, null];
      const asignacion = {
        ...(miembroId && { miembro: miembroId }),
        ...(invitado && { invitado, iglesia: v(`${f}.iglesia`) })
      };
      extras.forEach((x) => {
        if (v(`${f}.${x}`)) asignacion[x] = v(`${f}.${x}`);
      });
      return [f, asignacion];
    })
  );
  const final = modo === 'crear' ? Object.fromEntries(Object.entries(funciones).filter(([, a]) => a)) : funciones;
  return Object.keys(final).length ? { ...resto, programa: final } : resto;
};

// ---------------------------------------------------------------- finanzas

// Fondos donde el usuario puede registrar: el backend ya lista solo los que alcanza (los de los
// departamentos donde es tesorero; el del consistorio, además, los de la iglesia)
const fondosParaRegistrar = { activo: true };
// ¿El movimiento es de un fondo donde el usuario puede escribir? (en transferencias, ambos fondos)
const esFondoPropio = (mov) => {
  const alcance = alcanceDeEscritura('movimientosFinancieros');
  if (!alcance) return true;
  const alcanza = (f) => {
    if (!f) return true;
    const dep = f.departamento?._id || f.departamento;
    return dep ? alcance.departamentos.includes(String(dep)) : alcance.iglesia;
  };
  return alcanza(mov.fondo) && alcanza(mov.fondo_destino);
};

// ---------------------------------------------------------------- cultos

const idDe = (v) => (v && typeof v === 'object' ? v._id : v);
/** Departamento que registra la asistencia de un culto: el asignado en el servicio o el del servicio. */
export const departamentoAsistencia = (culto) => idDe(culto.service?.asistencia_departamento) || idDe(culto.service?.departament);

// ---------------------------------------------------------------- personas

// Condición de la persona (persona / adherente / miembro). Miembro es automático al registrar
// al miembro o su acta de bautismo; adherente se asigna a mano con POST /persona/:id/adherente.
const camposAdhesion = [
  dia('fecha', 'Fecha de adhesión', { requerido: true, ayuda: 'No puede ser futura' }),
  miembro('invitado_por', 'Invitado por (miembro)'),
  largo('observacion', 'Observación')
];

const hacerAdherente = {
  etiqueta: 'Pasar a adherente',
  ruta: (f) => `/persona/${f._id}/adherente`,
  visible: (f) => f.condicion === 'persona' || !f.condicion,
  descripcion: 'La persona empieza a congregarse. Cuando se registre como miembro pasará a "miembro" automáticamente.',
  campos: camposAdhesion
};

const quitarAdherente = {
  etiqueta: 'Quitar condición de adherente',
  peligro: true,
  metodo: 'delete',
  ruta: (f) => `/persona/${f._id}/adherente`,
  visible: (f) => f.condicion === 'adherente',
  confirmar: 'La persona vuelve a la condición "persona". Se conservan los datos de su adhesión.'
};


const ubigeo = (prefijo, titulo) => {
  const n = (c) => `${c}${prefijo}`;
  const padre = (campo) => (v, obj) => {
    const p = obj(v[campo]);
    return p ? { padre: p.id_ubigeo } : {};
  };
  return [
    { nombre: `_seccion_${prefijo || 'dir'}`, seccion: titulo },
    ref(n('departament'), 'Departamento', '/ubigeo/departamento'),
    ref(n('province'), 'Provincia', '/ubigeo/provincia', { params: padre(n('departament')), visible: (v) => Boolean(v[n('departament')]) }),
    ref(n('district'), 'Distrito', '/ubigeo/distrito', { params: padre(n('province')), visible: (v) => Boolean(v[n('province')]) })
  ];
};

const esMiembro = (_, registro) => registro?.condicion === 'miembro';

/** Campos de /persona (createPersonaSchema). `p` = prefijo para anidarlos ("person."). */
const camposPersona = (p = '') => {
  const campos = [
    texto(`${p}name`, 'Nombres', { requerido: true }),
    texto(`${p}surname`, 'Apellidos', { requerido: true }),
    texto(`${p}doi`, 'Documento (DNI / CE)', { ayuda: '8 a 12 letras o dígitos' }),
    texto(`${p}phone`, 'Teléfono'),
    { ...texto(`${p}mail`, 'Correo'), tipo: 'correo' },
    dia(`${p}dob`, 'Fecha de nacimiento'),
    catalogo(`${p}gender`, 'Género', 'genero'),
    catalogo(`${p}civilstatus`, 'Estado civil', 'estado-civil')
  ];
  if (p) return campos; // en formularios anidados, solo lo esencial
  return [
    ...campos,
    texto('address', 'Dirección'),
    texto('reference', 'Referencia'),
    ...ubigeo('', 'Dirección (ubigeo)'),
    // departamentdob, provincedob, districtdob
    ...ubigeo('dob', 'Lugar de nacimiento'),
    { nombre: '_seccion_profesion', seccion: 'Profesión y capacidades' },
    opcion('grado_instruccion', 'Grado de instrucción', O.GRADOS_INSTRUCCION),
    texto('profesion', 'Profesión'),
    texto('ocupacion', 'Ocupación'),
    lista('idiomas', 'Idiomas'),
    lista('capacidades', 'Capacidades'),
    // Los dones espirituales son solo de miembros: no aparecen al crear ni en personas/adherentes
    { nombre: '_seccion_dones', seccion: 'Dones espirituales', visible: esMiembro },
    catalogo('dones', 'Dones', 'don', { multiple: true, ancho: 12, visible: esMiembro })
  ];
};

// Persona existente o nueva (los esquemas "personaONueva" del backend)
const personaONueva = (destino, etiq = 'Persona') => [
  sino(`_nueva_${destino}`, `${etiq}: registrar persona nueva`, { ancho: 12, soloCrear: true }),
  persona(`_existente_${destino}`, etiq, { requerido: true, soloCrear: true, visible: (v) => !v[`_nueva_${destino}`] }),
  ...camposPersona(`_datos_${destino}.`).map((c) => ({
    ...c,
    soloCrear: true,
    visible: (v) => Boolean(v[`_nueva_${destino}`])
  }))
];
const resolverPersona = (body, valores, destino) => {
  const nuevo = { ...body };
  nuevo[destino] = valores[`_nueva_${destino}`] ? nuevo[`_datos_${destino}`] : nuevo[`_existente_${destino}`];
  delete nuevo[`_nueva_${destino}`];
  delete nuevo[`_existente_${destino}`];
  delete nuevo[`_datos_${destino}`];
  if (nuevo[destino] === undefined) delete nuevo[destino];
  return nuevo;
};

// ---------------------------------------------------------------- recursos

export const RECURSOS = {
  // ======================== Usuarios y auditoría
  usuarios: {
    titulo: 'Usuarios',
    singular: 'usuario',
    url: '/usuario',
    modulo: 'usuarios',
    paginado: true,
    descripcion:
      'Cuentas de acceso. Administrador y pastor ven toda la iglesia; con rol "miembro", los permisos salen de sus cargos en los departamentos (debe tener su miembro vinculado).',
    columnas: [
      col('nombre', 'Nombre'),
      col('correo', 'Correo'),
      col('rol', 'Rol', 'enum'),
      col('miembro', 'Miembro'),
      col('activo', 'Activo', 'booleano'),
      col('login_inicial', 'Debe cambiar contraseña', 'booleano')
    ],
    campos: [
      texto('nombre', 'Nombre', { requerido: true }),
      { ...texto('correo', 'Correo', { requerido: true }), tipo: 'correo' },
      { ...texto('contrasena', 'Contraseña'), tipo: 'contrasena', ayuda: 'Mínimo 6. Vacía = contraseña por defecto / sin cambios' },
      opcion('rol', 'Rol', O.ROLES, { requerido: true }),
      miembro('miembro', 'Miembro vinculado', { nulo: true, ayuda: 'Obligatorio para el rol miembro: sus cargos definen sus permisos' }),
      sino('activo', 'Activo', { porDefecto: true }),
      sino('login_inicial', 'Debe cambiar la contraseña al ingresar', { porDefecto: true })
    ],
    filtros: [opcion('rol', 'Rol', O.ROLES), opcion('activo', 'Activo', O.SI_NO)]
  },

  bitacora: {
    titulo: 'Bitácora',
    url: '/bitacora',
    modulo: 'bitacora',
    paginado: true,
    crear: false,
    editar: false,
    eliminar: false,
    descripcion: 'Registro de auditoría: quién hizo qué, cuándo y desde dónde.',
    columnas: [
      col('fecha', 'Fecha', 'fechaHora'),
      col('usuario', 'Usuario'),
      col('accion', 'Acción', 'enum'),
      col('recurso', 'Recurso'),
      col('resumen', 'Resumen'),
      col('ip', 'IP')
    ],
    filtros: [opcion('accion', 'Acción', O.ACCIONES_BITACORA), texto('recurso', 'Recurso (p. ej. Miembro)'), ...rango]
  },

  // ======================== Personas y membresía
  personas: {
    titulo: 'Personas',
    singular: 'persona',
    url: '/persona',
    modulo: 'personas',
    exportar: true,
    paginado: true,
    descripcion:
      'Ficha de toda persona. La condición indica su vínculo: persona (solo la ficha), adherente (se congrega) o miembro (automático al registrarlo como miembro).',
    columnas: [
      col('name', 'Nombres'),
      col('surname', 'Apellidos'),
      col('condicion', 'Condición', 'estado'),
      col('doi', 'Documento'),
      col('phone', 'Teléfono'),
      col('dob', 'Nacimiento', 'fecha'),
      col('gender', 'Género')
    ],
    campos: camposPersona(),
    acciones: [hacerAdherente, quitarAdherente],
    filtros: [
      opcion('condicion', 'Condición', O.CONDICIONES_PERSONA),
      texto('buscar', 'Buscar (nombre, apellido, documento)'),
      catalogo('don', 'Don', 'don'),
      texto('capacidad', 'Capacidad'),
      texto('profesion', 'Profesión'),
      opcion('grado_instruccion', 'Grado de instrucción', O.GRADOS_INSTRUCCION)
    ]
  },

  miembros: {
    titulo: 'Miembros',
    singular: 'miembro',
    url: '/miembro',
    modulo: 'miembros',
    exportar: true,
    paginado: true,
    descripcion:
      'El estado cambia con el historial de membresía y el bautismo se registra con un acta. Los datos personales se editan en Personas.',
    columnas: [
      colPersona('person', 'Nombre'),
      col('person.doi', 'Documento'),
      col('person.phone', 'Teléfono'),
      col('state', 'Estado', 'estado'),
      col('datebaptism', 'Bautismo', 'fecha'),
      col('dateconvert', 'Conversión', 'fecha')
    ],
    campos: [
      // Personas o adherentes que aún no son miembros (p. ej. un traslado). La persona se crea
      // antes en Personas; los bautizados se registran con su acta de bautismo.
      persona('person', 'Persona o adherente', {
        requerido: true,
        soloCrear: true,
        params: { condicion: ['persona', 'adherente'] },
        formatear: (p) => (p ? `${etiqueta(p)}${p.condicion === 'adherente' ? ' · adherente' : ''}` : ''),
        ayuda: 'Si no aparece, regístrala primero en Personas'
      }),
      { nombre: '_seccion_ingreso', seccion: 'Ingreso', soloCrear: true },
      opcion(
        '_modo_ingreso',
        '¿Cómo ingresa?',
        [
          { valor: 'estado', etiqueta: 'Registro con estado inicial' },
          { valor: 'traslado_recibido', etiqueta: 'Traslado recibido' },
          { valor: 'reafirmacion_fe', etiqueta: 'Reafirmación de fe' }
        ],
        { requerido: true, soloCrear: true, porDefecto: 'estado', ayuda: "Si ingresa por bautismo, elige 'Registro con estado inicial' y después registra su acta de bautismo" }
      ),
      catalogo('state', 'Estado inicial', 'estado', { requerido: true, soloCrear: true, visible: (v) => v._modo_ingreso === 'estado' }),
      dia('ingreso.fecha', 'Fecha de ingreso', { requerido: true, soloCrear: true, visible: (v) => v._modo_ingreso && v._modo_ingreso !== 'estado' }),
      texto('ingreso.iglesia', 'Iglesia de procedencia', { requerido: true, soloCrear: true, visible: (v) => v._modo_ingreso === 'traslado_recibido' }),
      texto('ingreso.acta_consistorio', 'Acta de consistorio', { soloCrear: true, visible: (v) => v._modo_ingreso && v._modo_ingreso !== 'estado' }),
      { nombre: '_seccion_miembro', seccion: 'Datos de membresía' },
      dia('dateconvert', 'Fecha de conversión'),
      texto('placeconvert', 'Lugar de conversión'),
      largo('testimony', 'Testimonio')
    ],
    transformar: (body, valores, modo) => {
      if (modo === 'editar') return body;
      const b = { ...body };
      const modoIngreso = b._modo_ingreso;
      delete b._modo_ingreso;
      if (modoIngreso && modoIngreso !== 'estado') {
        b.ingreso = { ...(b.ingreso || {}), tipo: modoIngreso };
        delete b.state;
      } else delete b.ingreso;
      return b;
    },
    sublistas: [
      {
        titulo: 'Historial de membresía',
        modulo: 'membresia',
        ruta: (r) => `/miembro/${r._id}/historial`,
        eliminar: (r, f) => `/miembro/${r._id}/historial/${f._id}`,
        textoEliminar: 'Deshacer (solo el último manual)',
        recargarAlCerrar: true,
        ayuda: 'Cada evento cambia el estado del miembro. Solo se puede deshacer el último evento manual.',
        columnas: [
          col('fecha', 'Fecha', 'fecha'),
          col('tipo', 'Evento', 'enum'),
          col('estado_anterior', 'Estado anterior'),
          col('estado_nuevo', 'Estado nuevo'),
          col('iglesia', 'Iglesia'),
          col('acta_consistorio', 'Acta'),
          col('observacion', 'Observación')
        ],
        campos: [
          opcion('tipo', 'Evento', O.TIPOS_EVENTO_MEMBRESIA_MANUAL, { requerido: true }),
          dia('fecha', 'Fecha', { requerido: true }),
          texto('iglesia', 'Iglesia', { requerido: true, visible: (v) => O.EVENTOS_CON_IGLESIA.includes(v.tipo) }),
          texto('acta_consistorio', 'Acta de consistorio'),
          largo('observacion', 'Observación')
        ]
      }
    ]
  },

  // Los adherentes son personas con condición "adherente" (ya no hay colección propia)
  adherentes: {
    titulo: 'Adherentes',
    singular: 'adherente',
    url: '/persona',
    paramsFijos: { condicion: 'adherente' },
    modulo: 'personas',
    paginado: true,
    crear: false,
    eliminar: false,
    descripcion:
      'Personas que se congregan sin ser miembros. Al registrarlas como miembro (o con su acta de bautismo) salen de esta lista automáticamente.',
    columnas: [
      col('name', 'Nombres'),
      col('surname', 'Apellidos'),
      col('doi', 'Documento'),
      col('phone', 'Teléfono'),
      col('adhesion.fecha', 'Adhesión', 'fecha'),
      col('adhesion.invitado_por', 'Invitado por'),
      col('adhesion.observacion', 'Observación')
    ],
    campos: camposPersona(),
    filtros: [texto('buscar', 'Buscar (nombre, apellido, documento)')],
    acciones: [quitarAdherente],
    accionesGlobales: [
      {
        etiqueta: 'Registrar adherente',
        ruta: (_, body) => `/persona/${body.persona}/adherente`,
        cuerpo: (b) => Object.fromEntries(Object.entries(b).filter(([k]) => k !== 'persona')),
        descripcion: 'Elige una persona ya registrada (si no existe, créala primero en Personas).',
        textoEnviar: 'Registrar',
        campos: [
          persona('persona', 'Persona', { requerido: true, params: { condicion: 'persona' }, ancho: 12 }),
          ...camposAdhesion
        ]
      }
    ]
  },

  familias: {
    titulo: 'Familias',
    singular: 'familia',
    url: '/familia',
    modulo: 'familias',
    paginado: true,
    descripcion: 'Núcleos familiares. Una persona pertenece a una sola familia y hay una cabeza por familia.',
    columnas: [
      col('nombre', 'Familia'),
      col('direccion', 'Dirección'),
      col('integrantes', 'Integrantes', null, {
        render: (f) => (f.integrantes || []).map((i) => `${etiqueta(i.persona)} (${enumTexto(i.parentesco)})`).join(', ')
      })
    ],
    campos: [texto('nombre', 'Nombre', { requerido: true }), texto('direccion', 'Dirección'), largo('observacion', 'Observación')],
    filtros: [texto('buscar', 'Buscar'), persona('persona', 'Integrante')],
    sublistas: [
      {
        titulo: 'Integrantes',
        ruta: (r) => `/familia/${r._id}/integrantes`,
        desdeRegistro: 'integrantes',
        eliminar: (r, f) => `/familia/${r._id}/integrantes/${f.persona?._id || f.persona}`,
        recargarAlCerrar: true,
        columnas: [colPersona('persona'), col('parentesco', 'Parentesco', 'enum'), col('persona.phone', 'Teléfono'), col('persona.dob', 'Nacimiento', 'fecha')],
        campos: [persona('persona', 'Persona', { requerido: true }), opcion('parentesco', 'Parentesco', O.PARENTESCOS, { requerido: true })],
        editar: {
          campos: [opcion('parentesco', 'Parentesco', O.PARENTESCOS, { requerido: true })],
          ruta: (r, f) => `/familia/${r._id}/integrantes/${f.persona?._id || f.persona}`
        }
      }
    ]
  },

  eventosMembresia: {
    titulo: 'Historial de membresía',
    url: '/membresia/eventos',
    modulo: 'membresia',
    paginado: true,
    crear: false,
    editar: false,
    eliminar: false,
    descripcion: 'Todos los cambios de estado de los miembros. Para registrar uno, usa el historial del miembro.',
    columnas: [
      col('fecha', 'Fecha', 'fecha'),
      col('miembro', 'Miembro'),
      col('tipo', 'Evento', 'enum'),
      col('estado_nuevo', 'Estado nuevo'),
      col('iglesia', 'Iglesia'),
      col('acta_consistorio', 'Acta')
    ],
    filtros: [miembro('miembro'), opcion('tipo', 'Evento', O.TIPOS_EVENTO_MEMBRESIA), ...rango]
  },

  // ======================== Actas
  actasBautismo: {
    titulo: 'Actas de bautismo',
    singular: 'acta de bautismo',
    url: '/actas/bautismo',
    modulo: 'actas',
    paginado: true,
    eliminar: false,
    descripcion:
      'Solo adultos y solo miembros: primero se registra a la persona en Miembros y luego se formaliza aquí su bautismo. Las actas no se borran: se anulan.',
    columnas: [col('numero', 'N.°'), col('fecha', 'Fecha', 'fecha'), colPersona('persona'), col('lugar', 'Lugar'), col('oficiante', 'Oficiante'), col('anulada', 'Anulada', 'booleano')],
    campos: [
      // Solo miembros: la persona se registra antes en Miembros
      persona('persona', 'Miembro', {
        requerido: true,
        soloCrear: true,
        params: { condicion: 'miembro' },
        ayuda: 'Si no aparece, regístralo primero en Miembros'
      }),
      dia('fecha', 'Fecha', { requerido: true, soloCrear: true }),
      texto('oficiante', 'Oficiante', { requerido: true }),
      texto('lugar', 'Lugar'),
      lista('testigos', 'Testigos'),
      largo('observacion', 'Observación')
    ],
    filtros: [persona('persona'), opcion('incluir_anuladas', 'Incluir anuladas', O.SI_NO), ...rango],
    acciones: [anular('/actas/bautismo')]
  },

  actasMatrimonio: {
    titulo: 'Actas de matrimonio',
    singular: 'acta de matrimonio',
    url: '/actas/matrimonio',
    modulo: 'actas',
    paginado: true,
    eliminar: false,
    descripcion:
      'Regulariza el matrimonio de personas ya registradas (en Personas o Miembros) y las enlaza como cónyuges en una familia.',
    columnas: [
      col('numero', 'N.°'),
      col('fecha', 'Fecha', 'fecha'),
      colPersona('contrayente1', 'Contrayente 1'),
      colPersona('contrayente2', 'Contrayente 2'),
      col('oficiante', 'Oficiante'),
      col('anulada', 'Anulada', 'booleano')
    ],
    campos: [
      persona('contrayente1', 'Contrayente 1', { requerido: true, soloCrear: true, ayuda: 'Si no aparece, regístralo primero en Personas' }),
      persona('contrayente2', 'Contrayente 2', { requerido: true, soloCrear: true }),
      dia('fecha', 'Fecha', { requerido: true, soloCrear: true }),
      texto('oficiante', 'Oficiante', { requerido: true }),
      texto('lugar', 'Lugar'),
      lista('testigos', 'Testigos'),
      { nombre: '_seccion_civil', seccion: 'Registro civil' },
      texto('registro_civil.municipalidad', 'Municipalidad'),
      texto('registro_civil.numero_partida', 'N.° de partida'),
      dia('registro_civil.fecha', 'Fecha del registro civil'),
      largo('observacion', 'Observación')
    ],
    filtros: [persona('persona'), opcion('incluir_anuladas', 'Incluir anuladas', O.SI_NO), ...rango],
    acciones: [anular('/actas/matrimonio')]
  },

  actasDedicacion: {
    titulo: 'Actas de dedicación de niños',
    singular: 'acta de dedicación',
    url: '/actas/dedicacion',
    modulo: 'actas',
    paginado: true,
    eliminar: false,
    descripcion: 'Regulariza la dedicación de un niño ya registrado en Personas, junto con sus padres. Lo suma como hijo a la familia.',
    columnas: [col('numero', 'N.°'), col('fecha', 'Fecha', 'fecha'), colPersona('nino', 'Niño(a)'), col('padres', 'Padres'), col('oficiante', 'Oficiante'), col('anulada', 'Anulada', 'booleano')],
    campos: [
      persona('nino', 'Niño(a)', { requerido: true, soloCrear: true, params: { condicion: 'persona' }, ayuda: 'Si no aparece, regístralo primero en Personas' }),
      persona('padres', 'Padre y/o madre', { multiple: true, requerido: true, soloCrear: true, ancho: 12, ayuda: 'Uno o dos (personas ya registradas)' }),
      dia('fecha', 'Fecha', { requerido: true, soloCrear: true }),
      texto('oficiante', 'Oficiante', { requerido: true }),
      texto('lugar', 'Lugar'),
      lista('testigos', 'Testigos'),
      largo('observacion', 'Observación')
    ],
    filtros: [persona('persona'), opcion('incluir_anuladas', 'Incluir anuladas', O.SI_NO), ...rango],
    acciones: [anular('/actas/dedicacion')]
  },

  actasDisciplina: {
    titulo: 'Actas de disciplina',
    singular: 'acta de disciplina',
    url: '/actas/disciplina',
    modulo: 'disciplina',
    paginado: true,
    eliminar: false,
    descripcion: 'Confidencial (pastor y administrador). Suspensión → DISCIPLINADO; exclusión → EXCLUIDO; "Restaurar" devuelve el estado previo.',
    columnas: [
      col('numero', 'N.°'),
      col('fecha', 'Fecha', 'fecha'),
      col('miembro', 'Miembro'),
      col('medida', 'Medida', 'enum'),
      col('estado', 'Estado', 'estado'),
      col('acta_consistorio', 'Acta consistorio'),
      col('fecha_revision', 'Revisión', 'fecha')
    ],
    campos: [
      miembro('miembro', 'Miembro', { requerido: true, soloCrear: true }),
      dia('fecha', 'Fecha', { requerido: true, soloCrear: true }),
      texto('acta_consistorio', 'Acta de consistorio', { requerido: true, soloCrear: true }),
      opcion('medida', 'Medida', O.MEDIDAS_DISCIPLINA, { requerido: true, soloCrear: true }),
      largo('motivo', 'Motivo', { requerido: true }),
      dia('fecha_revision', 'Fecha de revisión', { nulo: true }),
      largo('observacion', 'Observación')
    ],
    filtros: [miembro('miembro'), opcion('estado', 'Estado', O.ESTADOS_DISCIPLINA), opcion('medida', 'Medida', O.MEDIDAS_DISCIPLINA), ...rango],
    acciones: [
      {
        etiqueta: 'Restaurar',
        ruta: (f) => `/actas/disciplina/${f._id}/restaurar`,
        visible: (f) => f.estado === 'vigente' && !f.anulada,
        campos: [
          dia('fecha', 'Fecha', { requerido: true }),
          texto('acta_consistorio', 'Acta de consistorio', { requerido: true }),
          largo('observacion', 'Observación')
        ]
      },
      anular('/actas/disciplina')
    ]
  },

  oficiales: {
    titulo: 'Siervos',
    singular: 'siervo',
    url: '/oficial',
    modulo: 'oficiales',
    descripcion:
      'Pastores, ancianos, diáconos y oficios de servicio, por periodos. Un miembro puede tener varios oficios a la vez (un registro por oficio). El consistorio se arma en Departamentos.',
    columnas: [
      col('miembro', 'Miembro'),
      col('oficio', 'Oficio', 'enum'),
      col('condicion', 'Condición', 'enum'),
      col('fecha_inicio', 'Inicio', 'fecha'),
      col('fecha_fin', 'Fin', 'fecha'),
      col('estado', 'Estado', 'estado')
    ],
    campos: [
      miembro('miembro', 'Miembro', { requerido: true }),
      opcion('oficio', 'Oficio', O.OFICIOS, { requerido: true }),
      opcion('condicion', 'Condición (anciano)', O.CONDICIONES_ANCIANO, { requerido: true, visible: (v) => v.oficio === 'anciano', nulo: true }),
      dia('fecha_ordenacion', 'Fecha de ordenación'),
      dia('fecha_inicio', 'Inicio del periodo', { requerido: true }),
      dia('fecha_fin', 'Fin del periodo', { nulo: true }),
      opcion('estado', 'Estado', O.ESTADOS_OFICIAL),
      texto('acta_consistorio', 'Acta de consistorio'),
      largo('observacion', 'Observación')
    ],
    filtros: [
      opcion('oficio', 'Oficio', O.OFICIOS),
      opcion('estado', 'Estado', O.ESTADOS_OFICIAL),
      opcion('condicion', 'Condición', O.CONDICIONES_ANCIANO)
    ]
  },

  // ======================== Departamentos y cultos
  departamentos: {
    titulo: 'Departamentos',
    singular: 'departamento',
    url: '/departamento',
    // Crear y renombrar: solo el administrador. Entra quien gestiona integrantes (cada uno ve los suyos)
    modulo: 'departamentos',
    moduloLectura: 'integrantes',
    descripcion:
      'Los integrantes de cada departamento se renuevan a mano; su cargo (presidente, secretario, tesorero u otro) define lo que pueden hacer en el sistema. En el consistorio solo se puede agregar a pastores y ancianos.',
    columnas: [
      col('description', 'Departamento'),
      col('es_consistorio', 'Tipo', null, {
        render: (f) => (f.es_consistorio ? 'Consistorio' : f.es_diaconia ? 'Diaconía' : f.es_liturgia ? 'Ministerio de Liturgia' : '')
      })
    ],
    campos: [
      texto('description', 'Nombre', { requerido: true }),
      sino('es_consistorio', 'Es el consistorio', { ayuda: 'Solo un departamento puede serlo' }),
      sino('es_diaconia', 'Es la diaconía', { ayuda: 'Solo un departamento puede serlo' }),
      sino('es_liturgia', 'Es el Ministerio de Liturgia', { ayuda: 'Solo uno. Con la diaconía, asigna los turnos de limpieza' })
    ],
    sublistas: [
      {
        titulo: 'Integrantes',
        modulo: 'integrantes',
        ayuda: 'Miembros que forman el departamento, con su cargo. Para el consistorio deben ser pastor o anciano (registrados en Oficiales).',
        ruta: (r) => `/departamento/${r._id}/integrantes`,
        eliminar: (r, f) => `/departamento/${r._id}/integrantes/${f._id}`,
        columnas: [col('member', 'Miembro'), col('member.person.phone', 'Teléfono'), col('role', 'Cargo')],
        campos: [miembro('member', 'Miembro', { requerido: true }), catalogo('role', 'Cargo', 'rol-miembro', { requerido: true })],
        editar: {
          campos: [catalogo('role', 'Cargo', 'rol-miembro', { requerido: true })],
          ruta: (r, f) => `/departamento/${r._id}/integrantes/${f._id}`
        }
      },
      {
        titulo: 'Inscritos',
        modulo: 'integrantes',
        ruta: (r) => `/departamento/${r._id}/inscritos`,
        params: { activo: 'todos' },
        eliminar: (r, f) => `/departamento/${r._id}/inscritos/${f._id}`,
        ayuda: 'Niños, adolescentes y jóvenes (miembros o no), con su apoderado.',
        columnas: [
          colPersona('persona'),
          col('persona.dob', 'Nacimiento', 'fecha'),
          colPersona('apoderado', 'Apoderado'),
          col('fecha_inscripcion', 'Inscripción', 'fecha'),
          col('activo', 'Activo', 'booleano'),
          col('fecha_retiro', 'Retiro', 'fecha')
        ],
        campos: [
          persona('persona', 'Persona', { requerido: true }),
          dia('fecha_inscripcion', 'Fecha de inscripción', { requerido: true }),
          persona('apoderado', 'Apoderado'),
          largo('observacion', 'Observación')
        ],
        editar: {
          campos: [
            persona('apoderado', 'Apoderado', { nulo: true }),
            sino('activo', 'Activo'),
            dia('fecha_retiro', 'Fecha de retiro', { nulo: true }),
            largo('observacion', 'Observación')
          ],
          ruta: (r, f) => `/departamento/${r._id}/inscritos/${f._id}`
        }
      }
    ]
  },

  servicios: {
    titulo: 'Servicios',
    singular: 'servicio',
    url: '/servicio',
    modulo: 'servicios',
    descripcion: 'Cultos y servicios semanales. La hora de inicio permite generar los cultos automáticamente.',
    columnas: [
      col('description', 'Servicio'),
      col('day', 'Día', 'enum'),
      col('begintime', 'Inicio'),
      col('endtime', 'Fin'),
      col('departament', 'Departamento'),
      col('asistencia_departamento', 'Asistencia a cargo de', null, { render: (f) => etiqueta(f.asistencia_departamento) || etiqueta(f.departament) }),
      col('santa_cena', 'Santa Cena', 'booleano')
    ],
    campos: [
      texto('description', 'Nombre', { requerido: true }),
      opcion('day', 'Día', O.DIAS_SEMANA, { requerido: true }),
      { ...texto('begintime', 'Hora de inicio'), tipo: 'hora', nulo: true },
      { ...texto('endtime', 'Hora de fin'), tipo: 'hora', nulo: true },
      departamento('departament', 'Departamento', { requerido: true }),
      sino('santa_cena', 'En sus cultos se registra la Santa Cena', { ayuda: 'Solo el culto dominical' }),
      departamento('asistencia_departamento', 'Asistencia a cargo de', {
        nulo: true,
        ayuda: 'Quién registra la asistencia y la Santa Cena. Vacío = el mismo departamento del servicio'
      })
    ]
  },

  sesiones: {
    titulo: 'Cultos',
    singular: 'culto',
    url: '/sesion-servicio',
    modulo: 'sesiones',
    exportar: true,
    paginado: true,
    descripcion:
      'Cada fecha de un servicio, con su programa (director, predicador, lectura bíblica), su orden, sus canciones y su asistencia. Todo se completa al crear o con Editar (también en los cultos generados). La Santa Cena se registra solo en el culto dominical.',
    columnas: [
      col('date', 'Fecha', 'fechaHora'),
      col('service', 'Servicio'),
      col('programa.director', 'Director'),
      col('programa.predicador', 'Predicador'),
      col('programa.predicador.tema', 'Tema'),
      col('programa.lectura_biblica', 'Lectura bíblica'),
      col('canciones', 'Canciones', null, { render: (f) => (f.canciones?.length ? `${f.canciones.length}` : '') })
    ],
    campos: [
      momento('date', 'Fecha y hora', { requerido: true }),
      ref('service', 'Servicio', '/servicio', { requerido: true }),
      lineas('orden_programa', 'Orden del programa', { ancho: 12, ayuda: 'Un momento por línea, en orden: Bienvenida, Alabanza, Lectura bíblica, Predicación, Ofrenda…' }),
      lineas('canciones', 'Canciones', { ancho: 12, ayuda: 'Una canción por línea, en el orden en que se cantarán' }),
      largo('observation', 'Observación'),
      // Programa: opcional al crear; los cultos generados lo completan después
      ...camposPrograma()
    ],
    transformar: conPrograma,
    filtros: [ref('servicio', 'Servicio', '/servicio'), opcion('programa_incompleto', 'Programa incompleto', O.SI_NO), ...rango],
    accionesGlobales: [
      {
        etiqueta: 'Generar cultos',
        ruta: () => '/sesion-servicio/generar',
        mostrarResultado: true,
        descripcion: 'Crea una sesión por cada día que corresponde a cada servicio, sin duplicar. Máximo 3 meses.',
        campos: [
          dia('desde', 'Desde', { requerido: true }),
          dia('hasta', 'Hasta', { requerido: true }),
          ref('servicios', 'Solo estos servicios (opcional)', '/servicio', { multiple: true, ancho: 12 })
        ]
      }
    ],
    acciones: [
      // Programa con formato para imprimir o guardar como PDF (lo puede descargar quien ve el culto)
      { etiqueta: 'Descargar programa (PDF)', permiso: 'leer', ejecutar: imprimirProgramaCulto },
      // Pantalla rápida para el celular (solo a quien lleva la asistencia de ese culto)
      {
        etiqueta: 'Tomar asistencia (rápida)',
        visible: (f) => escribeEnDepartamento('sesiones', departamentoAsistencia(f)),
        ejecutar: (f) => window.location.assign(`/dashboard/asistencia?sesion=${f._id}`)
      }
    ],
    // Programa: el departamento del servicio. Asistencia y Santa Cena: el que la tiene a cargo.
    puedeEditarFila: (f) => escribeEnDepartamento('sesiones', idDe(f.service?.departament)),
    sublistas: [
      {
        titulo: 'Asistencia',
        modulo: 'sesiones',
        puedeEscribir: (r) => escribeEnDepartamento('sesiones', departamentoAsistencia(r)),
        ruta: () => '/asistencia',
        params: (r) => ({ sesion: r._id, limite: 100 }),
        eliminar: (r, f) => `/asistencia/${f._id}`,
        columnas: [colPersona('person'), col('person.phone', 'Teléfono')],
        campos: [persona('person', 'Persona', { requerido: true })],
        transformar: (b, v, m, r) => ({ ...b, sesion: r._id })
      },
      {
        titulo: 'Santa Cena',
        modulo: 'sesiones',
        puedeEscribir: (r) => escribeEnDepartamento('sesiones', departamentoAsistencia(r)),
        visible: (r) => Boolean(r.service?.santa_cena),
        ruta: () => '/asistencia-santa-cena',
        params: (r) => ({ sesion: r._id, limite: 100 }),
        eliminar: (r, f) => `/asistencia-santa-cena/${f._id}`,
        columnas: [col('miembro', 'Miembro')],
        campos: [miembro('miembro', 'Miembro', { requerido: true })],
        transformar: (b, v, m, r) => ({ ...b, sesion: r._id })
      }
    ]
  },

  reuniones: {
    titulo: 'Reuniones',
    singular: 'reunión',
    url: '/reunion',
    modulo: 'reuniones',
    exportar: true,
    paginado: true,
    descripcion: 'Reuniones de departamentos (incluido el Consistorio) con sus asistentes.',
    columnas: [col('date', 'Fecha', 'fechaHora'), col('subject', 'Asunto'), col('typemeeting', 'Tipo'), col('departament', 'Departamento')],
    campos: [
      texto('subject', 'Asunto', { requerido: true }),
      catalogo('typemeeting', 'Tipo de reunión', 'tipo-reunion', { requerido: true }),
      departamento('departament', 'Departamento', { requerido: true }),
      momento('date', 'Fecha y hora', { requerido: true }),
      largo('description', 'Descripción', { requerido: true }),
      largo('observacion', 'Observación')
    ],
    filtros: [departamento('departamento'), ...rango],
    sublistas: [
      {
        titulo: 'Asistentes',
        ruta: (r) => `/reunion/${r._id}/asistentes`,
        eliminar: (r, f) => `/reunion/${r._id}/asistentes/${f._id}`,
        columnas: [col('member', 'Miembro'), col('observacion', 'Observación')],
        campos: [miembro('member', 'Miembro', { requerido: true }), largo('observacion', 'Observación')]
      }
    ]
  },

  rolLimpieza: {
    titulo: 'Rol de limpieza',
    singular: 'turno',
    url: '/rol-limpieza',
    modulo: 'rolLimpieza',
    paginado: true,
    descripcion:
      'Un turno por fecha, asignado a mano (normalmente a dos miembros), como el programa de un culto. Lo asignan la diaconía y el Ministerio de Liturgia. Aparece en Mis asignaciones y en los recordatorios de la semana.',
    columnas: [
      col('date', 'Fecha', 'fecha'),
      col('responsables', 'Quiénes limpian', null, { render: (f) => etiqueta(f.responsables) }),
      col('observacion', 'Observación')
    ],
    campos: [
      dia('date', 'Fecha', { requerido: true }),
      miembro('responsables', 'Quiénes limpian', { requerido: true, multiple: true, ancho: 12, ayuda: 'Normalmente dos miembros' }),
      largo('observacion', 'Observación')
    ],
    filtros: [miembro('miembro', 'Miembro'), dia('desde', 'Desde'), dia('hasta', 'Hasta')],
    accionesGlobales: [
      { etiqueta: 'Turno actual', metodo: 'get', permiso: 'leer', sinConfirmar: true, mostrarResultado: true, ruta: () => '/rol-limpieza/actual' }
    ]
  },

  eventos: {
    titulo: 'Eventos',
    singular: 'evento',
    url: '/calendario/eventos',
    modulo: 'eventos',
    exportar: true,
    paginado: true,
    descripcion: 'Vigilias, campañas, retiros, aniversarios, conferencias…',
    columnas: [
      col('fecha_inicio', 'Inicio', 'fechaHora'),
      col('fecha_fin', 'Fin', 'fechaHora'),
      col('titulo', 'Título'),
      col('tipo', 'Tipo', 'enum'),
      col('lugar', 'Lugar'),
      col('departamento', 'Departamento'),
      col('responsable', 'Responsable'),
      col('estado', 'Estado', 'estado')
    ],
    campos: [
      texto('titulo', 'Título', { requerido: true }),
      opcion('tipo', 'Tipo', O.TIPOS_EVENTO, { requerido: true }),
      momento('fecha_inicio', 'Inicio', { requerido: true }),
      momento('fecha_fin', 'Fin'),
      texto('lugar', 'Lugar'),
      opcion('estado', 'Estado', O.ESTADOS_EVENTO),
      departamento('departamento', 'Departamento organizador', { nulo: true }),
      miembro('responsable', 'Responsable', { nulo: true }),
      largo('descripcion', 'Descripción'),
      largo('observacion', 'Observación')
    ],
    filtros: [opcion('tipo', 'Tipo', O.TIPOS_EVENTO), departamento('departamento'), opcion('estado', 'Estado', O.ESTADOS_EVENTO), ...rango]
  },

  // ======================== Inventario
  inventario: {
    titulo: 'Inventario',
    singular: 'bien',
    url: '/inventario',
    exportar: true,
    modulo: 'inventario',
    paginado: true,
    descripcion: 'La cantidad solo cambia con movimientos (entrada, baja, préstamo, devolución).',
    columnas: [
      col('codigo', 'Código'),
      col('nombre', 'Bien'),
      col('categoria', 'Categoría'),
      col('cantidad', 'Cantidad'),
      col('cantidad_prestada', 'Prestada'),
      col('estado', 'Estado', 'enum'),
      col('ubicacion', 'Ubicación'),
      col('departamento', 'Departamento'),
      col('encargado', 'Encargado')
    ],
    campos: [
      texto('codigo', 'Código'),
      texto('nombre', 'Nombre', { requerido: true }),
      catalogo('categoria', 'Categoría', 'categoria-inventario', { requerido: true }),
      opcion('estado', 'Estado', O.ESTADOS_BIEN),
      numero('cantidad', 'Cantidad inicial', { soloCrear: true, min: 0, paso: 1 }),
      texto('ubicacion', 'Ubicación'),
      departamento('departamento', 'Departamento', { nulo: true }),
      miembro('encargado', 'Encargado', { nulo: true }),
      dia('fecha_adquisicion', 'Fecha de adquisición'),
      numero('valor', 'Valor (S/)', { min: 0 }),
      largo('descripcion', 'Descripción'),
      largo('observacion', 'Observación')
    ],
    filtros: [
      texto('buscar', 'Buscar'),
      catalogo('categoria', 'Categoría', 'categoria-inventario'),
      departamento('departamento'),
      opcion('estado', 'Estado', O.ESTADOS_BIEN),
      opcion('prestados', 'Con préstamos', O.SI_NO)
    ],
    sublistas: [
      {
        titulo: 'Movimientos',
        // Préstamos, entradas, bajas y devoluciones: la diaconía, para los bienes de toda la iglesia
        modulo: 'movimientosInventario',
        ruta: (r) => `/inventario/${r._id}/movimientos`,
        params: { limite: 100 },
        recargarAlCerrar: true,
        textoAgregar: 'Registrar movimiento',
        ayuda: 'El historial no se edita: un error se corrige con el movimiento contrario.',
        columnas: [
          col('fecha', 'Fecha', 'fecha'),
          col('tipo', 'Tipo', 'enum'),
          col('cantidad', 'Cantidad'),
          colPersona('persona'),
          col('fecha_devolucion_prevista', 'Devolución prevista', 'fecha'),
          col('motivo', 'Motivo')
        ],
        campos: [
          opcion('tipo', 'Tipo', O.TIPOS_MOVIMIENTO_INVENTARIO, { requerido: true }),
          numero('cantidad', 'Cantidad', { requerido: true, min: 1, paso: 1 }),
          dia('fecha', 'Fecha'),
          persona('persona', 'Persona', { requerido: true, visible: (v) => v.tipo === 'prestamo' }),
          persona('persona', 'Persona (opcional)', { visible: (v) => ['entrada', 'devolucion'].includes(v.tipo) }),
          dia('fecha_devolucion_prevista', 'Devolución prevista', { visible: (v) => v.tipo === 'prestamo' }),
          ref('prestamo', 'Préstamo que se devuelve', '/inventario/prestamos', {
            requerido: true,
            visible: (v) => v.tipo === 'devolucion',
            formatear: (p) => (p ? `${etiqueta(p.bien)} · ${etiqueta(p.persona)} · ${p.cantidad ?? ''} (${fecha(p.fecha)})` : '')
          }),
          largo('motivo', 'Motivo')
        ]
      }
    ]
  },

  prestamos: {
    titulo: 'Préstamos',
    url: '/inventario/prestamos',
    exportar: true,
    modulo: 'movimientosInventario',
    paginado: true,
    crear: false,
    editar: false,
    eliminar: false,
    descripcion: 'Para registrar un préstamo o su devolución, usa los movimientos del bien en Inventario.',
    columnas: [
      col('fecha', 'Fecha', 'fecha'),
      col('bien', 'Bien'),
      colPersona('persona'),
      col('cantidad', 'Cantidad'),
      col('cantidad_devuelta', 'Devuelto'),
      col('fecha_devolucion_prevista', 'Devolución prevista', 'fecha')
    ],
    filtros: [opcion('estado', 'Estado', O.ESTADOS_PRESTAMO, { porDefecto: 'pendiente' }), persona('persona')]
  },

  movimientosInventario: {
    titulo: 'Movimientos de inventario',
    url: '/inventario/movimientos',
    exportar: true,
    modulo: 'movimientosInventario',
    paginado: true,
    crear: false,
    editar: false,
    eliminar: false,
    columnas: [col('fecha', 'Fecha', 'fecha'), col('bien', 'Bien'), col('tipo', 'Tipo', 'enum'), col('cantidad', 'Cantidad'), colPersona('persona'), col('motivo', 'Motivo')],
    filtros: [opcion('tipo', 'Tipo', O.TIPOS_MOVIMIENTO_INVENTARIO), persona('persona'), ...rango]
  },

  // ======================== Finanzas
  fondos: {
    titulo: 'Fondos',
    singular: 'fondo',
    url: '/finanzas/fondos',
    modulo: 'fondos',
    descripcion: 'Caja, banco, misiones o fondo de un departamento. El saldo se calcula con los movimientos.',
    columnas: [
      col('nombre', 'Fondo'),
      col('tipo', 'Tipo', 'enum'),
      col('departamento', 'Departamento'),
      col('saldo_inicial', 'Saldo inicial', 'moneda'),
      col('saldo_actual', 'Saldo actual', 'moneda'),
      col('activo', 'Activo', 'booleano')
    ],
    campos: [
      texto('nombre', 'Nombre', { requerido: true }),
      opcion('tipo', 'Tipo', O.TIPOS_FONDO, { requerido: true }),
      departamento('departamento', 'Departamento', { nulo: true }),
      texto('entidad', 'Entidad (banco)'),
      texto('numero_cuenta', 'N.° de cuenta'),
      numero('saldo_inicial', 'Saldo inicial (S/)', { min: 0 }),
      dia('fecha_inicio', 'Fecha de inicio', { requerido: true }),
      sino('activo', 'Activo', { porDefecto: true }),
      largo('descripcion', 'Descripción')
    ],
    filtros: [opcion('activo', 'Activo', O.SI_NO), departamento('departamento')]
  },

  categoriasFinancieras: {
    titulo: 'Categorías financieras',
    singular: 'categoría',
    url: '/finanzas/categorias',
    modulo: 'categoriasFinancieras',
    columnas: [col('description', 'Categoría'), col('tipo', 'Tipo', 'enum')],
    campos: [texto('description', 'Nombre', { requerido: true }), opcion('tipo', 'Tipo', O.TIPOS_CATEGORIA_FIN, { requerido: true })],
    filtros: [opcion('tipo', 'Tipo', O.TIPOS_CATEGORIA_FIN)]
  },

  movimientosFinancieros: {
    titulo: 'Movimientos financieros',
    singular: 'movimiento',
    url: '/finanzas/movimientos',
    modulo: 'movimientosFinancieros',
    exportar: true,
    paginado: true,
    editar: false,
    eliminar: false,
    descripcion:
      'Ingresos, egresos y transferencias. No se editan ni se borran: se anulan con motivo. ' +
      'Cada tesorero registra y anula en los fondos de su departamento; el del consistorio, en los de la iglesia.',
    columnas: [
      col('fecha', 'Fecha', 'fecha'),
      col('tipo', 'Tipo', 'enum'),
      col('clase', 'Clase', 'enum'),
      col('fondo', 'Fondo'),
      col('categoria', 'Categoría'),
      col('miembro', 'Miembro'),
      col('descripcion', 'Descripción'),
      col('monto', 'Monto', 'moneda'),
      col('anulado', 'Anulado', 'booleano')
    ],
    campos: [
      opcion('tipo', 'Tipo', O.TIPOS_MOV_FIN, { requerido: true }),
      dia('fecha', 'Fecha', { requerido: true }),
      numero('monto', 'Monto (S/)', { requerido: true, min: 0.01 }),
      ref('fondo', 'Fondo', '/finanzas/fondos', { requerido: true, params: fondosParaRegistrar }),
      ref('fondo_destino', 'Fondo destino', '/finanzas/fondos', { requerido: true, params: fondosParaRegistrar, visible: (v) => v.tipo === 'transferencia' }),
      opcion('clase', 'Clase de ingreso', O.CLASES_INGRESO, { requerido: true, visible: (v) => v.tipo === 'ingreso' }),
      ref('categoria', 'Categoría', '/finanzas/categorias', {
        requerido: true,
        params: (v) => ({ tipo: v.tipo === 'egreso' ? 'egreso' : 'ingreso' }),
        visible: (v) => v.tipo === 'egreso' || (v.tipo === 'ingreso' && v.clase === 'otro')
      }),
      // Solo quien puede ver los diezmos con nombre (tesorero de la iglesia) registra al diezmante
      miembro('miembro', 'Diezmante (vacío = anónimo)', {
        visible: (v) => v.tipo === 'ingreso' && v.clase === 'diezmo' && puedeEnSesion('diezmos', 'leer')
      }),
      sesion('sesion', 'Culto (opcional)', { visible: (v) => v.tipo === 'ingreso' }),
      opcion('medio_pago', 'Medio de pago', O.MEDIOS_PAGO),
      texto('beneficiario', 'Beneficiario', { visible: (v) => v.tipo === 'egreso' }),
      opcion('comprobante.tipo', 'Comprobante', O.TIPOS_COMPROBANTE, { visible: (v) => v.tipo === 'egreso' }),
      texto('comprobante.numero', 'N.° de comprobante', { visible: (v) => v.tipo === 'egreso' && v['comprobante.tipo'] }),
      largo('descripcion', 'Descripción')
    ],
    filtros: [
      opcion('tipo', 'Tipo', O.TIPOS_MOV_FIN),
      opcion('clase', 'Clase', O.CLASES_INGRESO),
      ref('fondo', 'Fondo', '/finanzas/fondos'),
      ref('categoria', 'Categoría', '/finanzas/categorias'),
      texto('periodo', 'Periodo (AAAA-MM)'),
      opcion('incluir_anulados', 'Incluir anulados', O.SI_NO),
      ...rango
    ],
    acciones: [{ ...anular('/finanzas/movimientos', 'anulado'), visible: (f) => !f.anulado && esFondoPropio(f) }]
  },

  cierres: {
    titulo: 'Cierres mensuales',
    singular: 'cierre',
    url: '/finanzas/cierres',
    modulo: 'cierres',
    editar: false,
    eliminar: false,
    descripcion:
      'Cada tesorero cierra el mes de sus fondos: el de un departamento, los de ese departamento; el tesorero de la iglesia (consistorio), los fondos sin departamento. Cerrar bloquea esos movimientos y guarda los saldos. Se cierra en orden; solo un administrador reabre el último.',
    columnas: [
      col('periodo', 'Periodo'),
      col('departamento', 'De', null, { render: (f) => etiqueta(f.departamento) || 'La iglesia (fondos sin departamento)' }),
      col('fecha_cierre', 'Cerrado el', 'fechaHora'),
      col('cerrado_por', 'Cerrado por'),
      col('observacion', 'Observación')
    ],
    campos: [
      texto('periodo', 'Periodo (AAAA-MM)', { requerido: true }),
      departamento('departamento', 'Departamento', { nulo: true, ayuda: 'Vacío = fondos de la iglesia (tesorero del consistorio)' }),
      largo('observacion', 'Observación')
    ],
    filtros: [texto('periodo', 'Periodo (AAAA-MM)'), departamento('departamento')],
    acciones: [
      {
        etiqueta: 'Reabrir',
        peligro: true,
        modulo: 'cierresReabrir',
        ruta: (f) => `/finanzas/cierres/${f._id}/reabrir`,
        campos: [largo('motivo', 'Motivo', { requerido: true, ayuda: 'Mínimo 5 caracteres' })]
      }
    ]
  },

  // ======================== Pastoral
  visitas: {
    titulo: 'Visitas pastorales',
    singular: 'visita',
    url: '/pastoral/visitas',
    modulo: 'visitas',
    paginado: true,
    columnas: [
      col('fecha', 'Fecha', 'fecha'),
      colPersona('persona'),
      col('familia', 'Familia'),
      col('motivo', 'Motivo', 'enum'),
      col('lugar', 'Lugar', 'enum'),
      col('proxima_visita', 'Próxima visita', 'fecha'),
      col('solo_pastor', 'Solo pastor', 'booleano')
    ],
    campos: [
      dia('fecha', 'Fecha', { requerido: true }),
      opcion('motivo', 'Motivo', O.MOTIVOS_VISITA, { requerido: true }),
      persona('persona', 'Persona', { ayuda: 'Persona y/o familia' }),
      ref('familia', 'Familia', '/familia', { buscar: true }),
      miembro('visitantes', 'Visitantes', { multiple: true, ancho: 12 }),
      opcion('lugar', 'Lugar', O.LUGARES_VISITA),
      dia('proxima_visita', 'Próxima visita', { nulo: true }),
      ref('caso', 'Caso relacionado', '/pastoral/casos', { nulo: true, formatear: (c) => (c ? `${etiqueta(c.persona)} · ${enumTexto(c.tipo)}` : '') }),
      sino('solo_pastor', 'Solo la ve el pastor'),
      largo('notas', 'Notas'),
      largo('acuerdos', 'Acuerdos')
    ],
    filtros: [opcion('proximas', 'Agenda (próximas)', O.SI_NO), opcion('motivo', 'Motivo', O.MOTIVOS_VISITA), persona('persona'), ...rango]
  },

  casos: {
    titulo: 'Necesitados y enfermos',
    singular: 'caso',
    url: '/pastoral/casos',
    modulo: 'diaconia',
    paginado: true,
    columnas: [
      col('fecha_inicio', 'Desde', 'fecha'),
      colPersona('persona'),
      col('tipo', 'Tipo', 'enum'),
      col('prioridad', 'Prioridad', 'estado'),
      col('estado', 'Estado', 'estado'),
      col('responsable', 'Responsable'),
      col('ayudas', 'Ayudas', null, { render: (f) => (f.ayudas || []).length })
    ],
    campos: [
      ...personaONueva('persona'),
      opcion('tipo', 'Tipo', O.TIPOS_CASO, { requerido: true }),
      opcion('prioridad', 'Prioridad', O.PRIORIDADES),
      dia('fecha_inicio', 'Fecha de inicio', { requerido: true, soloCrear: true }),
      miembro('responsable', 'Responsable', { nulo: true }),
      opcion('estado', 'Estado', O.ESTADOS_CASO, { soloEditar: true }),
      largo('motivo_cierre', 'Motivo de cierre', { soloEditar: true, visible: (v) => v.estado === 'cerrado' }),
      largo('descripcion', 'Descripción', { requerido: true })
    ],
    transformar: (b, v, modo) => (modo === 'editar' ? b : resolverPersona(b, v, 'persona')),
    filtros: [
      opcion('abiertos', 'Solo abiertos', O.SI_NO),
      opcion('estado', 'Estado', O.ESTADOS_CASO),
      opcion('tipo', 'Tipo', O.TIPOS_CASO),
      opcion('prioridad', 'Prioridad', O.PRIORIDADES)
    ],
    sublistas: [
      {
        titulo: 'Ayudas',
        ruta: (r) => `/pastoral/casos/${r._id}/ayudas`,
        desdeRegistro: 'ayudas',
        eliminar: (r, f) => `/pastoral/casos/${r._id}/ayudas/${f._id}`,
        recargarAlCerrar: true,
        columnas: [col('fecha', 'Fecha', 'fecha'), col('tipo', 'Tipo', 'enum'), col('descripcion', 'Descripción'), col('monto', 'Monto', 'moneda')],
        campos: [
          dia('fecha', 'Fecha', { requerido: true }),
          opcion('tipo', 'Tipo', O.TIPOS_AYUDA, { requerido: true }),
          numero('monto', 'Monto (S/)', { min: 0 }),
          ref('movimiento_financiero', 'Egreso registrado en finanzas', '/finanzas/movimientos', {
            params: { tipo: 'egreso' },
            visible: (v) => v.tipo === 'economica',
            formatear: (m) => (m ? `${fecha(m.fecha)} · ${moneda(m.monto)} · ${m.beneficiario || m.descripcion || ''}` : '')
          }),
          largo('descripcion', 'Descripción')
        ]
      }
    ]
  },

  oracion: {
    titulo: 'Peticiones de oración',
    singular: 'petición',
    url: '/pastoral/oracion',
    modulo: 'oracion',
    paginado: true,
    descripcion: 'Las confidenciales solo las ven pastor, administrador, ancianos y su autor.',
    columnas: [
      col('fecha', 'Fecha', 'fecha'),
      colPersona('persona'),
      col('peticion', 'Petición'),
      col('estado', 'Estado', 'estado'),
      col('confidencial', 'Confidencial', 'booleano')
    ],
    campos: [
      dia('fecha', 'Fecha', { soloCrear: true }),
      persona('persona', 'Por quién', { soloCrear: true }),
      largo('peticion', 'Petición', { requerido: true }),
      sino('confidencial', 'Confidencial'),
      opcion('estado', 'Estado', O.ESTADOS_PETICION, { soloEditar: true }),
      largo('testimonio', 'Testimonio', { soloEditar: true, visible: (v) => v.estado === 'respondida' })
    ],
    filtros: [opcion('estado', 'Estado', O.ESTADOS_PETICION), persona('persona'), opcion('confidencial', 'Confidencial', O.SI_NO)]
  }
};

// Catálogos simples: /catalogo/<ruta>
O.CATALOGOS.forEach(({ ruta, titulo }) => {
  RECURSOS[`catalogo-${ruta}`] = {
    titulo,
    url: `/catalogo/${ruta}`,
    modulo: 'catalogos',
    columnas: [col('description', 'Descripción')],
    campos: [texto('description', 'Descripción', { requerido: true })]
  };
});
