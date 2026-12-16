import PropTypes from 'prop-types';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Autocomplete, CircularProgress, TextField } from '@mui/material';
import cliente, { listarTodo, normalizarListado } from '../../api/cliente';
import { etiqueta } from '../../utils/formato';

// Caché de opciones por URL (catálogos, departamentos...). Se limpia tras guardar cambios.
const cache = new Map();
export const limpiarCacheReferencias = () => cache.clear();

// Objetos ya cargados por _id (p. ej. para filtrar provincias según el departamento elegido)
const objetos = new Map();
export const objetoPorId = (id) => (id ? objetos.get(String(id)) : undefined);
const registrar = (filas) => {
  filas.forEach((o) => o?._id && objetos.set(String(o._id), o));
  return filas;
};

const cargar = (url, params) => {
  const clave = `${url}?${JSON.stringify(params || {})}`;
  if (!cache.has(clave)) {
    const p = listarTodo(url, params).catch((e) => {
      cache.delete(clave);
      throw e;
    });
    cache.set(clave, p);
  }
  return cache.get(clave);
};

/**
 * Un parámetro con arreglo (p. ej. { condicion: ['persona', 'adherente'] }) se pide como una
 * consulta por valor y se juntan los resultados: el backend solo acepta un valor por filtro.
 */
const variantes = (params) => {
  const clave = Object.keys(params || {}).find((k) => Array.isArray(params[k]));
  return clave ? params[clave].map((v) => ({ ...params, [clave]: v })) : [params];
};
const unir = (listas) => {
  const mapa = new Map();
  listas.flat().forEach((o) => o?._id && mapa.set(String(o._id), o));
  return [...mapa.values()];
};
const ordenar = (filas) => filas.sort((a, b) => (etiqueta(a) || '').localeCompare(etiqueta(b) || '', 'es'));

const idDe = (v) => (v && typeof v === 'object' ? v._id : v);

/**
 * Selector de un registro de otra colección. `valor` es el _id (o arreglo de _id si `multiple`).
 * Con `buscar`, consulta la API con ?buscar= mientras se escribe (listados grandes, como /persona).
 */
export default function ReferenciaSelect({
  url,
  params,
  buscar,
  multiple,
  valor,
  semilla,
  onChange,
  etiquetaCampo,
  requerido,
  error,
  ayuda,
  disabled,
  formatear,
  textoVacio
}) {
  const [opciones, setOpciones] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [texto, setTexto] = useState('');
  const textoOpcion = formatear || etiqueta;

  useEffect(() => {
    let activo = true;
    setCargando(true);
    const lotes = variantes(params);
    const peticion = Promise.all(
      lotes.map((p) =>
        buscar
          ? cliente
              .get(url, { params: { ...p, limite: 30, ...(texto ? { buscar: texto } : {}) } })
              .then(({ data }) => normalizarListado(data).filas)
          : cargar(url, p)
      )
    ).then((listas) => (lotes.length > 1 ? ordenar(unir(listas)) : listas[0]));
    const t = setTimeout(() => {
      peticion
        .then((filas) => activo && setOpciones(registrar(filas)))
        .catch(() => activo && setOpciones([]))
        .finally(() => activo && setCargando(false));
    }, buscar ? 300 : 0);
    return () => {
      activo = false;
      clearTimeout(t);
    };
  }, [url, JSON.stringify(params), buscar ? texto : null]);

  // Las opciones incluyen el valor actual (poblado en el registro) aunque no esté en la página cargada
  const todas = useMemo(() => {
    const extra = (Array.isArray(semilla) ? semilla : [semilla]).filter((s) => s && typeof s === 'object');
    const mapa = new Map();
    [...extra, ...opciones].forEach((o) => o?._id && mapa.set(String(o._id), o));
    return [...mapa.values()];
  }, [opciones, semilla]);

  // La selección se conserva como el MISMO objeto mientras no cambie lo elegido (ni su texto): si fuera
  // un arreglo nuevo en cada render (o al terminar de cargar las opciones), el Autocomplete múltiple
  // creería que cambió el valor y borraría lo que se está escribiendo.
  const anterior = useRef(null);
  const claveValor = multiple ? JSON.stringify(valor || []) : valor;
  const seleccion = useMemo(() => {
    const buscarOpcion = (id) => todas.find((o) => String(o._id) === String(id)) || (id ? { _id: id } : null);
    const nueva = multiple ? (valor || []).map(buscarOpcion).filter(Boolean) : buscarOpcion(valor);
    const firma = (sel) => JSON.stringify((multiple ? sel : [sel]).map((o) => (o ? [String(o._id), textoOpcion(o)] : null)));
    if (anterior.current && firma(anterior.current.sel) === firma(nueva)) return anterior.current.sel;
    anterior.current = { sel: nueva };
    return nueva;
  }, [claveValor, todas, multiple]);

  return (
    <Autocomplete
      multiple={multiple}
      disabled={disabled}
      options={todas}
      value={seleccion}
      loading={cargando}
      filterOptions={buscar ? (x) => x : undefined}
      getOptionLabel={(o) => textoOpcion(o) || ''}
      isOptionEqualToValue={(o, v) => String(o._id) === String(v._id)}
      onInputChange={(_, v, motivo) => buscar && motivo === 'input' && setTexto(v)}
      onChange={(_, v) => onChange(multiple ? v.map(idDe) : idDe(v) ?? '')}
      noOptionsText={buscar && !texto ? 'Escribe para buscar' : 'Sin resultados'}
      renderInput={(p) => (
        <TextField
          {...p}
          label={etiquetaCampo}
          // textoVacio: qué significa no elegir nada (p. ej. "Todos" en un filtro)
          placeholder={textoVacio}
          InputLabelProps={textoVacio ? { ...p.InputLabelProps, shrink: true } : p.InputLabelProps}
          required={requerido}
          error={Boolean(error)}
          helperText={error || ayuda}
          InputProps={{
            ...p.InputProps,
            endAdornment: (
              <>
                {cargando ? <CircularProgress color="inherit" size={18} /> : null}
                {p.InputProps.endAdornment}
              </>
            )
          }}
        />
      )}
    />
  );
}

ReferenciaSelect.propTypes = {
  url: PropTypes.string.isRequired,
  params: PropTypes.object,
  buscar: PropTypes.bool,
  multiple: PropTypes.bool,
  valor: PropTypes.any,
  semilla: PropTypes.any,
  onChange: PropTypes.func.isRequired,
  etiquetaCampo: PropTypes.string,
  requerido: PropTypes.bool,
  error: PropTypes.string,
  ayuda: PropTypes.string,
  disabled: PropTypes.bool,
  formatear: PropTypes.func,
  textoVacio: PropTypes.string
};
