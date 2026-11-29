// material
import { useTheme } from '@mui/material/styles';
import { GlobalStyles as GlobalThemeStyles } from '@mui/material';

// ----------------------------------------------------------------------

export default function GlobalStyles() {
  const theme = useTheme();

  return (
    <GlobalThemeStyles
      styles={{
        '*': {
          margin: 0,
          padding: 0,
          boxSizing: 'border-box'
        },
        html: {
          width: '100%',
          height: '100%',
          WebkitOverflowScrolling: 'touch'
        },
        body: {
          width: '100%',
          height: '100%'
        },
        '#root': {
          width: '100%',
          height: '100%'
        },
        input: {
          '&[type=number]': {
            MozAppearance: 'textfield',
            '&::-webkit-outer-spin-button': {
              margin: 0,
              WebkitAppearance: 'none'
            },
            '&::-webkit-inner-spin-button': {
              margin: 0,
              WebkitAppearance: 'none'
            }
          }
        },
        textarea: {
          '&::-webkit-input-placeholder': {
            color: theme.palette.text.disabled
          },
          '&::-moz-placeholder': {
            opacity: 1,
            color: theme.palette.text.disabled
          },
          '&:-ms-input-placeholder': {
            color: theme.palette.text.disabled
          },
          '&::placeholder': {
            color: theme.palette.text.disabled
          }
        },

        img: { display: 'block', maxWidth: '100%' },

        // Lazy Load Img
        '.blur-up': {
          WebkitFilter: 'blur(5px)',
          filter: 'blur(5px)',
          transition: 'filter 400ms, -webkit-filter 400ms'
        },
        '.blur-up.lazyloaded ': {
          WebkitFilter: 'blur(0)',
          filter: 'blur(0)'
        },

        // Impresión / PDF de reportes: solo el contenido, sin menú, barra ni formularios
        '.solo-impresion': { display: 'none' },
        '@media print': {
          '@page': { size: 'A4', margin: '12mm' },
          'html, body, #root': { height: 'auto !important', overflow: 'visible !important', background: '#fff !important' },
          body: { WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' },
          '.no-imprimir': { display: 'none !important' },
          '.solo-impresion': { display: 'block !important' },
          '.diseno-raiz, .diseno-principal': {
            display: 'block !important',
            overflow: 'visible !important',
            padding: '0 !important',
            minHeight: '0 !important'
          },
          '.MuiContainer-root': { maxWidth: 'none !important', padding: '0 !important' },
          '.MuiCard-root': { boxShadow: 'none !important', breakInside: 'avoid-page' },
          // La barra de desplazamiento personalizada recorta el contenido al imprimir
          '.simplebar-wrapper, .simplebar-mask, .simplebar-offset, .simplebar-content-wrapper': {
            position: 'static !important',
            overflow: 'visible !important',
            height: 'auto !important',
            maxHeight: 'none !important'
          },
          '.simplebar-placeholder, .simplebar-track': { display: 'none !important' },
          '.MuiTableContainer-root': { minWidth: '0 !important', overflow: 'visible !important' },
          table: { width: '100%', fontSize: '10pt' },
          'thead': { display: 'table-header-group' },
          'tr, td, th': { breakInside: 'avoid' },
          '.MuiTableCell-root': { padding: '4px 6px !important' }
        }
      }}
    />
  );
}
