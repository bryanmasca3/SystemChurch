import axios from 'axios';

// URL base de la API (backend: /api/v1). Configurable con REACT_APP_API_URL en .env
export const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:9000/api/v1';

const CLAVE_TOKEN = 'iep_token';

export const obtenerToken = () => localStorage.getItem(CLAVE_TOKEN);
export const guardarToken = (token) =>
  token ? localStorage.setItem(CLAVE_TOKEN, token) : localStorage.removeItem(CLAVE_TOKEN);

const cliente = axios.create({ baseURL: API_URL });

cliente.interceptors.request.use((config) => {
  const token = obtenerToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Un 401 (token vencido, usuario desactivado) cierra la sesión
let alExpirar = () => {};
export const alExpirarSesion = (fn) => {
  alExpirar = fn;
};

cliente.interceptors.response.use(
  (res) => res,
  (error) => {
    const esLogin = error.config?.url === '/login';
    if (error.response?.status === 401 && !esLogin) {
      guardarToken(null);
      alExpirar();
    }
    return Promise.reject(error);
  }
);

/**
 * Mensaje legible de un error del backend: { statusCode, error, message, data }.
 * `data` puede traer el detalle de validación [{ campo, mensaje }].
 */
export const mensajeError = (error) => {
  const r = error?.response?.data;
  if (!r) return error?.message || 'No se pudo conectar con el servidor';
  if (Array.isArray(r.data) && r.data.length) {
    return r.data.map((d) => (d.campo ? `${d.campo}: ${d.mensaje}` : d.mensaje || String(d))).join(' · ');
  }
  return r.message || r.error || 'Error inesperado';
};

/** Normaliza un listado: arreglo directo o { data, meta } paginado. */
export const normalizarListado = (respuesta) => {
  if (Array.isArray(respuesta)) return { filas: respuesta, meta: null };
  if (respuesta && Array.isArray(respuesta.data)) return { filas: respuesta.data, meta: respuesta.meta || null };
  return { filas: [], meta: null };
};

/** Trae todas las páginas de un listado paginado (para selectores). Máximo 10 páginas de 100. */
export const listarTodo = async (url, params = {}) => {
  const { data } = await cliente.get(url, { params: { ...params, limite: 100, pagina: 1 } });
  const { filas, meta } = normalizarListado(data);
  if (!meta || meta.paginas <= 1) return filas;
  const resto = await Promise.all(
    Array.from({ length: Math.min(meta.paginas, 10) - 1 }, (_, i) =>
      cliente.get(url, { params: { ...params, limite: 100, pagina: i + 2 } })
    )
  );
  return filas.concat(...resto.map((r) => normalizarListado(r.data).filas));
};

export default cliente;
