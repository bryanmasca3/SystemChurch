/**
 * Textos de los recordatorios de cultos y enlaces de WhatsApp (wa.me abre el chat con el mensaje
 * escrito; lo envía quien organiza, desde su propio WhatsApp).
 */
const ZONA = 'America/Lima';

export const VERBO_FUNCION = {
  director: 'dirigir',
  predicador: 'predicar',
  lectura_biblica: 'la lectura bíblica',
  limpieza: 'la limpieza del templo'
};

/** La limpieza es por día (sin hora); los cultos llevan hora. */
export const esLimpieza = (a) => a?.funcion === 'limpieza';


const diaLima = (fecha) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date(fecha));

export const horaDe = (fecha) => new Intl.DateTimeFormat('es-PE', { timeZone: ZONA, hour: 'numeric', minute: '2-digit' }).format(new Date(fecha));

export const fechaCorta = (fecha) =>
  new Intl.DateTimeFormat('es-PE', { timeZone: ZONA, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(
    new Date(fecha)
  );

/** "sáb., 19 dic." (limpieza) o "dom., 20 dic., 10:00" (culto). */
export const cuandoCorto = (a) =>
  esLimpieza(a)
    ? new Intl.DateTimeFormat('es-PE', { timeZone: ZONA, weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(a.fecha))
    : fechaCorta(a.fecha);

/** "Hoy", "Mañana" o "Este domingo (13/12)". */
export const diaRelativo = (fecha, ahora = new Date()) => {
  const dia = diaLima(fecha);
  if (dia === diaLima(ahora)) return 'Hoy';
  if (dia === diaLima(new Date(ahora.getTime() + 864e5))) return 'Mañana';
  const semana = new Intl.DateTimeFormat('es-PE', { timeZone: ZONA, weekday: 'long' }).format(new Date(fecha));
  const corto = new Intl.DateTimeFormat('es-PE', { timeZone: ZONA, day: '2-digit', month: '2-digit' }).format(new Date(fecha));
  return `Este ${semana} (${corto})`;
};

/** Número para wa.me: solo dígitos y con código de Perú si es un celular de 9 dígitos. */
export const numeroWhatsApp = (telefono) => {
  const digitos = String(telefono ?? '').replace(/\D/g, '');
  if (/^9\d{8}$/.test(digitos)) return `51${digitos}`;
  if (/^519\d{8}$/.test(digitos)) return digitos;
  return digitos.length >= 10 ? digitos : '';
};

export const enlaceWhatsApp = (telefono, mensaje) => {
  const numero = numeroWhatsApp(telefono);
  return numero ? `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}` : '';
};

/** Mensaje para quien dirige, predica, lee o limpia. */
export const mensajeRecordatorio = (a, iglesia) => {
  const cuando = new Intl.DateTimeFormat('es-PE', { timeZone: ZONA, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(a.fecha));
  if (esLimpieza(a)) {
    const nombre = (a.nombre || '').split(' ')[0];
    return (
      `Hola ${nombre}, te recordamos que el ${cuando} te toca la limpieza del templo` +
      `${a.con ? ` junto con ${a.con}` : ''}. ¡Dios te bendiga! — ${iglesia}`
    );
  }
  const detalle = [a.tema && `Tema: «${a.tema}»`, a.texto_biblico && `Texto: ${a.texto_biblico}`, a.pasaje && `Pasaje: ${a.pasaje}`]
    .filter(Boolean)
    .join('. ');
  const nombre = (a.nombre || '').split(' ')[0];
  return (
    `Hola ${nombre}, te recordamos que el ${cuando} a las ${horaDe(a.fecha)} te toca ${VERBO_FUNCION[a.funcion]} ` +
    `en el ${a.servicio}.${detalle ? ` ${detalle}.` : ''} ¡Dios te bendiga! — ${iglesia}`
  );
};
