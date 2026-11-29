import PropTypes from 'prop-types';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Typography
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import Campo from './Campo';
import { camposVisibles, construirBody, validar, valoresIniciales } from './campos';
import { mensajeError } from '../../api/cliente';
import { limpiarCacheReferencias } from './ReferenciaSelect';

/**
 * Formulario en un diálogo, generado a partir de una lista de campos.
 * `onEnviar(body, valores)` hace la petición; si lanza, se muestra el mensaje del backend.
 */
export default function FormularioDialog({
  abierto,
  titulo,
  descripcion,
  campos,
  registro,
  modo,
  textoEnviar,
  transformar,
  onCerrar,
  onEnviar
}) {
  const iniciales = useMemo(() => valoresIniciales(campos, modo === 'editar' ? registro : null), [campos, registro, modo]);
  const [valores, setValores] = useState(iniciales);
  const [errores, setErrores] = useState({});
  const [errorApi, setErrorApi] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (abierto) {
      setValores(iniciales);
      setErrores({});
      setErrorApi('');
    }
  }, [abierto, iniciales]);

  const visibles = camposVisibles(campos, valores, modo, registro);

  const enviar = async (e) => {
    e.preventDefault();
    const errs = validar(visibles, valores);
    setErrores(errs);
    if (Object.keys(errs).length) return;
    let body = construirBody(visibles, valores, modo, iniciales);
    if (transformar) body = transformar(body, valores, modo);
    if (modo === 'editar' && !Object.keys(body).length) {
      onCerrar();
      return;
    }
    setEnviando(true);
    setErrorApi('');
    try {
      await onEnviar(body, valores);
      limpiarCacheReferencias();
      onCerrar(true);
    } catch (err) {
      setErrorApi(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Dialog open={abierto} onClose={() => onCerrar()} fullWidth maxWidth="md" scroll="paper">
      <form onSubmit={enviar} noValidate>
        <DialogTitle>{titulo}</DialogTitle>
        <DialogContent dividers>
          {descripcion && (
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
              {descripcion}
            </Typography>
          )}
          {errorApi && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errorApi}
            </Alert>
          )}
          <Grid container spacing={2}>
            {visibles.map((c) =>
              c.seccion ? (
                <Grid item xs={12} key={`s-${c.nombre}`}>
                  <Typography variant="subtitle2" sx={{ mt: 1 }}>
                    {c.seccion}
                  </Typography>
                </Grid>
              ) : (
                <Grid item xs={12} sm={c.ancho || (c.tipo === 'textoLargo' ? 12 : 6)} key={c.nombre}>
                  <Campo
                    campo={c}
                    valor={valores[c.nombre]}
                    error={errores[c.nombre]}
                    registro={registro}
                    valores={valores}
                    disabled={c.soloLectura}
                    onChange={(v) => setValores((prev) => ({ ...prev, [c.nombre]: v }))}
                  />
                </Grid>
              )
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={() => onCerrar()}>
            Cancelar
          </Button>
          <LoadingButton type="submit" variant="contained" loading={enviando}>
            {textoEnviar || (modo === 'editar' ? 'Guardar cambios' : 'Guardar')}
          </LoadingButton>
        </DialogActions>
      </form>
    </Dialog>
  );
}

FormularioDialog.propTypes = {
  abierto: PropTypes.bool,
  titulo: PropTypes.string,
  descripcion: PropTypes.string,
  campos: PropTypes.array.isRequired,
  registro: PropTypes.object,
  modo: PropTypes.oneOf(['crear', 'editar', 'accion']),
  textoEnviar: PropTypes.string,
  transformar: PropTypes.func,
  onCerrar: PropTypes.func.isRequired,
  onEnviar: PropTypes.func.isRequired
};
