import PropTypes from 'prop-types';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack } from '@mui/material';
import cliente, { mensajeError, normalizarListado } from '../../api/cliente';
import { useAuth } from '../../contexts/AuthContext';
import { etiqueta, leerRuta } from '../../utils/formato';
import TablaDatos from './TablaDatos';
import FormularioDialog from './FormularioDialog';
import Confirmar from './Confirmar';

/**
 * Lista anidada de un registro (integrantes de un departamento, asistentes de una reunión,
 * historial de un miembro...). Config:
 *  - ruta(registro): endpoint GET (lista) y POST (agregar)
 *  - desdeRegistro: en vez de GET a `ruta`, lee este campo del registro padre (GET urlPadre/:id)
 *  - columnas, campos (agregar), editar: { campos, ruta(registro, fila) } (PUT)
 *  - eliminar(registro, fila): endpoint DELETE; puedeEliminar(fila)
 *  - modulo: permiso de escritura (por defecto, el del recurso); puedeEscribir(registro): además, por registro
 */
export default function SubListaDialog({ config, registro, urlPadre, moduloPadre, onCerrar }) {
  const { puede } = useAuth();
  const [filas, setFilas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null); // { modo, fila }
  const [borrar, setBorrar] = useState(null);

  // puedeEscribir(registro): restringe más por registro (p. ej. la asistencia de un culto, solo quien la lleva)
  const escribe = puede(config.modulo || moduloPadre, 'escribir') && (!config.puedeEscribir || config.puedeEscribir(registro));
  const base = config.ruta(registro);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      if (config.desdeRegistro) {
        const { data } = await cliente.get(`${urlPadre}/${registro._id}`);
        setFilas(leerRuta(data, config.desdeRegistro) || []);
      } else {
        const params = typeof config.params === 'function' ? config.params(registro) : config.params;
        const { data } = await cliente.get(base, { params });
        setFilas(normalizarListado(data).filas);
      }
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setCargando(false);
    }
  }, [base, config, registro, urlPadre]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const acciones = [];
  if (escribe && config.editar) {
    acciones.push({ etiqueta: 'Editar', onClick: (fila) => setForm({ modo: 'editar', fila }) });
  }
  if (escribe && config.eliminar) {
    acciones.push({
      etiqueta: config.textoEliminar || 'Quitar',
      peligro: true,
      visible: config.puedeEliminar,
      onClick: (fila) => setBorrar(fila)
    });
  }

  return (
    <Dialog open onClose={onCerrar} fullWidth maxWidth="lg">
      <DialogTitle>
        {config.titulo} — {etiqueta(registro)}
      </DialogTitle>
      <DialogContent dividers>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {config.ayuda && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {config.ayuda}
          </Alert>
        )}
        <TablaDatos columnas={config.columnas} filas={filas} acciones={acciones} cargando={cargando} />
      </DialogContent>
      <DialogActions>
        <Stack direction="row" spacing={1} sx={{ flexGrow: 1, pl: 2 }}>
          {escribe && config.campos && (
            <Button variant="contained" onClick={() => setForm({ modo: 'crear' })}>
              {config.textoAgregar || 'Agregar'}
            </Button>
          )}
        </Stack>
        <Button color="inherit" onClick={onCerrar}>
          Cerrar
        </Button>
      </DialogActions>

      {form && (
        <FormularioDialog
          abierto
          modo={form.modo}
          titulo={form.modo === 'editar' ? `Editar — ${config.titulo}` : config.textoAgregar || `Agregar — ${config.titulo}`}
          campos={form.modo === 'editar' ? config.editar.campos : config.campos}
          registro={form.fila}
          transformar={config.transformar ? (b, v, m) => config.transformar(b, v, m, registro) : undefined}
          onCerrar={(ok) => {
            setForm(null);
            if (ok) cargar();
          }}
          onEnviar={(body) =>
            form.modo === 'editar'
              ? cliente.put(config.editar.ruta(registro, form.fila), body)
              : cliente.post(config.rutaCrear ? config.rutaCrear(registro) : base, body)
          }
        />
      )}

      <Confirmar
        abierto={Boolean(borrar)}
        titulo="¿Quitar este registro?"
        onCerrar={() => setBorrar(null)}
        onConfirmar={async () => {
          await cliente.delete(config.eliminar(registro, borrar));
          setBorrar(null);
          cargar();
        }}
      />
    </Dialog>
  );
}

SubListaDialog.propTypes = {
  config: PropTypes.object.isRequired,
  registro: PropTypes.object.isRequired,
  urlPadre: PropTypes.string.isRequired,
  moduloPadre: PropTypes.string,
  onCerrar: PropTypes.func.isRequired
};
