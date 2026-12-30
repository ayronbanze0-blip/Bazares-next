// Ficheiro de calendário (.ics) com um evento de uma hora.
const data = (d) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, '');
const texto = (t) => String(t || '').replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
export const textoIcs = ({ id, titulo, inicio, nota }) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sokofy//PT', 'BEGIN:VEVENT', `UID:${id}@sokofy`, `DTSTAMP:${data(inicio)}`, `DTSTART:${data(inicio)}`, `DTEND:${data(new Date(inicio).getTime() + 36e5)}`, `SUMMARY:${texto(titulo)}`, `DESCRIPTION:${texto(nota)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
export function baixarIcs(e) {
  const url = URL.createObjectURL(new Blob([textoIcs(e)], { type: 'text/calendar;charset=utf-8' }));
  Object.assign(document.createElement('a'), { href: url, download: 'sokofy.ics' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
