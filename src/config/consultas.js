/**
 * Consultas y reportes de solo lectura de la API. ConsultaPage arma un formulario con `campos`
 * (se envían tal cual como query) y muestra la respuesta con ResultadoVista.
 * Sin `campos` obligatorios, la consulta se ejecuta al abrir la página.
 */
import { enumTexto, etiqueta, fecha, fechaHora } from '../utils/formato';

const anioActual = String(new Date().getFullYear());
const periodoActual = new Date().toISOString().slice(0, 7);

const anio = { nombre: 'anio', etiqueta: 'Año', tipo: 'numero', requerido: true, porDefecto: anioActual };
const periodo = (nombre, etiq, extra) => ({ nombre, etiqueta: etiq, tipo: 'texto', ayuda: 'AAAA-MM', ...extra });

// ---------------------------------------------------------------- columnas y secciones
// `secciones` define cómo se muestra (components/reportes/ReporteVista.js) y cómo se exporta a
// Excel (utils/exportarExcel.js). Los `render` devuelven texto para que sirvan en ambos.
const col = (campo, etiq, tipo, extra) => ({ campo, etiqueta: etiq, tipo, ...extra });
const dato = (etiq, valor, tipo) => ({ etiqueta: etiq, valor, tipo });
const nombres = (lista) => (lista || []).map((p) => p.nombre).join('; ');
// Mapa { clave: cantidad } → filas [{ clave, cantidad }]
const deMapa = (mapa, clave) => Object.entries(mapa || {}).map(([k, cantidad]) => ({ [clave]: k, cantidad }));
// Oficios de un miembro, legibles ("Anciano, Maestro")
const oficiosTexto = (lista) => (lista || []).map(enumTexto).join(', ');
// Una fila por integrante de cada departamento (o una fila "sin integrantes")
const filasDepartamentos = (d) =>
  (d.departamentos || []).flatMap((dep) =>
    dep.integrantes.length
      ? dep.integrantes.map((i) => ({ ...i, departamento: dep.departamento }))
      : [{ departamento: dep.departamento, nombre: 'Sin integrantes registrados' }]
  );
const FUNCIONES = { director: 'Director', predicador: 'Predicador', lectura_biblica: 'Lectura bíblica' };
const programaTexto = (p) =>
  p
    ? Object.entries(FUNCIONES)
        .filter(([f]) => p[f])
        .map(([f, t]) => `${t}: ${p[f].nombre}${p[f].tema ? ` (${p[f].tema})` : ''}${p[f].pasaje ? ` (${p[f].pasaje})` : ''}`)
        .join(' · ')
    : '';
const columnasConcepto = [col('concepto', 'Concepto'), col('cantidad', 'Movimientos', 'numero'), col('total', 'Total', 'moneda')];

// Inicio y fin por defecto del reporte de asistencia: los últimos 3 meses
const diaLima = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(d);
const hace3Meses = () => {
  const d = new Date();
  d.setMonth(d.getMonth() - 3);
  return diaLima(d);
};
const diaMes = (f) => new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', day: '2-digit', month: '2-digit' }).format(new Date(f));

