import PropTypes from 'prop-types';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import cliente, { alExpirarSesion, guardarToken, obtenerToken } from '../api/cliente';

const AuthContext = createContext(null);

/**
 * Sesión del usuario. El backend devuelve en /login y /login/perfil:
 * { _id, nombre, correo, rol, miembro, oficios, login_inicial, permisos: { modulo: { leer, escribir } } }
 * donde leer/escribir son true, false o "departamento" (solo lo de su departamento).
 */
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(Boolean(obtenerToken()));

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
