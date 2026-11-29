import PropTypes from 'prop-types';
import { useRef, useState } from 'react';
import { Icon } from '@iconify/react';
import moreVerticalFill from '@iconify/icons-eva/more-vertical-fill';
import {
  Box,
  CircularProgress,
  IconButton,
  ListItemText,
  Menu,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography
} from '@mui/material';
import Scrollbar from '../Scrollbar';
import Label from '../Label';
import { celda, leerRuta } from '../../utils/formato';

const COLORES_ESTADO = {
  activo: 'success',
  activa: 'success',
  vigente: 'error',
  anulada: 'error',
  anulado: 'error',
  abierto: 'warning',
  cerrado: 'default',
  urgente: 'error',
  alta: 'warning',
  miembro: 'primary',
  adherente: 'info'
};

function MenuFila({ acciones, fila }) {
  const ref = useRef(null);
  const [abierto, setAbierto] = useState(false);
  const visibles = acciones.filter((a) => !a.visible || a.visible(fila));
  if (!visibles.length) return null;
  return (
    <>
      <IconButton ref={ref} onClick={() => setAbierto(true)} size="small">
        <Icon icon={moreVerticalFill} width={20} height={20} />
      </IconButton>
      <Menu open={abierto} anchorEl={ref.current} onClose={() => setAbierto(false)}>
        {visibles.map((a) => (
          <MenuItem
            key={a.etiqueta}
            onClick={() => {
              setAbierto(false);
              a.onClick(fila);
            }}
            sx={{ color: a.peligro ? 'error.main' : 'text.primary' }}
          >
            <ListItemText primaryTypographyProps={{ variant: 'body2' }}>{a.etiqueta}</ListItemText>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

MenuFila.propTypes = { acciones: PropTypes.array, fila: PropTypes.object };

/** Contenido de una celda según la definición de la columna. */
export const contenidoCelda = (col, fila) => {
  if (col.render) return col.render(fila);
  const v = leerRuta(fila, col.campo);
  if (col.tipo === 'estado' && v != null && v !== '') {
    const texto = celda(v, typeof v === 'object' ? undefined : 'enum');
    return <Label color={COLORES_ESTADO[String(texto).toLowerCase()] || 'default'}>{texto}</Label>;
  }
  return celda(v, col.tipo);
};

export default function TablaDatos({ columnas, filas, acciones, cargando, vacio }) {
  return (
    <Scrollbar>
      <TableContainer sx={{ minWidth: 700 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              {columnas.map((c) => (
                <TableCell key={c.campo || c.etiqueta} align={c.tipo === 'moneda' ? 'right' : 'left'}>
                  {c.etiqueta}
                </TableCell>
              ))}
              {acciones?.length ? <TableCell /> : null}
            </TableRow>
          </TableHead>
          <TableBody>
            {cargando && (
              <TableRow>
                <TableCell colSpan={columnas.length + 1} align="center" sx={{ py: 4 }}>
                  <CircularProgress size={28} />
                </TableCell>
              </TableRow>
            )}
            {!cargando && !filas.length && (
              <TableRow>
                <TableCell colSpan={columnas.length + 1} align="center" sx={{ py: 4 }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {vacio || 'No hay registros'}
                  </Typography>
                </TableCell>
              </TableRow>
            )}
            {!cargando &&
              filas.map((fila, i) => (
                <TableRow
                  hover
                  key={fila._id || fila.periodo || i}
                  sx={fila.anulada || fila.anulado ? { opacity: 0.55, textDecoration: 'line-through' } : undefined}
                >
                  {columnas.map((c) => (
                    <TableCell key={c.campo || c.etiqueta} align={c.tipo === 'moneda' ? 'right' : 'left'}>
                      <Box sx={{ maxWidth: 320, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {contenidoCelda(c, fila)}
                      </Box>
                    </TableCell>
                  ))}
                  {acciones?.length ? (
                    <TableCell align="right" sx={{ width: 48 }}>
                      <MenuFila acciones={acciones} fila={fila} />
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Scrollbar>
  );
}

TablaDatos.propTypes = {
  columnas: PropTypes.array.isRequired,
  filas: PropTypes.array.isRequired,
  acciones: PropTypes.array,
  cargando: PropTypes.bool,
  vacio: PropTypes.string
};
