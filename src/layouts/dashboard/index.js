import { useState } from 'react';
import { Outlet } from 'react-router-dom';
// material
import { styled } from '@mui/material/styles';
//
import DashboardNavbar from './DashboardNavbar';
import DashboardSidebar from './DashboardSidebar';

// ----------------------------------------------------------------------

const APP_BAR_MOBILE = 64;
const APP_BAR_DESKTOP = 92;

const RootStyle = styled('div')({
  display: 'flex',
  minHeight: '100%',
  overflow: 'hidden'
});

const MainStyle = styled('div')(({ theme }) => ({
  flexGrow: 1,
  overflow: 'auto',
  minHeight: '100%',
  paddingTop: APP_BAR_MOBILE + 24,
  paddingBottom: theme.spacing(10),
  [theme.breakpoints.up('lg')]: {
    paddingTop: APP_BAR_DESKTOP + 24,
    paddingLeft: theme.spacing(2),
    paddingRight: theme.spacing(2)
  }
}));

// ----------------------------------------------------------------------

const CLAVE_COLAPSADO = 'iep_menu_colapsado';

export default function DashboardLayout() {
  // open: menú deslizable en celular · colapsado: menú oculto en escritorio
  const [open, setOpen] = useState(false);
  const [colapsado, setColapsado] = useState(() => localStorage.getItem(CLAVE_COLAPSADO) === '1');

  const alternarMenu = () =>
    setColapsado((prev) => {
      localStorage.setItem(CLAVE_COLAPSADO, prev ? '0' : '1');
      return !prev;
    });

  return (
    <RootStyle className="diseno-raiz">
      <DashboardNavbar onOpenSidebar={() => setOpen(true)} colapsado={colapsado} onAlternarMenu={alternarMenu} />
      <DashboardSidebar isOpenSidebar={open} onCloseSidebar={() => setOpen(false)} colapsado={colapsado} />
      <MainStyle className="diseno-principal">
        <Outlet />
      </MainStyle>
    </RootStyle>
  );
}
