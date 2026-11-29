import PropTypes from 'prop-types';
// material
import { Box, Stack, Typography } from '@mui/material';
import IGLESIA from '../config/iglesia';

// Logo oficial (public/logo-CB42oiJe.png)
export const LOGO_URL = '/logo-CB42oiJe.png';

// ----------------------------------------------------------------------

Logo.propTypes = {
  sx: PropTypes.object,
  conTexto: PropTypes.bool,
  size: PropTypes.number,
  claro: PropTypes.bool
};

/**
 * Logo de la iglesia. `conTexto` agrega el nombre y la sede al lado;
 * `claro` usa texto blanco (para fondos oscuros).
 */
export default function Logo({ sx, conTexto = false, size = 40, claro = false }) {
  const imagen = (
    <Box
      component="img"
      src={LOGO_URL}
      alt={`${IGLESIA.nombre} ${IGLESIA.sede}`}
      sx={{ width: size, height: size, flexShrink: 0, borderRadius: '50%', bgcolor: '#fff' }}
    />
  );
  if (!conTexto) return <Box sx={{ display: 'inline-flex', ...sx }}>{imagen}</Box>;

  return (
    <Stack direction="row" alignItems="center" spacing={1.5} sx={sx}>
      {imagen}
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="subtitle1" sx={{ color: claro ? 'common.white' : 'text.primary', lineHeight: 1.25, fontWeight: 700 }}>
          {IGLESIA.nombre}
        </Typography>
        <Typography
          variant="caption"
          sx={{ color: claro ? 'rgba(255,255,255,0.75)' : 'primary.main', fontWeight: 600, letterSpacing: 1 }}
        >
          {IGLESIA.sede.toUpperCase()}
        </Typography>
      </Box>
    </Stack>
  );
}
