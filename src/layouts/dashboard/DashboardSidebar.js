import PropTypes from 'prop-types';
import { useEffect } from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
// material
import { alpha, styled } from '@mui/material/styles';
import { Box, Drawer, Typography, Avatar } from '@mui/material';
// components
import Logo from '../../components/Logo';
import Scrollbar from '../../components/Scrollbar';
import NavSection from '../../components/NavSection';
import { MHidden } from '../../components/@material-extend';
import { useAuth } from '../../contexts/AuthContext';
import { enumTexto } from '../../utils/formato';
//
import { menuPara } from './SidebarConfig';
import IGLESIA from '../../config/iglesia';

// ----------------------------------------------------------------------

const DRAWER_WIDTH = 280;

const RootStyle = styled('div')(({ theme }) => ({
  [theme.breakpoints.up('lg')]: {
    flexShrink: 0,
    width: DRAWER_WIDTH,
    transition: theme.transitions.create('width')
  }
}));

const AccountStyle = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  padding: theme.spacing(1.5, 2),
  borderRadius: theme.shape.borderRadiusMd,
  backgroundColor: alpha(theme.palette.common.white, 0.08),
  border: `1px solid ${alpha(theme.palette.common.white, 0.08)}`
}));

// Lateral azul marino con un degradado leve hacia abajo
const fondoLateral = (theme) => `linear-gradient(180deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.darker} 100%)`;

// ----------------------------------------------------------------------

DashboardSidebar.propTypes = {
  isOpenSidebar: PropTypes.bool,
  onCloseSidebar: PropTypes.func,
  colapsado: PropTypes.bool
};

export default function DashboardSidebar({ isOpenSidebar, onCloseSidebar, colapsado }) {
  const { pathname } = useLocation();
  const { usuario, puede } = useAuth();

  useEffect(() => {
    if (isOpenSidebar) {
      onCloseSidebar();
    }
  }, [pathname]);

  const renderContent = (
    <Scrollbar
      sx={{
        height: '100%',
        '& .simplebar-content': { height: '100%', display: 'flex', flexDirection: 'column' }
      }}
    >
      <Box sx={{ px: 2.5, pt: 3, pb: 2.5 }}>
        <Box component={RouterLink} to="/" sx={{ display: 'block', textDecoration: 'none' }}>
          <Logo conTexto claro size={52} />
        </Box>
      </Box>

      <Box sx={{ mb: 2.5, mx: 2 }}>
        <AccountStyle>
          <Avatar sx={{ bgcolor: 'common.white', color: 'primary.main', fontWeight: 700 }}>
            {usuario?.nombre?.charAt(0)?.toUpperCase()}
          </Avatar>
          <Box sx={{ ml: 1.5, minWidth: 0 }}>
            <Typography variant="subtitle2" sx={{ color: 'common.white' }} noWrap>
              {usuario?.nombre}
            </Typography>
            <Typography variant="caption" sx={{ color: (t) => alpha(t.palette.common.white, 0.6), display: 'block' }} noWrap>
              {enumTexto(usuario?.rol)}
              {usuario?.oficios?.length ? ` · ${usuario.oficios.map(enumTexto).join(', ')}` : ''}
            </Typography>
          </Box>
        </AccountStyle>
      </Box>

      <Typography
        variant="overline"
        sx={{ px: 3.5, mb: 1, color: (t) => alpha(t.palette.common.white, 0.45), letterSpacing: 1.2 }}
      >
        Menú
      </Typography>
      <NavSection navConfig={menuPara(puede, usuario)} />

      <Box sx={{ flexGrow: 1 }} />
      <Typography variant="caption" sx={{ px: 3.5, py: 3, color: (t) => alpha(t.palette.common.white, 0.35) }}>
        © {new Date().getFullYear()} {IGLESIA.nombre} {IGLESIA.sede}
      </Typography>
    </Scrollbar>
  );

  return (
    <RootStyle className="no-imprimir" sx={{ width: { lg: colapsado ? 0 : DRAWER_WIDTH } }}>
      <MHidden width="lgUp">
        <Drawer
          open={isOpenSidebar}
          onClose={onCloseSidebar}
          PaperProps={{
            sx: { width: DRAWER_WIDTH, background: fondoLateral, border: 'none' }
          }}
        >
          {renderContent}
        </Drawer>
      </MHidden>

      <MHidden width="lgDown">
        <Drawer
          open={!colapsado}
          variant="persistent"
          PaperProps={{
            sx: {
              width: DRAWER_WIDTH,
              background: fondoLateral,
              borderRightStyle: 'none'
            }
          }}
        >
          {renderContent}
        </Drawer>
      </MHidden>
    </RootStyle>
  );
}
