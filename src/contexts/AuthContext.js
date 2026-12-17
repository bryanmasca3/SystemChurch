import PropTypes from 'prop-types';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import cliente, { alExpirarSesion, guardarToken, obtenerToken } from '../api/cliente';
import { limpiarCacheReferencias } from '../components/crud/ReferenciaSelect';

const AuthContext = createContext(null);

// Usuario de la sesión, para la configuración (recursos.js) que no es un componente React
let usuarioActual = null;

/**
 * Dónde puede escribir el usuario en el módulo: null si en toda la iglesia; si no,
 * { departamentos: [ids], iglesia } (iglesia = también lo que no tiene departamento, como los fondos
 * de la iglesia para el tesorero del consistorio).
 */
export const alcanceDeEscritura = (modulo) => {
  const permiso = usuarioActual?.permisos?.[modulo];
  return permiso?.escribir === 'departamento'
    ? { departamentos: permiso.departamentos || [], iglesia: Boolean(permiso.iglesia) }
    : null;
};

/** ¿Puede el usuario de la sesión? (para la configuración, fuera de los componentes) */
export const puedeEnSesion = (modulo, accion = 'leer') => Boolean(usuarioActual?.permisos?.[modulo]?.[accion]);

/** ¿Puede ver en este departamento? (en toda la iglesia, o es uno de los que ve) */
export const leeEnDepartamento = (modulo, departamento) => {
  const permiso = usuarioActual?.permisos?.[modulo];
  if (!permiso?.leer) return false;
  if (permiso.leer === true) return true;
  return [...(permiso.departamentos_leer || []), ...(permiso.departamentos || [])].includes(String(departamento));
};

/** ¿Puede escribir en este departamento? (en toda la iglesia, o es uno de los suyos) */
export const escribeEnDepartamento = (modulo, departamento) => {
  if (!puedeEnSesion(modulo, 'escribir')) return false;
  const alcance = alcanceDeEscritura(modulo);
  return !alcance || alcance.departamentos.includes(String(departamento));
};

/**
 * Sesión del usuario. El backend devuelve en /login y /login/perfil:
 * { _id, nombre, correo, rol, miembro, oficios, login_inicial, permisos: { modulo: { leer, escribir } } }
 * donde leer/escribir son true, false o "departamento" (solo lo de sus departamentos); con
 * "departamento" llegan también `departamentos` (sus ids) e `iglesia` (lo que no tiene departamento).
 * eliminar: solo el administrador.
 */
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(Boolean(obtenerToken()));
  usuarioActual = usuario;

  // Las opciones de los selectores dependen del usuario (cada uno ve solo sus departamentos):
  // al cambiar de sesión no deben quedar las del usuario anterior
  const idUsuario = usuario?._id;
  useEffect(() => {
    limpiarCacheReferencias();
  }, [idUsuario]);

  const cerrarSesion = useCallback(() => {
    guardarToken(null);
    setUsuario(null);
  }, []);

  useEffect(() => {
    alExpirarSesion(() => setUsuario(null));
    if (!obtenerToken()) return;
    cliente
      .get('/login/perfil')
      .then(({ data }) => setUsuario(data))
      .catch(() => cerrarSesion())
      .finally(() => setCargando(false));
  }, [cerrarSesion]);

  const iniciarSesion = async (correo, contrasena) => {
    const { data } = await cliente.post('/login', { correo, contrasena });
    guardarToken(data.token);
    setUsuario(data.user);
    return data.user;
  };

  const cambiarContrasena = async (nuevaContrasena) => {
    const { data } = await cliente.post('/login/actualizar-contrasena', { nuevaContrasena });
    guardarToken(data.token);
    setUsuario(data.user);
  };

  /** ¿Puede el usuario `accion` ("leer" | "escribir") en el módulo de permisos? */
  const puede = useCallback(
    (modulo, accion = 'leer') => {
      if (!usuario || !modulo) return Boolean(usuario);
      return Boolean(usuario.permisos?.[modulo]?.[accion]);
    },
    [usuario]
  );

  const valor = useMemo(
    () => ({ usuario, cargando, iniciarSesion, cerrarSesion, cambiarContrasena, puede }),
    [usuario, cargando, puede, cerrarSesion]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

AuthProvider.propTypes = { children: PropTypes.node };

export const useAuth = () => useContext(AuthContext);
