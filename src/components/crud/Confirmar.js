import PropTypes from 'prop-types';
import { useEffect, useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material';
import { LoadingButton } from '@mui/lab';
import { mensajeError } from '../../api/cliente';

/** Diálogo de confirmación. Muestra el error del backend si la acción falla (p. ej. 409 en uso). */
export default function Confirmar({ abierto, titulo, mensaje, textoConfirmar, onCerrar, onConfirmar }) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (abierto) setError('');
  }, [abierto]);

  const confirmar = async () => {
    setEnviando(true);
    setError('');
    try {
      await onConfirmar();
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Dialog open={abierto} onClose={onCerrar} maxWidth="xs" fullWidth>
      <DialogTitle>{titulo}</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <DialogContentText>{mensaje || 'Esta acción no se puede deshacer.'}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onCerrar}>
          Cancelar
        </Button>
        <LoadingButton color="error" variant="contained" loading={enviando} onClick={confirmar}>
          {textoConfirmar || 'Confirmar'}
        </LoadingButton>
      </DialogActions>
    </Dialog>
  );
}

Confirmar.propTypes = {
  abierto: PropTypes.bool,
  titulo: PropTypes.string,
  mensaje: PropTypes.string,
  textoConfirmar: PropTypes.string,
  onCerrar: PropTypes.func.isRequired,
  onConfirmar: PropTypes.func.isRequired
};
