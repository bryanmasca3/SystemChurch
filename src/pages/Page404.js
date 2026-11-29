import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Container, Typography } from '@mui/material';
import Page from '../components/Page';

export default function Page404() {
  return (
    <Page title="No encontrado | IEP">
      <Container>
        <Box sx={{ maxWidth: 480, margin: 'auto', textAlign: 'center', py: 10 }}>
          <Typography variant="h3" paragraph>
            Página no encontrada
          </Typography>
          <Typography sx={{ color: 'text.secondary' }}>
            La página no existe o no tienes permisos para verla.
          </Typography>
          <Box component="img" src="/static/illustrations/illustration_404.svg" sx={{ height: 220, mx: 'auto', my: 5 }} />
          <Button to="/" size="large" variant="contained" component={RouterLink}>
            Ir al inicio
          </Button>
        </Box>
      </Container>
    </Page>
  );
}
