import { useState } from 'react';
import PropTypes from 'prop-types';
import { Icon } from '@iconify/react';
import { NavLink as RouterLink, matchPath, useLocation } from 'react-router-dom';
import arrowIosForwardFill from '@iconify/icons-eva/arrow-ios-forward-fill';
import arrowIosDownwardFill from '@iconify/icons-eva/arrow-ios-downward-fill';
// material
import { alpha, styled } from '@mui/material/styles';
import { Box, List, Collapse, ListItemText, ListItemIcon, ListItemButton } from '@mui/material';

// ----------------------------------------------------------------------
// Menú pensado para el lateral azul marino: texto claro; lo activo va en blanco y negrita

const ListItemStyle = styled((props) => <ListItemButton disableGutters {...props} />)(({ theme }) => ({
  ...theme.typography.body2,
  height: 44,
  position: 'relative',
  margin: theme.spacing(0.25, 1.5),
  paddingLeft: theme.spacing(2),
  paddingRight: theme.spacing(1.5),
  borderRadius: theme.shape.borderRadius,
  color: alpha(theme.palette.common.white, 0.72),
  transition: theme.transitions.create(['background-color', 'color']),
  '&:hover': {
    color: theme.palette.common.white,
    backgroundColor: alpha(theme.palette.common.white, 0.06)
  },
  '&:before': {
    top: 10,
    left: 0,
    width: 3,
    bottom: 10,
    content: "''",
    display: 'none',
    position: 'absolute',
    borderRadius: 4,
    backgroundColor: theme.palette.common.white
  }
}));

const ListItemIconStyle = styled(ListItemIcon)({
  width: 22,
  height: 22,
  minWidth: 22,
  marginRight: 14,
  color: 'inherit',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
});

const activoRaiz = {
  color: 'common.white',
  fontWeight: 'fontWeightBold',
  bgcolor: (theme) => alpha(theme.palette.common.white, 0.12),
  '&:before': { display: 'block' },
  '& .MuiListItemIcon-root': { color: 'common.white' }
};

const activoHijo = {
  color: 'common.white',
  fontWeight: 'fontWeightBold'
};

// ----------------------------------------------------------------------

NavItem.propTypes = {
  item: PropTypes.object,
  active: PropTypes.func
};

function NavItem({ item, active }) {
  const isActiveRoot = item.children ? item.children.some((h) => active(h.path)) : active(item.path);
  const { title, path, icon, info, children } = item;
  const [open, setOpen] = useState(isActiveRoot);

  if (children) {
    return (
      <>
        <ListItemStyle
          onClick={() => setOpen((prev) => !prev)}
          sx={isActiveRoot ? { color: 'common.white', fontWeight: 'fontWeightBold', '& .MuiListItemIcon-root': { color: 'common.white' } } : undefined}
        >
          <ListItemIconStyle>{icon && icon}</ListItemIconStyle>
          <ListItemText disableTypography primary={title} />
          {info && info}
          <Box component={Icon} icon={open ? arrowIosDownwardFill : arrowIosForwardFill} sx={{ width: 16, height: 16, ml: 1 }} />
        </ListItemStyle>

        <Collapse in={open} timeout="auto" unmountOnExit>
          <List component="div" disablePadding sx={{ mb: 0.5 }}>
            {children.map((hijo) => {
              const isActiveSub = active(hijo.path);
              return (
                <ListItemStyle
                  key={hijo.title}
                  component={RouterLink}
                  to={hijo.path}
                  sx={{ height: 38, pl: 2, ...(isActiveSub && activoHijo) }}
                >
                  <ListItemIconStyle>
                    <Box
                      component="span"
                      sx={{
                        width: 5,
                        height: 5,
                        borderRadius: '50%',
                        bgcolor: (theme) => alpha(theme.palette.common.white, 0.4),
                        transition: (theme) => theme.transitions.create('transform'),
                        ...(isActiveSub && { transform: 'scale(1.6)', bgcolor: 'common.white' })
                      }}
                    />
                  </ListItemIconStyle>
                  <ListItemText disableTypography primary={hijo.title} />
                </ListItemStyle>
              );
            })}
          </List>
        </Collapse>
      </>
    );
  }

  return (
    <ListItemStyle component={RouterLink} to={path} sx={isActiveRoot ? activoRaiz : undefined}>
      <ListItemIconStyle>{icon && icon}</ListItemIconStyle>
      <ListItemText disableTypography primary={title} />
      {info && info}
    </ListItemStyle>
  );
}

NavSection.propTypes = {
  navConfig: PropTypes.array
};

export default function NavSection({ navConfig, ...other }) {
  const { pathname } = useLocation();
  const match = (path) => (path ? !!matchPath({ path, end: false }, pathname) : false);

  return (
    <Box {...other}>
      <List disablePadding>
        {navConfig.map((item) => (
          <NavItem key={item.title} item={item} active={match} />
        ))}
      </List>
    </Box>
  );
}
