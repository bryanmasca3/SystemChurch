import ReactDOM from 'react-dom';
import { act, Simulate } from 'react-dom/test-utils';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import TomarAsistencia from './TomarAsistencia';

// Registro de llamadas a la API (funciones simples: CRA reinicia los jest.fn antes de cada prueba)
const llamadas = [];
const CULTO = {
  _id: 'c1',
  date: '2026-12-13T15:00:00.000Z',
  service: { _id: 's1', description: 'CULTO DOMINICAL', santa_cena: true, departament: 'liturgia', asistencia_departamento: 'diaconia' }
};

jest.mock('../api/cliente', () => {
  const datos = {
    '/persona:miembro': [{ _id: 'p1', name: 'Rosa', surname: 'Quispe', condicion: 'miembro' }],
    '/persona:adherente': [{ _id: 'p2', name: 'Juan', surname: 'Ayala', condicion: 'adherente' }],
    '/miembro:': [{ _id: 'm1', person: { _id: 'p1' } }],
    '/asistencia:': global.__asistencias || [],
    '/asistencia-santa-cena:': []
  };
  return {
    __esModule: true,
    default: {
      get: (url) => {
        llamadas.push(['get', url]);
        if (url.endsWith('/lista-asistencia')) {
          return Promise.resolve({
            data: {
              tipo: 'iglesia',
              personas: [
                { _id: 'p2', name: 'Juan', surname: 'Ayala', condicion: 'adherente', miembro: null },
                { _id: 'p1', name: 'Rosa', surname: 'Quispe', condicion: 'miembro', miembro: 'm1' }
              ]
            }
          });
        }
        return Promise.resolve({ data: url.startsWith('/sesion-servicio/') ? CULTO : { data: [CULTO], meta: null } });
      },
      post: (url, body) => {
        llamadas.push(['post', url, body]);
        return Promise.resolve({ data: { _id: `nuevo-${url}` } });
      },
      delete: (url) => {
        llamadas.push(['delete', url]);
        return Promise.resolve({ data: null });
      }
    },
    listarTodo: (url, params = {}) =>
      Promise.resolve(url === '/asistencia' ? global.__asistencias || [] : datos[`${url}:${params.condicion ?? ''}`] ?? []),
    normalizarListado: (d) => ({ filas: Array.isArray(d) ? d : d.data, meta: null }),
    mensajeError: (e) => e.message
  };
});
// Quien lleva la asistencia del culto (la diaconía)
let mockSoloLectura = false;
// Lo que se manda a imprimir
jest.mock('../utils/imprimir', () => {
  const real = jest.requireActual('../utils/imprimir');
  return { ...real, imprimirHtml: (html) => { global.__impreso = html; } };
});
jest.mock('../contexts/AuthContext', () => ({
  escribeEnDepartamento: (modulo, dep) => !mockSoloLectura && modulo === 'sesiones' && dep === 'diaconia',
  leeEnDepartamento: (modulo, dep) => modulo === 'sesiones' && dep === 'diaconia',
  alcanceDeEscritura: () => null,
  puedeEnSesion: () => true,
  useAuth: () => ({ usuario: {}, puede: () => true })
}));

let contenedor;
const esperar = () => act(() => new Promise((r) => setTimeout(r, 30)));
const fila = (texto) => [...contenedor.querySelectorAll('[role="button"]')].find((b) => b.textContent.includes(texto));

beforeEach(() => {
  llamadas.length = 0;
  contenedor = document.createElement('div');
  document.body.appendChild(contenedor);
});
afterEach(() => {
  ReactDOM.unmountComponentAtNode(contenedor);
  contenedor.remove();
});

test('marca y desmarca la asistencia de miembros y adherentes, y la Santa Cena solo de miembros', async () => {
  await act(async () => {
    ReactDOM.render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/dashboard/asistencia?sesion=c1']}>
          <TomarAsistencia />
        </MemoryRouter>
      </HelmetProvider>,
      contenedor
    );
  });
  await esperar();

  // Miembros y adherentes, por apellido
  expect(contenedor.textContent).toContain('Presentes 0 / 2');
  expect(fila('Ayala, Juan').textContent).toContain('Adherente');

  // Un toque marca (POST); otro toque desmarca (DELETE del registro creado)
  await act(async () => Simulate.click(fila('Quispe, Rosa')));
  await esperar();
  expect(llamadas).toContainEqual(['post', '/asistencia', { sesion: 'c1', person: 'p1' }]);
  expect(contenedor.textContent).toContain('Presentes 1 / 2');
  await act(async () => Simulate.click(fila('Quispe, Rosa')));
  await esperar();
  expect(llamadas).toContainEqual(['delete', '/asistencia/nuevo-/asistencia']);
  expect(contenedor.textContent).toContain('Presentes 0 / 2');

  // Santa Cena: solo miembros (el adherente no aparece)
  const pestanaCena = [...contenedor.querySelectorAll('[role="tab"]')].find((t) => t.textContent.startsWith('Santa Cena'));
  await act(async () => Simulate.click(pestanaCena));
  await esperar();
  expect(contenedor.textContent).toContain('Participaron 0 / 1');
  expect(fila('Ayala, Juan')).toBeUndefined();
  await act(async () => Simulate.click(fila('Quispe, Rosa')));
  await esperar();
  expect(llamadas).toContainEqual(['post', '/asistencia-santa-cena', { sesion: 'c1', miembro: 'm1' }]);
});

test('quien solo puede ver, consulta quiénes asistieron sin poder marcar', async () => {
  mockSoloLectura = true;
  global.__asistencias = [{ _id: 'a1', person: { _id: 'p1', name: 'Rosa', surname: 'Quispe' } }];
  await act(async () => {
    ReactDOM.render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/dashboard/asistencia?sesion=c1']}>
          <TomarAsistencia />
        </MemoryRouter>
      </HelmetProvider>,
      contenedor
    );
  });
  await esperar();
  expect(contenedor.textContent).toContain('Solo consulta');
  expect(contenedor.textContent).toContain('Presentes 1');
  expect(fila('Quispe, Rosa')).toBeDefined();
  await act(async () => Simulate.click(fila('Quispe, Rosa')));
  await esperar();
  expect(llamadas.filter((l) => l[0] !== 'get')).toEqual([]);

  // Imprimir: la lista de quienes asistieron, con el culto
  const imprimir = [...contenedor.querySelectorAll('button')].find((b) => b.textContent.includes('Imprimir'));
  await act(async () => Simulate.click(imprimir));
  expect(global.__impreso).toContain('Asistencia — CULTO DOMINICAL');
  expect(global.__impreso).toContain('Quispe, Rosa');
  expect(global.__impreso).toContain('Presentes: 1');
  mockSoloLectura = false;
  global.__asistencias = [];
});