export const CONSULTAS = {
  asistenciaPeriodo: {
    titulo: 'Asistencia por periodo',
    url: '/reportes/asistencia',
    modulo: 'sesiones',
    descripcion:
      'Quiénes asistieron a cada culto de un servicio en un periodo, incluidos los que nunca vinieron. Al día: 75 % o más de los cultos.',
    campos: [
      { nombre: 'servicio', etiqueta: 'Servicio', tipo: 'ref', url: '/servicio', requerido: true },
      { nombre: 'desde', etiqueta: 'Desde', tipo: 'fecha', requerido: true, porDefecto: hace3Meses() },
      { nombre: 'hasta', etiqueta: 'Hasta', tipo: 'fecha', requerido: true, porDefecto: diaLima(new Date()) }
    ],
    secciones: [
      {
        titulo: 'Resumen',
        datos: [
          dato('Servicio', (d) => d.servicio),
          dato('Cultos en el periodo', (d) => d.resumen?.cultos, 'numero'),
          dato('Personas en la lista', (d) => d.resumen?.personas, 'numero'),
          dato('Al día', (d) => d.resumen?.al_dia, 'numero'),
          dato('Irregulares', (d) => d.resumen?.irregular, 'numero'),
          dato('Nunca asistieron', (d) => d.resumen?.nunca, 'numero')
        ]
      },
      { aviso: (d) => (d.cultos?.length ? null : 'No hay cultos de este servicio en el periodo (¿están generados en Cultos?).') },
      {
        titulo: 'Asistencia',
        filas: (d) => d.personas,
        columnas: (d) => [
          col('nombre', 'Apellidos y nombres'),
          col('condicion', 'Condición', null, { render: (f) => (f.rol === 'fuera_de_lista' ? 'Fuera de la lista' : enumTexto(f.rol || f.condicion)) }),
          ...(d.cultos || []).map((c, i) => col(`c${i}`, diaMes(c.fecha), null, { render: (f) => (f.asistencias[i] ? '✓' : '') })),
          col('total', 'Total', 'numero'),
          col('porcentaje', '%', 'numero')
        ],
        vacio: 'No hay personas en la lista de este servicio'
      },
      {
        titulo: 'Presentes por culto',
        filas: (d) => d.cultos,
        columnas: [col('fecha', 'Culto', 'fechaHora'), col('presentes', 'Presentes', 'numero')]
      }
    ]
  },
  padron: {
    titulo: 'Padrón de miembros',
    url: '/membresia/padron',
    modulo: 'padron',
    campos: [{ nombre: 'estado', etiqueta: 'Estado', tipo: 'ref', url: '/catalogo/estado' }],
    secciones: [
      {
        titulo: 'Resumen',
        datos: [dato('Total de miembros', (d) => d.total, 'numero'), dato('Fecha del padrón', (d) => d.fecha, 'fecha')]
      },
      {
        titulo: 'Miembros por estado',
        filas: (d) => deMapa(d.por_estado, 'estado'),
        columnas: [col('estado', 'Estado'), col('cantidad', 'Cantidad', 'numero')]
      },
      {
        titulo: 'Padrón',
        filas: (d) => d.miembros,
        columnas: [
          col('numero', 'N.°', 'numero'),
          col('apellidos', 'Apellidos'),
          col('nombres', 'Nombres'),
          col('doi', 'DNI'),
          col('fecha_nacimiento', 'Nacimiento', 'fecha'),
          col('edad', 'Edad', 'numero'),
          col('telefono', 'Teléfono'),
          col('direccion', 'Dirección'),
          col('estado', 'Estado'),
          col('forma_ingreso', 'Forma de ingreso'),
          col('fecha_ingreso', 'Fecha de ingreso', 'fecha'),
          col('iglesia_procedencia', 'Iglesia de procedencia'),
          col('fecha_bautismo', 'Bautismo', 'fecha'),
          col('lugar_bautismo', 'Lugar de bautismo')
        ]
      }
    ]
  },
  dones: {
    titulo: 'Dones, capacidades y profesiones',
    url: '/persona/dones',
    modulo: 'dones',
    secciones: [
      {
        titulo: 'Dones espirituales (miembros)',
        filas: (d) => d.dones,
        columnas: [col('don', 'Don'), col('cantidad', 'Cantidad', 'numero'), col('personas', 'Miembros', null, { render: (f) => nombres(f.personas) })]
      },
      {
        titulo: 'Capacidades',
        filas: (d) => d.capacidades,
        columnas: [col('capacidad', 'Capacidad'), col('cantidad', 'Cantidad', 'numero'), col('personas', 'Personas', null, { render: (f) => nombres(f.personas) })]
      },
      {
        titulo: 'Profesiones',
        filas: (d) => d.profesiones,
        columnas: [col('profesion', 'Profesión'), col('cantidad', 'Cantidad', 'numero'), col('personas', 'Personas', null, { render: (f) => nombres(f.personas) })]
      },
      {
        titulo: 'Grado de instrucción',
        filas: (d) => d.grado_instruccion,
        columnas: [col('grado', 'Grado', 'enum'), col('cantidad', 'Cantidad', 'numero')]
      }
    ]
  },
  composicion: {
    titulo: 'Composición eclesial',
    url: '/oficial/composicion',
    modulo: 'composicion',
    descripcion: 'Consistorio, oficiales en funciones, oficios de cada miembro y directiva de cada departamento.',
    secciones: [
      {
        aviso: (d) =>
          d.consistorio?.departamento
            ? null
            : 'Ningún departamento está marcado como consistorio. Márcalo en Departamentos (Editar → Es el consistorio).'
      },
      {
        titulo: 'Consistorio',
        filas: (d) => d.consistorio?.integrantes,
        columnas: [
          col('nombre', 'Miembro'),
          col('cargo', 'Cargo'),
          col('oficios', 'Oficios', null, { render: (f) => oficiosTexto(f.oficios) })
        ],
        vacio: 'Sin integrantes: agrégalos en Departamentos → Integrantes'
      },
      {
        titulo: 'Oficiales en funciones',
        filas: (d) => d.oficiales,
        columnas: [
          col('oficio', 'Oficio', 'enum'),
          col('nombre', 'Miembro'),
          col('condicion', 'Condición', 'enum'),
          col('fecha_ordenacion', 'Ordenación', 'fecha'),
          col('fecha_inicio', 'Desde', 'fecha'),
          col('fecha_fin', 'Hasta', 'fecha')
        ]
      },
      {
        titulo: 'Oficios y servicio por miembro',
        filas: (d) => d.por_miembro,
        columnas: [
          col('nombre', 'Miembro'),
          col('oficios', 'Oficios', null, { render: (f) => oficiosTexto(f.oficios) }),
          col('departamentos', 'Departamentos (cargo)', null, { render: (f) => (f.departamentos || []).join('; ') })
        ]
      },
      {
        titulo: 'Departamentos',
        filas: filasDepartamentos,
        columnas: [
          col('departamento', 'Departamento'),
          col('cargo', 'Cargo'),
          col('nombre', 'Miembro'),
          col('oficios', 'Oficios', null, { render: (f) => oficiosTexto(f.oficios) })
        ]
      }
    ]
  },
  calendario: {
    titulo: 'Calendario',
    url: '/calendario',
    modulo: 'calendario',
    descripcion:
      'Cultos (con su programa y funciones pendientes), reuniones y eventos de toda la iglesia y de todos los departamentos. Sin fechas muestra el mes actual.',
    campos: [
      { nombre: 'desde', etiqueta: 'Desde', tipo: 'fecha' },
      { nombre: 'hasta', etiqueta: 'Hasta', tipo: 'fecha' },
      // Todos los departamentos (no solo los propios): el calendario muestra todo de todos
      { nombre: 'departamento', etiqueta: 'Departamento', tipo: 'ref', url: '/calendario/departamentos', textoVacio: 'Todos' },
      {
        nombre: 'tipo',
        etiqueta: 'Tipo',
        tipo: 'opciones',
        textoVacio: 'Todos',
        opciones: [
          { valor: 'evento', etiqueta: 'Evento' },
          { valor: 'reunion', etiqueta: 'Reunión' },
          { valor: 'culto', etiqueta: 'Culto' }
        ]
      }
    ],
    secciones: [
      {
        titulo: 'Resumen',
        datos: [
          dato('Desde', (d) => d.desde, 'fecha'),
          dato('Hasta', (d) => d.hasta, 'fecha'),
          dato('Cultos', (d) => d.cultos, 'numero'),
          dato('Reuniones', (d) => d.reuniones, 'numero'),
          dato('Eventos', (d) => d.eventos, 'numero'),
          dato('Cultos con programa incompleto', (d) => d.cultos_con_programa_incompleto, 'numero')
        ]
      },
      {
        titulo: 'Agenda',
        filas: (d) => d.items,
        columnas: [
          col('fecha_inicio', 'Fecha', 'fechaHora'),
          col('tipo', 'Tipo', null, { render: (f) => ({ culto: 'Culto', reunion: 'Reunión', evento: 'Evento' }[f.tipo] || f.tipo) }),
          col('titulo', 'Actividad', null, { render: (f) => (f.tipo_reunion ? `${f.titulo} (${f.tipo_reunion})` : f.titulo) }),
          col('departamento', 'Departamento'),
          col('lugar', 'Lugar'),
          col('programa', 'Programa', null, { render: (f) => programaTexto(f.programa) }),
          col('funciones_pendientes', 'Falta asignar', null, {
            render: (f) => (f.funciones_pendientes || []).map((x) => FUNCIONES[x] || enumTexto(x)).join(', ')
          })
        ]
      }
    ]
  },
  misAsignaciones: {
    titulo: 'Mis asignaciones',
    url: '/calendario/mis-asignaciones',
    modulo: 'calendario',
    descripcion: 'Cuándo te toca dirigir, predicar, leer o limpiar el templo.',
    campos: [{ nombre: 'desde', etiqueta: 'Desde', tipo: 'fecha' }],
    secciones: [
      {
        titulo: 'Mis asignaciones',
        filas: (d) => d,
        columnas: [
          col('fecha', 'Fecha', null, { render: (f) => (f.funcion === 'limpieza' ? fecha(f.fecha) : fechaHora(f.fecha)) }),
          col('servicio', 'Culto o actividad'),
          col('funcion_etiqueta', 'Función'),
          col('con', 'Con'),
          col('tema', 'Tema'),
          col('texto_biblico', 'Texto bíblico'),
          col('pasaje', 'Pasaje')
        ],
        vacio: 'No tienes asignaciones en este periodo'
      }
    ]
  },
  pastoralResumen: {
    titulo: 'Tablero pastoral',
    url: '/pastoral/resumen',
    modulo: 'tablero',
    secciones: [
      {
        titulo: 'Este mes',
        datos: [
          dato('Mes', (d) => d.periodo),
          dato('Visitas del mes', (d) => d.visitas_del_mes, 'numero'),
          dato('Peticiones de oración activas', (d) => d.peticiones_activas, 'numero'),
          dato('Alertas de inasistencia', (d) => d.alertas_inasistencia, 'numero')
        ]
      },
      {
        titulo: 'Próximas visitas (7 días)',
        filas: (d) => d.proximas_visitas,
        columnas: [col('fecha', 'Fecha', 'fecha'), col('a', 'A quién')],
        vacio: 'No hay visitas programadas esta semana'
      },
      {
        titulo: 'Casos abiertos por prioridad',
        filas: (d) => deMapa(d.casos_abiertos, 'prioridad'),
        columnas: [col('prioridad', 'Prioridad', 'enum'), col('cantidad', 'Casos', 'numero')],
        vacio: 'No hay casos abiertos'
      }
    ]
  },
  alertas: {
    titulo: 'Alertas de inasistencia',
    url: '/pastoral/alertas',
    modulo: 'alertas',
    descripcion: 'Miembros activos que faltaron a los últimos domingos con culto.',
    campos: [{ nombre: 'domingos', etiqueta: 'Domingos', tipo: 'numero', porDefecto: '4' }],
    secciones: [
      { aviso: (d) => d.advertencia },
      {
        titulo: 'Resumen',
        datos: [
          dato('Domingos revisados', (d) => d.domingos, 'numero'),
          dato('Último domingo con culto', (d) => d.ultimo_domingo, 'fecha'),
          dato('Miembros en alerta', (d) => d.total, 'numero')
        ]
      },
      {
        titulo: 'Miembros en alerta',
        filas: (d) => d.alertas,
        columnas: [
          col('nombre', 'Miembro'),
          col('telefono', 'Teléfono'),
          col('domingos_sin_asistir', 'Domingos sin asistir', 'numero'),
          col('ultima_asistencia', 'Última asistencia', 'fecha'),
          col('ultima_visita', 'Última visita', 'fecha'),
          col('caso_abierto', 'Caso abierto', 'enum')
        ],
        vacio: 'Nadie en alerta'
      }
    ]
  },
  inventarioAnual: {
    titulo: 'Inventario anual de bienes',
    url: '/inventario/reporte-anual',
    modulo: 'inventarioAnual',
    campos: [
      anio,
      // Todos (vacío), los bienes de la iglesia (sin departamento) o los de un departamento
      { nombre: 'departamento', etiqueta: 'Departamento', tipo: 'ref', url: '/inventario/reporte-anual/departamentos', textoVacio: 'Todos' }
    ],
    secciones: [
      {
        titulo: 'Totales del año',
        datos: [
          dato('Año', (d) => d.anio),
          dato('Departamento', (d) => d.departamento),
          dato('Bienes', (d) => d.bienes, 'numero'),
          dato('Cantidad al inicio', (d) => d.totales?.cantidad_inicio, 'numero'),
          dato('Entradas', (d) => d.totales?.entradas, 'numero'),
          dato('Bajas', (d) => d.totales?.bajas, 'numero'),
          dato('Cantidad al cierre', (d) => d.totales?.cantidad_cierre, 'numero'),
          dato('Prestadas al cierre', (d) => d.totales?.prestadas_al_cierre, 'numero'),
          dato('Valor al cierre', (d) => d.totales?.valor_cierre, 'moneda')
        ]
      },
      {
        titulo: 'Detalle por bien',
        filas: (d) => d.detalle,
        columnas: [
          col('codigo', 'Código'),
          col('nombre', 'Bien'),
          col('categoria', 'Categoría'),
          col('departamento', 'Departamento'),
          col('ubicacion', 'Ubicación'),
          col('estado_actual', 'Estado', 'enum'),
          col('cantidad_inicio', 'Al inicio', 'numero'),
          col('entradas', 'Entradas', 'numero'),
          col('bajas', 'Bajas', 'numero'),
          col('cantidad_cierre', 'Al cierre', 'numero'),
          col('prestadas_al_cierre', 'Prestadas', 'numero'),
          col('valor_unitario', 'Valor unitario', 'moneda')
        ]
      }
    ]
  },
  finanzasMensual: {
    titulo: 'Reporte financiero mensual',
    url: '/finanzas/reportes/mensual',
    modulo: 'reportesFinancieros',
    descripcion: 'Informe al consistorio.',
    campos: [periodo('periodo', 'Periodo', { requerido: true, porDefecto: periodoActual })],
    secciones: [
      {
        titulo: 'Resultado del mes',
        datos: [
          dato('Periodo', (d) => d.periodo),
          dato('Estado', (d) => (d.cerrado ? 'Cerrado' : 'Abierto')),
          dato('Saldo inicial', (d) => d.saldo_inicial, 'moneda'),
          dato('Ingresos', (d) => d.ingresos?.total, 'moneda'),
          dato('Egresos', (d) => d.egresos?.total, 'moneda'),
          dato('Resultado', (d) => d.resultado, 'moneda'),
          dato('Saldo final', (d) => d.saldo_final, 'moneda')
        ]
      },
      { titulo: 'Ingresos por concepto', filas: (d) => d.ingresos?.detalle, columnas: columnasConcepto },
      { titulo: 'Egresos por concepto', filas: (d) => d.egresos?.detalle, columnas: columnasConcepto },
      {
        titulo: 'Saldos por fondo',
        filas: (d) => d.fondos,
        columnas: [
          col('nombre', 'Fondo'),
          col('saldo_inicial', 'Saldo inicial', 'moneda'),
          col('ingresos', 'Ingresos', 'moneda'),
          col('egresos', 'Egresos', 'moneda'),
          col('transferencias_entrada', 'Transf. recibidas', 'moneda'),
          col('transferencias_salida', 'Transf. enviadas', 'moneda'),
          col('saldo_final', 'Saldo final', 'moneda')
        ]
      }
    ]
  },
  finanzasAnual: {
    titulo: 'Reporte financiero anual',
    url: '/finanzas/reportes/anual',
    modulo: 'reportesFinancieros',
    campos: [anio],
    secciones: [
      {
        titulo: 'Totales del año',
        datos: [
          dato('Año', (d) => d.anio),
          dato('Ingresos', (d) => d.total_ingresos, 'moneda'),
          dato('Egresos', (d) => d.total_egresos, 'moneda'),
          dato('Resultado', (d) => d.resultado, 'moneda')
        ]
      },
      {
        titulo: 'Por mes',
        filas: (d) => d.meses,
        columnas: [
          col('periodo', 'Mes'),
          col('diezmos', 'Diezmos', 'moneda'),
          col('ofrendas', 'Ofrendas', 'moneda'),
          col('otros_ingresos', 'Otros ingresos', 'moneda'),
          col('ingresos', 'Total ingresos', 'moneda'),
          col('egresos', 'Egresos', 'moneda'),
          col('resultado', 'Resultado', 'moneda')
        ]
      }
    ]
  },
  diezmos: {
    titulo: 'Constancias de diezmos',
    url: '/finanzas/reportes/diezmos',
    modulo: 'diezmos',
    campos: [anio, { nombre: 'miembro', etiqueta: 'Miembro', tipo: 'ref', url: '/miembro' }],
    secciones: [
      {
        titulo: 'Totales',
        datos: [
          dato('Año', (d) => d.anio),
          dato('Total de diezmos', (d) => d.total, 'moneda'),
          dato('Anónimos (total)', (d) => d.anonimos?.total, 'moneda'),
          dato('Anónimos (cantidad)', (d) => d.anonimos?.cantidad, 'numero')
        ]
      },
      {
        titulo: 'Por miembro',
        filas: (d) => d.por_miembro,
        columnas: [col('nombre', 'Miembro'), col('doi', 'DNI'), col('cantidad', 'Diezmos', 'numero'), col('total', 'Total', 'moneda')]
      }
    ]
  }
};
