// Fichiers d'agenda (.ics) : le téléphone rappelle lui-même, sans que Benna ait besoin d'envoyer des notifications.

const deux = (n) => String(n).padStart(2, '0');
const local = (d) => `${d.getFullYear()}${deux(d.getMonth() + 1)}${deux(d.getDate())}T${deux(d.getHours())}${deux(d.getMinutes())}00`;
const texte = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

// Les lignes d'un fichier .ics ne dépassent pas 75 octets : la suite commence par une espace.
function plier(ligne) {
  const morceaux = [];
  let courant = '';
  let octets = 0;
  for (const c of ligne) {
    const taille = new TextEncoder().encode(c).length;
    if (octets + taille > 73) {
      morceaux.push(courant);
      courant = ' ';
      octets = 1;
    }
    courant += c;
    octets += taille;
  }
  return [...morceaux, courant].join('\r\n');
}

export function agenda({ titre, detail, debut, fin, chaqueJour = false, avance = 0, url }) {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Benna//FR', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', `UID:${chaqueJour ? 'benna-quotidien' : `benna-${debut.getTime()}`}@benna`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${local(debut)}`, `DTEND:${local(fin)}`, ...(chaqueJour ? ['RRULE:FREQ=DAILY'] : []),
    `SUMMARY:${texte(titre)}`, `DESCRIPTION:${texte(detail)}`, ...(url ? [`URL:${url}`] : []),
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${texte(titre)}`, `TRIGGER:-PT${avance}M`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(plier).join('\r\n');
}
