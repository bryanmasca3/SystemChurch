import PropTypes from 'prop-types';
import { useCallback, useEffect, useState } from 'react';
import { Icon } from '@iconify/react';
import plusFill from '@iconify/icons-eva/plus-fill';
import printerFill from '@iconify/icons-eva/printer-fill';
import downloadFill from '@iconify/icons-eva/download-fill';
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Stack,
  TablePagination,
  Typography
} from '@mui/material';
import Page from '../Page';
import cliente, { listarTodo, mensajeError, normalizarListado } from '../../api/cliente';
import { useAuth } from '../../contexts/AuthContext';
import { etiqueta } from '../../utils/formato';
import TablaDatos from './TablaDatos';
import FormularioDialog from './FormularioDialog';
import SubListaDialog from './SubListaDialog';
import Confirmar from './Confirmar';
import Campo from './Campo';
import ResultadoVista from './ResultadoVista';
import exportarExcel from '../../utils/exportarExcel';
import { htmlTabla, imprimirHtml } from '../../utils/imprimir';
import { filtrosAplicados } from '../../utils/filtrosTexto';

const parametrosFiltro = (valores) =>
  Object.fromEntries(Object.entries(valores).filter(([, v]) => v !== '' && v != null && !(Array.isArray(v) && !v.length)));

/**
 * Página CRUD genérica para un recurso de la API (ver src/config/recursos.js).
 * Lista (paginada o no), filtra, crea, edita, elimina, ejecuta acciones por fila
 * (anular, restaurar...) y abre listas anidadas (integrantes, asistentes...).
 */
