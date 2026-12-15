import { LOGO_URL } from '../components/Logo';
import { etiqueta } from './formato';
import { NOMBRE_IGLESIA, escapar, imprimirHtml } from './imprimir';

/**
 * Programa de un culto listo para imprimir o guardar como PDF (diálogo de impresión del navegador).
 * Usa los datos que ya trae la fila de Cultos: servicio, fecha, director, predicador, lectura bíblica,
 * orden del programa, canciones y observación. Las secciones vacías no se muestran.
 */

const ZONA = 'America/Lima';

const fechaLarga = (iso) => {
  const d = new Date(iso);
  const dia = new Intl.DateTimeFormat('es-PE', { timeZone: ZONA, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  const hora = new Intl.DateTimeFormat('es-PE', { timeZone: ZONA, hour: 'numeric', minute: '2-digit' }).format(d);
  return { dia: dia.charAt(0).toUpperCase() + dia.slice(1), hora };
};

const fechaArchivo = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date(iso));

/** Nombre de quien cumple la función: miembro o invitado (con su iglesia). */
const quien = (asignacion) => {
  if (!asignacion) return '';
  if (asignacion.miembro) return etiqueta(asignacion.miembro);
  if (asignacion.invitado) return `${asignacion.invitado}${asignacion.iglesia ? ` (${asignacion.iglesia})` : ''}`;
  return '';
};

const fila = (titulo, nombre, detalle) => `
  <div class="fila">
    <div class="funcion">${escapar(titulo)}</div>
    <div class="persona">${nombre ? escapar(nombre) : '<span class="pendiente">Por asignar</span>'}${
      detalle ? `<div class="detalle">${detalle}</div>` : ''
    }</div>
  </div>`;

const lista = (items) => `<ol>${items.map((i) => `<li>${escapar(i)}</li>`).join('')}</ol>`;

const seccion = (titulo, contenido) => `<section><h2>${escapar(titulo)}</h2>${contenido}</section>`;

export const htmlProgramaCulto = (culto) => {
  const servicio = culto.service?.description || 'Culto';
  const departamento = culto.service?.departament?.description;
  const { dia, hora } = fechaLarga(culto.date);
  const p = culto.programa || {};

  const detallePredicador = [
    p.predicador?.tema && `<span class="tema">«${escapar(p.predicador.tema)}»</span>`,
    p.predicador?.texto_biblico && escapar(p.predicador.texto_biblico)
  ]
    .filter(Boolean)
    .join(' · ');
  const responsables = [
    fila('Dirige', quien(p.director)),
    fila('Predica', quien(p.predicador), detallePredicador),
    fila('Lectura bíblica', quien(p.lectura_biblica), p.lectura_biblica?.pasaje && escapar(p.lectura_biblica.pasaje))
  ].join('');

  const orden = culto.orden_programa || [];
  const canciones = culto.canciones || [];
  const titulo = `Programa - ${servicio} - ${fechaArchivo(culto.date)}`;

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${escapar(titulo)}</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body { font-family: Georgia, 'Times New Roman', serif; color: #1c2434; margin: 0; font-size: 12pt; line-height: 1.45; }
  header { text-align: center; border-bottom: 2px solid #1c2434; padding-bottom: 10px; margin-bottom: 18px; }
  header img { width: 58px; height: 58px; object-fit: contain; }
  .iglesia { font-size: 11pt; letter-spacing: 3px; text-transform: uppercase; color: #4a5568; }
  h1 { font-size: 22pt; margin: 6px 0 4px; letter-spacing: 1px; }
  .cuando { font-size: 12pt; }
  .depto { font-size: 10pt; color: #4a5568; margin-top: 2px; }
  section { margin-bottom: 16px; break-inside: avoid; }
  h2 { font-size: 11pt; text-transform: uppercase; letter-spacing: 2px; color: #4a5568; border-bottom: 1px solid #cbd2dc; padding-bottom: 3px; margin: 0 0 8px; }
  .fila { display: flex; gap: 12px; padding: 4px 0; }
  .funcion { width: 130px; flex-shrink: 0; font-weight: bold; }
  .persona { flex: 1; }
  .detalle { font-size: 10.5pt; color: #4a5568; }
  .tema { font-style: italic; }
  .pendiente { color: #9aa3af; font-style: italic; }
  ol { margin: 0; padding-left: 22px; }
  li { padding: 2px 0; }
  .columnas { display: flex; gap: 28px; }
  .columnas > section { flex: 1; }
  .nota { white-space: pre-wrap; }
  footer { margin-top: 24px; text-align: center; font-size: 9pt; color: #9aa3af; }
</style>
</head>
<body>
  <header>
    <img src="${LOGO_URL}" alt="">
    <div class="iglesia">${escapar(NOMBRE_IGLESIA)}</div>
    <h1>${escapar(servicio)}</h1>
    <div class="cuando">${escapar(dia)} · ${escapar(hora)}</div>
    ${departamento ? `<div class="depto">${escapar(departamento)}</div>` : ''}
  </header>
  ${seccion('Responsables', responsables)}
  ${
    orden.length || canciones.length
      ? `<div class="columnas">${orden.length ? seccion('Orden del culto', lista(orden)) : ''}${
          canciones.length ? seccion('Canciones', lista(canciones)) : ''
        }</div>`
      : ''
  }
  ${culto.observation ? seccion('Observaciones', `<div class="nota">${escapar(culto.observation)}</div>`) : ''}
  <footer>«Todo se haga decentemente y con orden» — 1 Corintios 14:40</footer>
</body>
</html>`;
};

/** Abre el diálogo de impresión con el programa del culto (allí se elige "Guardar como PDF"). */
export const imprimirProgramaCulto = (culto) => imprimirHtml(htmlProgramaCulto(culto));
