import PropTypes from 'prop-types';
import { FormControlLabel, MenuItem, Switch, TextField } from '@mui/material';
import ReferenciaSelect, { objetoPorId } from './ReferenciaSelect';
import { enumTexto, leerRuta } from '../../utils/formato';

const TIPOS_INPUT = {
  numero: 'number',
  correo: 'email',
  contrasena: 'password',
  fecha: 'date',
  fechaHora: 'datetime-local',
  hora: 'time'
};

/** Un campo del formulario genérico según su `tipo` (ver campos.js). */
export default function Campo({ campo, valor, onChange, error, registro, disabled, valores }) {
  const { etiqueta, tipo, requerido, ayuda, opciones } = campo;

  if (tipo === 'booleano') {
    return (
      <FormControlLabel
        control={<Switch checked={Boolean(valor)} onChange={(e) => onChange(e.target.checked)} disabled={disabled} />}
        label={etiqueta}
      />
    );
  }

  if (tipo === 'ref') {
    return (
      <ReferenciaSelect
        url={campo.url}
        params={typeof campo.params === 'function' ? campo.params(valores || {}, objetoPorId) : campo.params}
        buscar={campo.buscar}
        multiple={campo.multiple}
        formatear={campo.formatear}
        valor={valor}
        semilla={registro ? leerRuta(registro, campo.nombre) : undefined}
        onChange={onChange}
        etiquetaCampo={etiqueta}
        requerido={requerido}
        error={error}
        ayuda={ayuda}
        disabled={disabled}
        textoVacio={campo.textoVacio}
      />
    );
  }

  if (tipo === 'opciones') {
    return (
      <TextField
        select
        fullWidth
        label={etiqueta}
        value={valor ?? ''}
        onChange={(e) => onChange(e.target.value)}
        required={requerido}
        error={Boolean(error)}
        helperText={error || ayuda}
        disabled={disabled}
      >
        {!requerido && (
          <MenuItem value="">
            <em>{campo.textoVacio || '(ninguno)'}</em>
          </MenuItem>
        )}
        {(opciones || []).map((o) => {
          const v = typeof o === 'object' ? o.valor : o;
          const t = typeof o === 'object' ? o.etiqueta : enumTexto(o);
          return (
            <MenuItem key={v} value={v}>
              {t}
            </MenuItem>
          );
        })}
      </TextField>
    );
  }

  return (
    <TextField
      fullWidth
      label={etiqueta}
      type={TIPOS_INPUT[tipo] || 'text'}
      value={valor ?? ''}
      onChange={(e) => onChange(e.target.value)}
      required={requerido}
      error={Boolean(error)}
      helperText={error || ayuda || { lista: 'Separados por coma', lineas: 'Uno por línea, en orden' }[tipo]}
      multiline={tipo === 'textoLargo' || tipo === 'lineas'}
      minRows={tipo === 'textoLargo' || tipo === 'lineas' ? 4 : undefined}
      InputLabelProps={['fecha', 'fechaHora', 'hora'].includes(tipo) ? { shrink: true } : undefined}
      inputProps={tipo === 'numero' ? { step: campo.paso || 'any', min: campo.min } : undefined}
      disabled={disabled}
    />
  );
}

Campo.propTypes = {
  campo: PropTypes.object.isRequired,
  valor: PropTypes.any,
  onChange: PropTypes.func.isRequired,
  error: PropTypes.string,
  registro: PropTypes.object,
  valores: PropTypes.object,
  disabled: PropTypes.bool
};
