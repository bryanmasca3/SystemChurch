import PropTypes from 'prop-types';
import { Icon } from '@iconify/react';
import menu2Fill from '@iconify/icons-eva/menu-2-fill';
import arrowheadLeftFill from '@iconify/icons-eva/arrowhead-left-fill';
// material
import { alpha, styled } from '@mui/material/styles';
import { Box, Stack, AppBar, Toolbar, IconButton, Tooltip } from '@mui/material';
// components
import { MHidden } from '../../components/@material-extend';
//
import AccountPopover from './AccountPopover';

// ----------------------------------------------------------------------

const DRAWER_WIDTH = 280;
const APPBAR_MOBILE = 64;
const APPBAR_DESKTOP = 92;

const RootStyle = styled(AppBar)(({ theme }) => ({
  boxShadow: 'none',
  backdropFilter: 'blur(6px)',
  WebkitBackdropFilter: 'blur(6px)', // Fix on Mobile
  backgroundColor: alpha(theme.palette.background.default, 0.8),
  transition: theme.transitions.create('width')
}));

const ToolbarStyle = styled(Toolbar)(({ theme }) => ({
  minHeight: APPBAR_MOBILE,
  [theme.breakpoints.up('lg')]: {
    minHeight: APPBAR_DESKTOP,
    padding: theme.spacing(0, 5)
  }
}));

// ----------------------------------------------------------------------

DashboardNavbar.propTypes = {
  onOpenSidebar: PropTypes.func,
  colapsado: PropTypes.bool,
  onAlternarMenu: PropTypes.func
};

export default function DashboardNavbar({ onOpenSidebar, colapsado, onAlternarMenu }) {
  return (
    <RootStyle className="no-imprimir" sx={{ width: { lg: colapsado ? '100%' : `calc(100% - ${DRAWER_WIDTH + 1}px)` } }}>
      <ToolbarStyle>
        {/* Celular: abre el menú deslizable */}
        <MHidden width="lgUp">
          <IconButton onClick={onOpenSidebar} sx={{ mr: 1, color: 'text.primary' }} aria-label="Abrir menú">
            <Icon icon={menu2Fill} />
          </IconButton>
        </MHidden>
        {/* Escritorio: oculta o muestra el menú lateral */}
        <MHidden width="lgDown">
          <Tooltip title={colapsado ? 'Mostrar menú' : 'Ocultar menú'}>
            <IconButton
              onClick={onAlternarMenu}
              sx={{ ml: -1.5, color: 'primary.main', bgcolor: 'background.paper', boxShadow: 1, '&:hover': { bgcolor: 'grey.200' } }}
              aria-label={colapsado ? 'Mostrar menú' : 'Ocultar menú'}
            >
              <Icon icon={colapsado ? menu2Fill : arrowheadLeftFill} />
            </IconButton>
          </Tooltip>
        </MHidden>

        <Box sx={{ flexGrow: 1 }} />

        <Stack direction="row" alignItems="center" spacing={{ xs: 0.5, sm: 1.5 }}>    
          <AccountPopover />
        </Stack>
      </ToolbarStyle>
    </RootStyle>
  );
}
