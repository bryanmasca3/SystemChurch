import { useState } from 'react';
import ReactDOM from 'react-dom';
import { act, Simulate } from 'react-dom/test-utils';
import ReferenciaSelect from './ReferenciaSelect';

// Miembros que devuelve la API (sin búsqueda en el servidor: se cargan todos)
jest.mock('../../api/cliente', () => ({
  __esModule: true,
  // Funciones simples (no jest.fn): la configuración de CRA reinicia los mocks antes de cada prueba
  default: { get: () => Promise.resolve({ data: [] }) },
  normalizarListado: (d) => ({ filas: d }),
  listarTodo: () =>
    Promise.resolve([
      { _id: 'a1', person: { name: 'Rosa', surname: 'Quispe' } },
      { _id: 'b2', person: { name: 'Juan', surname: 'Pérez' } }
    ])
}));

function Formulario() {
  const [valor, setValor] = useState([]);
  return <ReferenciaSelect url="/miembro" multiple valor={valor} onChange={setValor} etiquetaCampo="Quiénes limpian" />;
}

let contenedor;
beforeEach(() => {
  contenedor = document.createElement('div');
  document.body.appendChild(contenedor);
});
afterEach(() => {
  ReactDOM.unmountComponentAtNode(contenedor);
  contenedor.remove();
});

test('en un selector múltiple se puede escribir: el texto no se borra al volver a dibujar', async () => {
  await act(async () => {
    ReactDOM.render(<Formulario />, contenedor);
  });
  const input = contenedor.querySelector('input');
  await act(async () => {
    input.focus();
    Simulate.focus(input);
    Simulate.change(input, { target: { value: 'Ro' } });
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 20));
  });
  expect(input.value).toBe('Ro');
  // Y la lista se filtra por lo escrito
  const opciones = [...document.querySelectorAll('[role="option"]')].map((o) => o.textContent);
  expect(opciones).toEqual(['Rosa Quispe']);
});