export default function RecursoPage({ config }) {
  const { puede } = useAuth();
  const {
    titulo,
    url,
    modulo,
    paginado,
    columnas,
    campos = [],
    camposEditar,
    filtros = [],
    idCampo = '_id',
    acciones = [],
    accionesGlobales = [],
    sublistas = [],
    descripcion,
    paramsFijos,
    // true = botones "Exportar a Excel" e "Imprimir / PDF" (de todos los registros que cumplen los filtros)
    exportar
  } = config;

  const [filas, setFilas] = useState([]);
  const [meta, setMeta] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [pagina, setPagina] = useState(0);
  const [limite, setLimite] = useState(20);
  const [valoresFiltro, setValoresFiltro] = useState(() =>
    Object.fromEntries(filtros.map((f) => [f.nombre, f.porDefecto ?? '']))
  );
  const [filtroAplicado, setFiltroAplicado] = useState(valoresFiltro);
  const [form, setForm] = useState(null); // { modo, registro }
  const [accion, setAccion] = useState(null); // { def, registro }
  const [sublista, setSublista] = useState(null); // { def, registro }
  const [exportando, setExportando] = useState(''); // 'excel' | 'pdf' | ''
  const [borrar, setBorrar] = useState(null);
  const [detalle, setDetalle] = useState(null);

  // Etiquetas en español para "Ver detalle": las de las columnas y los campos de esta pantalla
  const etiquetasDetalle = Object.fromEntries(
    [...columnas.map((c) => [c.campo, c.etiqueta]), ...[...campos, ...(camposEditar || [])].map((c) => [c.nombre, c.etiqueta])].filter(
      ([k, e]) => k && e && !k.startsWith('_')
    )
  );

  const escribe = puede(modulo, 'escribir');
  const puedeCrear = escribe && config.crear !== false && campos.length > 0;
  const puedeEditar = escribe && config.editar !== false && (camposEditar || campos).length > 0;
  // Eliminar: solo el administrador (los demás corrigen editando o anulando)
  const puedeEliminar = puede(modulo, 'eliminar') && config.eliminar !== false;

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const params = { ...paramsFijos, ...parametrosFiltro(filtroAplicado), ...(paginado ? { pagina: pagina + 1, limite } : {}) };
      const { data } = await cliente.get(url, { params });
      const r = normalizarListado(data);
      setFilas(r.filas);
      setMeta(r.meta);
    } catch (e) {
      setError(mensajeError(e));
      setFilas([]);
    } finally {
      setCargando(false);
    }
  }, [url, paramsFijos, paginado, pagina, limite, filtroAplicado]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const idDe = (fila) => fila[idCampo];
  const permitido = (def) => puede(def.modulo || modulo, def.permiso || 'escribir');

  const accionesFila = [
    { etiqueta: 'Ver detalle', onClick: (fila) => setDetalle(fila) },
    ...sublistas
      .filter((s) => puede(s.moduloLectura || s.modulo || modulo, 'leer'))
      .map((s) => ({ etiqueta: s.titulo, visible: s.visible, onClick: (fila) => setSublista({ def: s, registro: fila }) })),
    ...(puedeEditar
      ? [{ etiqueta: 'Editar', visible: config.puedeEditarFila, onClick: (fila) => setForm({ modo: 'editar', registro: fila }) }]
      : []),
    ...acciones
      .filter(permitido)
      .map((a) => ({
        etiqueta: a.etiqueta,
        peligro: a.peligro,
        visible: a.visible,
        onClick: (fila) => {
          // `ejecutar`: acción que se resuelve en el navegador, sin llamar a la API (p. ej. imprimir)
          if (a.ejecutar) return a.ejecutar(fila);
          return a.sinConfirmar
            ? ejecutarAccion(a, fila).catch((e) => setError(mensajeError(e)))
            : setAccion({ def: a, registro: fila });
        }
      })),
    ...(puedeEliminar ? [{ etiqueta: 'Eliminar', peligro: true, onClick: (fila) => setBorrar(fila) }] : [])
  ];

  /** Todos los registros con los filtros aplicados (no solo la página visible). */
  const exportarComo = async (formato) => {
    setExportando(formato);
    setError('');
    try {
      const todas = await listarTodo(url, { ...paramsFijos, ...parametrosFiltro(filtroAplicado) });
      const filtrosTexto = filtrosAplicados(filtros, filtroAplicado);
      if (formato === 'excel') {
        await exportarExcel({ titulo, secciones: [{ titulo, filas: (d) => d, columnas }], datos: todas, filtros: filtrosTexto });
      } else {
        imprimirHtml(htmlTabla({ titulo, columnas, filas: todas, filtros: filtrosTexto }));
      }
    } catch (e) {
      setError(`No se pudo exportar: ${mensajeError(e)}`);
    } finally {
      setExportando('');
    }
  };

  const ejecutarAccion = async (def, registro, body) => {
    const metodo = def.metodo || 'post';
    // `ruta` puede depender del formulario (p. ej. la persona elegida) y `cuerpo` ajusta lo que se envía
    const ruta = def.ruta(registro, body);
    const cuerpo = def.cuerpo ? def.cuerpo(body) : body;
    const { data } = metodo === 'get' ? await cliente.get(ruta, { params: cuerpo }) : await cliente[metodo](ruta, cuerpo);
    if (def.mostrarResultado) setDetalle(data);
    if (metodo !== 'get') cargar();
  };

  return (
    <Page title={`${titulo} | IEP`}>
      <Container maxWidth="xl">
        <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'flex-start' }} justifyContent="space-between" spacing={2} mb={3}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h4">{titulo}</Typography>
            {descripcion && (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {descripcion}
              </Typography>
            )}
          </Box>
          {/* gap (no spacing): al pasar a otra fila, los botones quedan alineados a la derecha */}
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 1,
              justifyContent: { md: 'flex-end' },
              flexShrink: 0,
              maxWidth: { md: '55%' }
            }}
          >
            {exportar && (
              <>
                <Button
                  variant="outlined"
                  startIcon={exportando === 'excel' ? <CircularProgress size={16} /> : <Icon icon={downloadFill} />}
                  onClick={() => exportarComo('excel')}
                  disabled={Boolean(exportando) || cargando}
                >
                  Exportar a Excel
                </Button>
                <Button
                  variant="outlined"
                  startIcon={exportando === 'pdf' ? <CircularProgress size={16} /> : <Icon icon={printerFill} />}
                  onClick={() => exportarComo('pdf')}
                  disabled={Boolean(exportando) || cargando}
                >
                  Imprimir / PDF
                </Button>
              </>
            )}
            {accionesGlobales.filter(permitido).map((a) => (
              <Button
                key={a.etiqueta}
                variant="outlined"
                onClick={() =>
                  a.sinConfirmar
                    ? ejecutarAccion(a, null).catch((e) => setError(mensajeError(e)))
                    : setAccion({ def: a, registro: null })
                }
              >
                {a.etiqueta}
              </Button>
            ))}
            {puedeCrear && (
              <Button variant="contained" startIcon={<Icon icon={plusFill} />} onClick={() => setForm({ modo: 'crear', registro: null })}>
                Nuevo
              </Button>
            )}
          </Box>
        </Stack>

        {filtros.length > 0 && (
          <Card sx={{ p: 2, mb: 2 }}>
            <Grid container spacing={2} alignItems="center">
              {filtros.map((f) => (
                <Grid item xs={12} sm={6} md={3} key={f.nombre}>
                  <Campo
                    campo={f}
                    valor={valoresFiltro[f.nombre]}
                    onChange={(v) => setValoresFiltro((p) => ({ ...p, [f.nombre]: v }))}
                  />
                </Grid>
              ))}
              <Grid item xs={12} sm={6} md={3}>
                <Stack direction="row" spacing={1}>
                  <Button
                    variant="contained"
                    onClick={() => {
                      setPagina(0);
                      setFiltroAplicado(valoresFiltro);
                    }}
                  >
                    Filtrar
                  </Button>
                  <Button
                    color="inherit"
                    onClick={() => {
                      const vacio = Object.fromEntries(filtros.map((f) => [f.nombre, f.porDefecto ?? '']));
                      setValoresFiltro(vacio);
                      setFiltroAplicado(vacio);
                      setPagina(0);
                    }}
                  >
                    Limpiar
                  </Button>
                </Stack>
              </Grid>
            </Grid>
          </Card>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Card>
          <TablaDatos columnas={columnas} filas={filas} acciones={accionesFila} cargando={cargando} />
          {meta && (
            <TablePagination
              component="div"
              count={meta.total}
              page={pagina}
              rowsPerPage={limite}
              rowsPerPageOptions={[10, 20, 50, 100]}
              labelRowsPerPage="Filas por página"
              labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
              onPageChange={(_, p) => setPagina(p)}
              onRowsPerPageChange={(e) => {
                setLimite(Number(e.target.value));
                setPagina(0);
              }}
            />
          )}
        </Card>
      </Container>

      {form && (
        <FormularioDialog
          abierto
          modo={form.modo}
          titulo={form.modo === 'editar' ? `Editar — ${etiqueta(form.registro)}` : `Nuevo — ${config.singular || titulo}`}
          campos={form.modo === 'editar' ? camposEditar || campos : campos}
          registro={form.registro}
          transformar={config.transformar}
          onCerrar={(ok) => {
            setForm(null);
            if (ok) cargar();
          }}
          onEnviar={(body) =>
            form.modo === 'editar' ? cliente.put(`${url}/${idDe(form.registro)}`, body) : cliente.post(url, body)
          }
        />
      )}

      {accion && accion.def.campos && (
        <FormularioDialog
          abierto
          modo="accion"
          titulo={accion.registro ? `${accion.def.etiqueta} — ${etiqueta(accion.registro)}` : accion.def.etiqueta}
          descripcion={accion.def.descripcion}
          campos={accion.def.campos}
          transformar={accion.def.transformar}
          textoEnviar={accion.def.textoEnviar || accion.def.etiqueta}
          onCerrar={() => setAccion(null)}
          onEnviar={(body) => ejecutarAccion(accion.def, accion.registro, body)}
        />
      )}

      <Confirmar
        abierto={Boolean(accion && !accion.def.campos && !accion.def.sinConfirmar)}
        titulo={accion ? `${accion.def.etiqueta}?` : ''}
        mensaje={accion?.def.confirmar}
        textoConfirmar={accion?.def.etiqueta}
        onCerrar={() => setAccion(null)}
        onConfirmar={async () => {
          await ejecutarAccion(accion.def, accion.registro, undefined);
          setAccion(null);
        }}
      />

      <Confirmar
        abierto={Boolean(borrar)}
        titulo={`¿Eliminar ${borrar ? etiqueta(borrar) : ''}?`}
        textoConfirmar="Eliminar"
        onCerrar={() => setBorrar(null)}
        onConfirmar={async () => {
          await cliente.delete(`${url}/${idDe(borrar)}`);
          setBorrar(null);
          cargar();
        }}
      />

      {sublista && (
        <SubListaDialog
          config={sublista.def}
          registro={sublista.registro}
          urlPadre={url}
          moduloPadre={modulo}
          onCerrar={() => {
            setSublista(null);
            if (sublista.def.recargarAlCerrar) cargar();
          }}
        />
      )}

      <Dialog open={Boolean(detalle)} onClose={() => setDetalle(null)} fullWidth maxWidth="lg">
        <DialogTitle>{detalle ? etiqueta(detalle) || 'Detalle' : ''}</DialogTitle>
        <DialogContent dividers>
          <ResultadoVista datos={detalle} etiquetas={etiquetasDetalle} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetalle(null)}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </Page>
  );
}

RecursoPage.propTypes = { config: PropTypes.object.isRequired };
