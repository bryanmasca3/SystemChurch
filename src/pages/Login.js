import PropTypes from 'prop-types';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import eyeFill from '@iconify/icons-eva/eye-fill';
import eyeOffFill from '@iconify/icons-eva/eye-off-fill';
import { Alert, Box, Card, IconButton, InputAdornment, Stack, TextField, Typography } from '@mui/material';
import { LoadingButton } from '@mui/lab';
import Page from '../components/Page';
import { LOGO_URL } from '../components/Logo';
import { useAuth } from '../contexts/AuthContext';
import { mensajeError } from '../api/cliente';
import IGLESIA from '../config/iglesia';

// Versión mostrada bajo el formulario (REACT_APP_VERSION en .env)
const VERSION = process.env.REACT_APP_VERSION || '1.0';

// Etiqueta encima del campo (como en el diseño de referencia)
function Etiqueta({ children }) {
  return (
    <Typography variant="caption" component="label" sx={{ fontWeight: 600, color: 'text.primary', mb: 0.75, display: 'block' }}>
      {children}
    </Typography>
  );
}

Etiqueta.propTypes = { children: PropTypes.node };

export default function Login() {
  const { iniciarSesion } = useAuth();
  const navigate = useNavigate();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [ver, setVer] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const usuario = await iniciarSesion(correo.trim(), contrasena);
      navigate(usuario.login_inicial ? '/dashboard/contrasena' : '/dashboard/inicio', { replace: true });
    } catch (err) {
      // 401 credenciales · 429 demasiados intentos (límite por IP y correo)
      setError(mensajeError(err));
      setEnviando(false);
    }
  };

  return (
    <Page title={`Iniciar sesión | ${IGLESIA.nombre} ${IGLESIA.sede}`}>
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          // Azul marino de la iglesia con un degradado suave
          background: (t) => `linear-gradient(160deg, ${t.palette.primary.main} 0%, ${t.palette.primary.light} 140%)`,
          px: 2,
          py: 6
        }}
      >
        <Card
          sx={{
            width: '100%',
            maxWidth: 512,
            px: { xs: 3, sm: 6 },
            py: { xs: 5, sm: 7 },
            borderRadius: 3,
            boxShadow: '0 24px 48px -12px rgba(28, 33, 71, 0.18)'
          }}
        >
          <Stack alignItems="center" spacing={1.5} sx={{ mb: 4 }}>
            <Box component="img" src={LOGO_URL} alt={`${IGLESIA.nombre} ${IGLESIA.sede}`} sx={{ width: 128, height: 128 }} />
            <Typography variant="h5" sx={{ color: 'primary.main', textAlign: 'center' }}>
              {IGLESIA.nombre} {IGLESIA.sede}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center' }}>
              Ingresa tus datos para gestionar la iglesia
            </Typography>
          </Stack>

          <form onSubmit={enviar} noValidate>
            <Stack spacing={2.5}>
              {error && <Alert severity="error">{error}</Alert>}
              <Box>
                <Etiqueta>Correo</Etiqueta>
                <TextField
                  fullWidth
                  size="small"
                  autoComplete="username"
                  type="email"
                  placeholder="Ingresa tu correo"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                />
              </Box>
              <Box>
                <Etiqueta>Contraseña</Etiqueta>
                <TextField
                  fullWidth
                  size="small"
                  autoComplete="current-password"
                  type={ver ? 'text' : 'password'}
                  placeholder="Ingresa tu contraseña"
                  value={contrasena}
                  onChange={(e) => setContrasena(e.target.value)}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton onClick={() => setVer((v) => !v)} edge="end" size="small" aria-label="Mostrar contraseña">
                          <Icon icon={ver ? eyeFill : eyeOffFill} />
                        </IconButton>
                      </InputAdornment>
                    )
                  }}
                />
              </Box>
              <LoadingButton
                fullWidth
                size="large"
                type="submit"
                variant="contained"
                loading={enviando}
                disabled={!correo || !contrasena}
                sx={{ mt: 1 }}
              >
                Iniciar sesión
              </LoadingButton>
            </Stack>
          </form>

          <Typography variant="body2" sx={{ color: 'text.disabled', textAlign: 'center', mt: 3 }}>
            Versión {VERSION}
          </Typography>
          <Typography variant="caption" component="p" sx={{ color: 'text.disabled', textAlign: 'center', mt: 4 }}>
            © {new Date().getFullYear()} · {IGLESIA.nombre} {IGLESIA.sede}
          </Typography>
        </Card>
      </Box>
    </Page>
  );
}
