import { Icon } from '@iconify/react';
import { useRef, useState } from 'react';
import homeFill from '@iconify/icons-eva/home-fill';
import lockFill from '@iconify/icons-eva/lock-fill';
import shieldFill from '@iconify/icons-eva/shield-fill';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
// material
import { alpha } from '@mui/material/styles';
import { Button, Box, Divider, MenuItem, Typography, Avatar, IconButton } from '@mui/material';
// components
import MenuPopover from '../../components/MenuPopover';
import { useAuth } from '../../contexts/AuthContext';
import { enumTexto } from '../../utils/formato';

// ----------------------------------------------------------------------

const MENU_OPTIONS = [
  { label: 'Inicio', icon: homeFill, linkTo: '/dashboard/inicio' },
  { label: 'Mis permisos', icon: shieldFill, linkTo: '/dashboard/permisos' },
  { label: 'Cambiar contraseña', icon: lockFill, linkTo: '/dashboard/contrasena' }
];

// ----------------------------------------------------------------------

export default function AccountPopover() {
  const anchorRef = useRef(null);
  const [open, setOpen] = useState(false);
  const { usuario, cerrarSesion } = useAuth();
  const navigate = useNavigate();

  const salir = () => {
    setOpen(false);
    cerrarSesion();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <IconButton
        ref={anchorRef}
        onClick={() => setOpen(true)}
        sx={{
          padding: 0,
          width: 44,
          height: 44,
          ...(open && {
            '&:before': {
              zIndex: 1,
              content: "''",
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              position: 'absolute',
              bgcolor: (theme) => alpha(theme.palette.grey[900], 0.72)
            }
          })
        }}
      >
        <Avatar sx={{ bgcolor: 'primary.main', color: 'common.white', fontWeight: 700 }}>
          {usuario?.nombre?.charAt(0)?.toUpperCase()}
        </Avatar>
      </IconButton>

      <MenuPopover open={open} onClose={() => setOpen(false)} anchorEl={anchorRef.current} sx={{ width: 240 }}>
        <Box sx={{ my: 1.5, px: 2.5 }}>
          <Typography variant="subtitle1" noWrap>
            {usuario?.nombre}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }} noWrap>
            {usuario?.correo}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {enumTexto(usuario?.rol)}
          </Typography>
        </Box>

        <Divider sx={{ my: 1 }} />

        {MENU_OPTIONS.map((option) => (
          <MenuItem
            key={option.label}
            to={option.linkTo}
            component={RouterLink}
            onClick={() => setOpen(false)}
            sx={{ typography: 'body2', py: 1, px: 2.5 }}
          >
            <Box component={Icon} icon={option.icon} sx={{ mr: 2, width: 24, height: 24 }} />
            {option.label}
          </MenuItem>
        ))}

        <Box sx={{ p: 2, pt: 1.5 }}>
          <Button fullWidth color="inherit" variant="outlined" onClick={salir}>
            Cerrar sesión
          </Button>
        </Box>
      </MenuPopover>
    </>
  );
}
