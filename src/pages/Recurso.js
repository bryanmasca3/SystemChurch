import { useParams } from 'react-router-dom';
import RecursoPage from '../components/crud/RecursoPage';
import { RECURSOS } from '../config/recursos';
import { useAuth } from '../contexts/AuthContext';
import Page404 from './Page404';

/** /dashboard/r/:clave → página CRUD del recurso (ver config/recursos.js). */
export default function Recurso() {
  const { clave } = useParams();
  const { puede } = useAuth();
  const config = RECURSOS[clave];
  // moduloLectura: cuando quien entra a la pantalla no es quien la edita (p. ej. Departamentos)
  if (!config || !puede(config.moduloLectura || config.modulo, 'leer')) return <Page404 />;
  return <RecursoPage key={clave} config={config} />;
}
