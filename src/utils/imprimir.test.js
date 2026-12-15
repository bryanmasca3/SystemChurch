import { htmlTabla } from './imprimir';

describe('Impresión de listados', () => {
  const columnas = [
    { campo: 'fecha_inicio', etiqueta: 'Inicio', tipo: 'fechaHora' },
    { campo: 'titulo', etiqueta: 'Título' },
    { campo: 'departamento', etiqueta: 'Departamento' }
  ];

  it('arma la tabla con encabezado, filtros y filas', () => {
    const html = htmlTabla({
      titulo: 'Eventos',
      columnas,
      filas: [{ fecha_inicio: '2026-12-31T22:00:00-05:00', titulo: 'Vigilia <fin de año>', departamento: { description: 'SEC' } }],
      filtros: [['Tipo', 'Vigilia']]
    });
    expect(html).toContain('Iglesia Evangélica Peruana');
    expect(html).toContain('<th>Título</th>');
    expect(html).toContain('Vigilia &lt;fin de año&gt;');
    expect(html).toContain('<td>SEC</td>');
    expect(html).toContain('Tipo: Vigilia · 1 registro');
  });

  it('indica cuando no hay registros', () => {
    expect(htmlTabla({ titulo: 'Eventos', columnas, filas: [] })).toContain('Sin registros');
  });
});
