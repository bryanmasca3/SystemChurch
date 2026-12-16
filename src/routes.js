import { Navigate, useLocation, useRoutes } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Box, CircularProgress } from '@mui/material';
// layouts
import DashboardLayout from './layouts/dashboard';
import LogoOnlyLayout from './layouts/LogoOnlyLayout';
// páginas
import Login from './pages/Login';
import Inicio from './pages/Inicio';
import Recurso from './pages/Recurso';
import Consulta from './pages/Consulta';
import CambiarContrasena from './pages/CambiarContrasena';
import MisPermisos from './pages/MisPermisos';
import TomarAsistencia from './pages/TomarAsistencia';
import NotFound from './pages/Page404';
import { useAuth } from './contexts/AuthContext';

// ----------------------------------------------------------------------

/** Exige sesión; en el primer ingreso obliga a cambiar la contraseña. */
function RequiereSesion({ children }) {
  const { usuario, cargando } = useAuth();
  const { pathname } = useLocation();
  if (cargando) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  if (!usuario) return <Navigate to="/login" replace />;
  if (usuario.login_inicial && pathname !== '/dashboard/contrasena') return <Navigate to="/dashboard/contrasena" replace />;
  return children;
}

RequiereSesion.propTypes = { children: PropTypes.node };

function SoloInvitado({ children }) {
  const { usuario, cargando } = useAuth();
  if (!cargando && usuario) return <Navigate to="/dashboard/inicio" replace />;
  return children;
}

SoloInvitado.propTypes = { children: PropTypes.node };

export default function Router() {
  return useRoutes([
    {
      path: '/dashboard',
      element: (
        <RequiereSesion>
          <DashboardLayout />
        </RequiereSesion>
      ),
      children: [
        { index: true, element: <Navigate to="/dashboard/inicio" replace /> },
        { path: 'inicio', element: <Inicio /> },
        { path: 'r/:clave', element: <Recurso /> },
        { path: 'c/:clave', element: <Consulta /> },
        { path: 'contrasena', element: <CambiarContrasena /> },
        { path: 'permisos', element: <MisPermisos /> },
        { path: 'asistencia', element: <TomarAsistencia /> },
        { path: '*', element: <NotFound /> }
      ]
    },
    // Login centrado, sin el encabezado de LogoOnlyLayout
    {
      path: '/login',
      element: (
        <SoloInvitado>
          <Login />
        </SoloInvitado>
      )
    },
    {
      path: '/',
      element: <LogoOnlyLayout />,
      children: [
        { path: '404', element: <NotFound /> },
        { index: true, element: <Navigate to="/dashboard/inicio" replace /> },
        { path: '*', element: <Navigate to="/404" /> }
      ]
    },
    { path: '*', element: <Navigate to="/404" replace /> }
  ]);
}
