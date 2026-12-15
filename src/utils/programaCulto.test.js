import { htmlProgramaCulto } from './programaCulto';

const culto = {
  date: '2026-12-27T15:00:00.000Z', // domingo 27, 10:00 en Lima
  service: { description: 'CULTO DOMINICAL', departament: { description: 'MINISTERIO DE LITURGIA' } },
  programa: {
    director: { miembro: { person: { name: 'Cintia', surname: 'Churata' } } },
    predicador: { invitado: 'Pastor Ruiz', iglesia: 'IEP Cayma', tema: 'Mi casa y yo', texto_biblico: 'Josué 24:15' },
    lectura_biblica: null
  },
  orden_programa: ['Bienvenida', 'Alabanza', 'Predicación'],
  canciones: ['Santo, santo, santo', 'Cuán grande es Él'],
  observation: 'Santa Cena <especial>'
};

describe('Programa del culto', () => {
  it('arma el programa con responsables, orden y canciones', () => {
    const html = htmlProgramaCulto(culto);
    expect(html).toContain('<title>Programa - CULTO DOMINICAL - 2026-12-27</title>');
    expect(html).toContain('Domingo, 27 de diciembre de 2026');
    expect(html).toContain('Cintia Churata');
    expect(html).toContain('Pastor Ruiz (IEP Cayma)');
    expect(html).toContain('«Mi casa y yo»');
    expect(html).toContain('Por asignar'); // la lectura bíblica
    expect(html).toContain('<li>Santo, santo, santo</li>');
    expect(html).toContain('<li>Predicación</li>');
    expect(html).toContain('Santa Cena &lt;especial&gt;'); // escapa el texto
  });

  it('omite las secciones vacías', () => {
    const html = htmlProgramaCulto({ date: culto.date, service: culto.service });
    expect(html).not.toContain('Orden del culto');
    expect(html).not.toContain('Canciones');
    expect(html).not.toContain('Observaciones');
    expect(html.match(/Por asignar/g)).toHaveLength(3);
  });
});
