// Programme pour les pages du site ouvertes par les outils (motion/player.html…). En ligne, ces pages lisent le
// programme sur /api/cours (server/plateforme.js, comptes connectés seulement) ; les petits serveurs des outils
// répondent à sa place avec le programme complet de base (sans les modifications de l'équipe), dans la langue demandée.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../sites/hooked-academy');
const imp = (f) => import(pathToFileURL(path.join(SITE, f)).href);
const { construire } = await imp('data/programme.js');
const built = {};

/** Réponse JSON de /api/cours?lang= pour cette adresse, ou null si ce n'est pas cet appel. */
export async function coursLocal(url) {
  const u = new URL(url, 'http://x');
  if (!u.pathname.endsWith('/api/cours')) return null;
  const lang = ['en', 'ar'].includes(u.searchParams.get('lang')) ? u.searchParams.get('lang') : 'fr';
  if (!built[lang]) {
    const overlay = lang === 'fr' ? null : (await imp(`data/i18n/${lang}/index.js`)).default;
    const b = construire({ lang, overlay });
    built[lang] = JSON.stringify({ lang, role: 'admin', rev: 0, tracks: b.TRACKS, parts: b.PARTS, modules: b.MODULES, retirees: b.RETIREES, edits: { lessons: {}, modules: {} } });
  }
  return built[lang];
}
