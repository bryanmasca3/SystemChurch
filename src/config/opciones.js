// Valores permitidos por el backend (copiados de src/models/*.js y src/config/permisos.js del backend).
// Si el backend agrega un valor, agrégalo aquí.

// Con rol "miembro" los permisos salen de sus cargos en los departamentos
export const ROLES = ['administrador', 'pastor', 'miembro'];

// Vínculo de la persona con la iglesia (persona.model.js · CONDICIONES)
export const CONDICIONES_PERSONA = ['persona', 'adherente', 'miembro'];
export const GRADOS_INSTRUCCION = ['sin_estudios', 'primaria', 'secundaria', 'tecnico', 'universitario', 'posgrado'];
export const DIAS_SEMANA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

export const TIPOS_EVENTO_MEMBRESIA_MANUAL = [
  'traslado_recibido',
  'reafirmacion_fe',
  'traslado_enviado',
  'baja_inasistencia',
  'fallecimiento'
];
export const TIPOS_EVENTO_MEMBRESIA = [
  'registro',
  'admision_bautismo',
  ...TIPOS_EVENTO_MEMBRESIA_MANUAL,
  'disciplina_suspension',
  'disciplina_exclusion',
  'restauracion'
];
export const EVENTOS_CON_IGLESIA = ['traslado_recibido', 'traslado_enviado'];

export const ESTADOS_BIEN = ['nuevo', 'bueno', 'regular', 'malo', 'inservible'];
export const TIPOS_MOVIMIENTO_INVENTARIO = ['entrada', 'baja', 'prestamo', 'devolucion'];
export const ESTADOS_PRESTAMO = ['pendiente', 'vencido', 'devuelto', 'todos'];

export const TIPOS_FONDO = ['caja', 'banco', 'fondo'];
export const TIPOS_MOV_FIN = ['ingreso', 'egreso', 'transferencia'];
export const CLASES_INGRESO = ['diezmo', 'ofrenda', 'otro'];
export const MEDIOS_PAGO = ['efectivo', 'transferencia', 'yape_plin', 'deposito', 'cheque', 'otro'];
export const TIPOS_COMPROBANTE = ['boleta', 'factura', 'recibo', 'otro'];
export const TIPOS_CATEGORIA_FIN = ['ingreso', 'egreso'];

export const PARENTESCOS = ['cabeza', 'conyuge', 'hijo', 'otro'];
export const MEDIDAS_DISCIPLINA = ['amonestacion', 'suspension_santa_cena', 'exclusion'];
export const ESTADOS_DISCIPLINA = ['vigente', 'levantada', 'registrada'];

export const OFICIOS = ['pastor', 'anciano', 'diacono', 'misionero', 'predicador', 'evangelista', 'maestro'];
export const OFICIOS_GOBIERNO = ['pastor', 'anciano', 'diacono'];
export const CONDICIONES_ANCIANO = ['ordenado','probando', 'a_prueba'];
export const ESTADOS_OFICIAL = ['activo', 'cesado', 'emerito', 'renuncio'];

export const VISIBILIDADES_EVENTO = [
  { valor: 'externo', etiqueta: 'Externo (toda la iglesia: sale en el Calendario)' },
  { valor: 'interno', etiqueta: 'Interno (solo del departamento)' }
];
export const TIPOS_ASAMBLEA = ['ordinaria', 'extraordinaria'];

export const MOTIVOS_VISITA = ['rutina', 'enfermedad', 'duelo', 'consejeria', 'crisis', 'nuevo_creyente', 'inasistencia', 'otro'];
export const LUGARES_VISITA = ['hogar', 'hospital', 'iglesia', 'telefono', 'virtual', 'otro'];
export const TIPOS_CASO = ['enfermedad', 'economica', 'alimentaria', 'vivienda', 'duelo', 'discapacidad', 'adulto_mayor', 'otro'];
export const PRIORIDADES = ['baja', 'media', 'alta', 'urgente'];
export const ESTADOS_CASO = ['abierto', 'en_seguimiento', 'cerrado'];
export const TIPOS_AYUDA = ['economica', 'viveres', 'medicinas', 'visita', 'oracion', 'otro'];
export const ESTADOS_PETICION = ['activa', 'respondida', 'cerrada'];

export const TIPOS_EVENTO = [
  'campana_evangelistica',
  'vigilia',
  'retiro',
  'aniversario',
  'conferencia',
  'culto_especial',
  'actividad_social',
  'otro'
];
export const ESTADOS_EVENTO = ['programado', 'realizado', 'postergado', 'cancelado'];

export const ACCIONES_BITACORA = ['crear', 'actualizar', 'eliminar', 'movimiento', 'login', 'login_fallido'];

export const SI_NO = [
  { valor: 'true', etiqueta: 'Sí' },
  { valor: 'false', etiqueta: 'No' }
];

/** Catálogos simples del backend: /catalogo/<ruta> con solo `description`. */
export const CATALOGOS = [
  { ruta: 'genero', titulo: 'Géneros' },
  { ruta: 'estado-civil', titulo: 'Estados civiles' },
  { ruta: 'estado', titulo: 'Estados de miembro' },
  { ruta: 'tipo-reunion', titulo: 'Tipos de reunión' },
  { ruta: 'rol-miembro', titulo: 'Cargos en departamentos' },
  { ruta: 'don', titulo: 'Dones' },
  { ruta: 'categoria-inventario', titulo: 'Categorías de inventario' }
];
