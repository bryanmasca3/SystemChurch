import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Card, Container, Stack, TextField, Typography } from '@mui/material';
import { LoadingButton } from '@mui/lab';
import Page from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { mensajeError } from '../api/cliente';

/** POST /login/actualizar-contrasena. Obligatorio en el primer ingreso (login_inicial). */
export default function CambiarContrasena() {
  const { usuario, cambiarContrasena } = useAuth();
  const navigate = useNavigate();
  const [nueva, setNueva] = useState('');
  const [repetir, setRepetir] = useState('');
  const [error, setError] = useState('');
  const [listo, setListo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    if (nueva.length < 6) return setError('La contraseña debe tener al menos 6 caracteres');
    if (nueva !== repetir) return setError('Las contraseñas no coinciden');
    setEnviando(true);
    try {
      const primerIngreso = usuario?.login_inicial;
      await cambiarContrasena(nueva);
      setListo(true);
      setNueva('');
      setRepetir('');
      if (primerIngreso) navigate('/dashboard/inicio', { replace: true });
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
    return undefined;
  };

  return (
    <Page title="Cambiar contraseña | IEP">
      <Container maxWidth="sm">
        <Typography variant="h4" gutterBottom>
          Cambiar contraseña
        </Typography>
        {usuario?.login_inicial && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            Es tu primer ingreso: define una contraseña propia para continuar.
          </Alert>
        )}
        <Card sx={{ p: 3 }}>
          <form onSubmit={enviar} noValidate>
            <Stack spacing={2}>
              {error && <Alert severity="error">{error}</Alert>}
              {listo && <Alert severity="success">Contraseña actualizada.</Alert>}
              <TextField
                type="password"
                label="Nueva contraseña"
                autoComplete="new-password"
                value={nueva}
                onChange={(e) => setNueva(e.target.value)}
                helperText="Mínimo 6 caracteres"
              />
              <TextField
                type="password"
                label="Repetir contraseña"
                autoComplete="new-password"
                value={repetir}
                onChange={(e) => setRepetir(e.target.value)}
              />
              <LoadingButton type="submit" variant="contained" loading={enviando}>
                Guardar
              </LoadingButton>
            </Stack>
          </form>
        </Card>
      </Container>
    </Page>
  );
}
