/**
 * Consultas y reportes de solo lectura de la API. ConsultaPage arma un formulario con `campos`
 * (se envían tal cual como query) y muestra la respuesta con ResultadoVista.
 * Sin `campos` obligatorios, la consulta se ejecuta al abrir la página.
 */
import { enumTexto, etiqueta } from '../utils/formato';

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

export const CONSULTAS = {
  padron: {
    titulo: 'Padrón de miembros',
    url: '/membresia/padron',
    modulo: 'membresia',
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
  crecimiento: {
    titulo: 'Crecimiento y decrecimiento',
    url: '/membresia/crecimiento',
    modulo: 'membresia',
    campos: [periodo('desde', 'Desde'), periodo('hasta', 'Hasta')],
    secciones: [
      {
        titulo: 'Variación del periodo',
        datos: [
          dato('Desde', (d) => d.desde),
          dato('Hasta', (d) => d.hasta),
          dato('Variación de miembros activos', (d) => d.variacion?.miembros_activos, 'numero'),
          dato('Variación (%)', (d) => d.variacion?.pct, 'numero'),
          dato('Altas', (d) => d.variacion?.altas, 'numero'),
          dato('Bajas', (d) => d.variacion?.bajas, 'numero')
        ]
      },
      {
        titulo: 'Por mes',
        filas: (d) => d.meses,
        columnas: [
          col('periodo', 'Mes'),
          col('miembros_activos', 'Miembros activos', 'numero'),
          col('altas', 'Altas', 'numero'),
          col('bajas', 'Bajas', 'numero'),
          col('neto', 'Neto', 'numero'),
          col('domingos', 'Domingos con culto', 'numero'),
          col('asistencia_promedio_dominical', 'Asistencia promedio', 'numero')
        ]
      }
    ]
  },
  resumenMembresia: {
    titulo: 'Resumen anual de membresía',
    url: '/membresia/resumen',
    modulo: 'membresia',
    campos: [anio],
    secciones: [
      {
        titulo: 'Movimientos de membresía del año',
        filas: (d) => deMapa(d.eventos, 'evento'),
        columnas: [col('evento', 'Evento', 'enum'), col('cantidad', 'Cantidad', 'numero')],
        vacio: 'Sin movimientos en el año'
      },
      {
        titulo: 'Miembros por estado (actual)',
        filas: (d) => d.miembros_por_estado,
        columnas: [col('estado', 'Estado'), col('cantidad', 'Cantidad', 'numero')]
      }
    ]
  },
  dones: {
    titulo: 'Dones, capacidades y profesiones',
    url: '/persona/dones',
    modulo: 'personas',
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
    modulo: 'oficiales',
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
    descripcion: 'Cultos (con su programa y funciones pendientes) y eventos.',
    campos: [
      { nombre: 'desde', etiqueta: 'Desde', tipo: 'fecha' },
      { nombre: 'hasta', etiqueta: 'Hasta', tipo: 'fecha' },
      { nombre: 'departamento', etiqueta: 'Departamento', tipo: 'ref', url: '/departamento' }
    ],
    secciones: [
      {
        titulo: 'Resumen',
        datos: [
          dato('Desde', (d) => d.desde, 'fecha'),
          dato('Hasta', (d) => d.hasta, 'fecha'),
          dato('Cultos', (d) => d.cultos, 'numero'),
          dato('Eventos', (d) => d.eventos, 'numero'),
          dato('Cultos con programa incompleto', (d) => d.cultos_con_programa_incompleto, 'numero')
        ]
      },
      {
        titulo: 'Agenda',
        filas: (d) => d.items,
        columnas: [
          col('fecha_inicio', 'Fecha', 'fechaHora'),
          col('tipo', 'Tipo', 'enum'),
          col('titulo', 'Actividad'),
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
    descripcion: 'Cuándo te toca dirigir, predicar o leer.',
    campos: [{ nombre: 'desde', etiqueta: 'Desde', tipo: 'fecha' }],
    secciones: [
      {
        titulo: 'Mis asignaciones',
        filas: (d) => d,
        columnas: [
          col('fecha', 'Fecha', 'fechaHora'),
          col('servicio', 'Culto'),
          col('funcion_etiqueta', 'Función'),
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
    modulo: 'visitas',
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
    modulo: 'visitas',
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
  inventarioResumen: {
    titulo: 'Resumen de inventario',
    url: '/inventario/resumen',
    modulo: 'inventario',
    secciones: [
      {
        titulo: 'Totales',
        datos: [
          dato('Bienes', (d) => d.bienes, 'numero'),
          dato('Unidades', (d) => d.unidades, 'numero'),
          dato('Unidades prestadas', (d) => d.prestadas, 'numero'),
          dato('Valor total', (d) => d.valor_total, 'moneda'),
          dato('En mal estado', (d) => d.en_mal_estado, 'numero'),
          dato('Préstamos vencidos', (d) => d.prestamos_vencidos, 'numero')
        ]
      },
      {
        titulo: 'Por categoría',
        filas: (d) => d.por_categoria,
        columnas: [col('categoria', 'Categoría'), col('bienes', 'Bienes', 'numero'), col('unidades', 'Unidades', 'numero')]
      }
    ]
  },
  inventarioAnual: {
    titulo: 'Inventario anual de bienes',
    url: '/inventario/reporte-anual',
    modulo: 'inventario',
    campos: [anio],
    secciones: [
      {
        titulo: 'Totales del año',
        datos: [
          dato('Año', (d) => d.anio),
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
    modulo: 'finanzas',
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
    modulo: 'finanzas',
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
