import { diaRelativo, enlaceWhatsApp, mensajeRecordatorio, numeroWhatsApp } from './recordatorios';

describe('Recordatorios', () => {
  it('normaliza celulares de Perú para WhatsApp', () => {
    expect(numeroWhatsApp('963 211 646')).toBe('51963211646');
    expect(numeroWhatsApp('+51 963-211-646')).toBe('51963211646');
    expect(numeroWhatsApp('054 123')).toBe('');
    expect(numeroWhatsApp(null)).toBe('');
    expect(enlaceWhatsApp('', 'x')).toBe('');
  });

  it('arma el mensaje con el tema y la fecha', () => {
    const msg = mensajeRecordatorio(
      { nombre: 'Godofredo Churata', funcion: 'predicador', servicio: 'CULTO DOMINICAL', fecha: '2026-12-13T15:00:00.000Z', tema: 'La gracia' },
      'Iglesia Evangélica Peruana · San Martín'
    );
    expect(msg).toContain('Hola Godofredo');
    expect(msg).toContain('domingo, 13 de diciembre');
    expect(msg).toContain('te toca predicar en el CULTO DOMINICAL');
    expect(msg).toContain('Tema: «La gracia»');
    expect(enlaceWhatsApp('963211646', msg)).toMatch(/^https:\/\/wa\.me\/51963211646\?text=Hola%20Godofredo/);
  });

  it('arma el mensaje de la limpieza, sin hora y con su compañero', () => {
    const msg = mensajeRecordatorio(
      { nombre: 'Rosa Quispe', funcion: 'limpieza', fecha: '2026-12-19T05:00:00.000Z', con: 'Juan Pérez' },
      'Iglesia Evangélica Peruana · San Martín'
    );
    expect(msg).toBe(
      'Hola Rosa, te recordamos que el sábado, 19 de diciembre te toca la limpieza del templo junto con Juan Pérez. ¡Dios te bendiga! — Iglesia Evangélica Peruana · San Martín'
    );
  });

  it('dice hoy, mañana o el día de la semana', () => {
    const ahora = new Date('2026-12-09T15:00:00.000Z'); // miércoles en Lima
    expect(diaRelativo('2026-12-09T23:00:00.000Z', ahora)).toBe('Hoy');
    expect(diaRelativo('2026-12-10T20:00:00.000Z', ahora)).toBe('Mañana');
    expect(diaRelativo('2026-12-13T15:00:00.000Z', ahora)).toBe('Este domingo (13/12)');
  });
});
