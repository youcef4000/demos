// La carte dans Apple Wallet : un fichier .pkpass signé avec le certificat du propriétaire, puis mis à jour à distance.
// Il faut un compte Apple Developer et un certificat « Pass Type ID » (README.md). Sans eux, le bouton ne s'affiche pas.
import { X509Certificate, createHash, createPrivateKey, sign } from 'node:crypto';
import { connect } from 'node:http2';
import { crc32 } from 'node:zlib';
import { sur } from '../../sites/zidli/js/theme.js';
import { bande, icone } from './icone.mjs';

// ── Écrire et lire du DER, juste ce qu'il faut pour une signature PKCS #7
const der = (tag, ...x) => { const c = Buffer.concat(x), n = c.length, l = n < 128 ? [n] : n < 256 ? [0x81, n] : n < 65536 ? [0x82, n >> 8, n & 255] : [0x83, n >> 16, (n >> 8) & 255, n & 255]; return Buffer.concat([Buffer.from([tag, ...l]), c]); };
const oid = (s) => { const [a, b, ...r] = s.split('.').map(Number), o = [a * 40 + b]; for (let v of r) { const m = [v & 127]; while ((v = Math.floor(v / 128))) m.unshift((v & 127) | 128); o.push(...m); } return der(6, Buffer.from(o)); };
const lire = (b, i = 0) => { let n = b[i + 1], d = i + 2; if (n & 128) { const k = n & 127; n = b.readUIntBE(d, k); d += k; } return { tag: b[i], debut: i, dedans: d, fin: d + n }; };
function emetteur(cert) { const b = cert.raw, tbs = lire(b, lire(b).dedans); let x = lire(b, tbs.dedans); if (x.tag === 0xa0) x = lire(b, x.fin); const serie = b.subarray(x.debut, x.fin), algo = lire(b, x.fin), nom = lire(b, algo.fin); return der(0x30, b.subarray(nom.debut, nom.fin), serie); }
const DATA = oid('1.2.840.113549.1.7.1'), SHA256 = der(0x30, oid('2.16.840.1.101.3.4.2.1'), der(5));
export function signer(contenu, { certificat, cle, wwdr }, quand = Date.now()) {
  const attribut = (o, v) => der(0x30, oid(o), der(0x31, v)), heure = new Date(quand).toISOString().replace(/[-:T]|\.\d+/g, '').slice(2);
  const attributs = Buffer.concat([attribut('1.2.840.113549.1.9.3', DATA), attribut('1.2.840.113549.1.9.5', der(0x17, Buffer.from(heure))), attribut('1.2.840.113549.1.9.4', der(4, createHash('sha256').update(contenu).digest()))].sort(Buffer.compare));
  const un = der(0x30, der(2, Buffer.from([1])), emetteur(certificat), SHA256, der(0xa0, attributs), der(0x30, oid('1.2.840.113549.1.1.1'), der(5)), der(4, sign('sha256', der(0x31, attributs), cle)));
  return der(0x30, oid('1.2.840.113549.1.7.2'), der(0xa0, der(0x30, der(2, Buffer.from([1])), der(0x31, SHA256), der(0x30, DATA), der(0xa0, certificat.raw, wwdr.raw), der(0x31, un))));
}
// ── Un zip sans compression : les images le sont déjà
export function zip(fichiers) {
  const l = [], fin = []; let ou = 0;
  for (const [nom, d] of fichiers) { const n = Buffer.from(nom), t = Buffer.alloc(26); t.writeUInt16LE(20, 0); t.writeUInt16LE(0x800, 2); t.writeUInt16LE(0x5a21, 8); t.writeUInt32LE(crc32(d), 10); t.writeUInt32LE(d.length, 14); t.writeUInt32LE(d.length, 18); t.writeUInt16LE(n.length, 22); l.push(Buffer.from('PK\x03\x04', 'latin1'), t, n, d); const c = Buffer.alloc(16); c.writeUInt32LE(ou, 12); fin.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), t, c.subarray(2), n); ou += 30 + n.length + d.length; }
  const c = Buffer.concat(fin), e = Buffer.alloc(22); e.write('PK\x05\x06', 0, 'latin1'); e.writeUInt16LE(fichiers.length, 8); e.writeUInt16LE(fichiers.length, 10); e.writeUInt32LE(c.length, 12); e.writeUInt32LE(ou, 16); return Buffer.concat([...l, c, e]);
}
const rgb = (h) => `rgb(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ')})`;
export class Apple {
  constructor({ certificat, cle, wwdr, adresse, sceller, maintenant = Date.now, pousser = null }) {
    const c = new X509Certificate(certificat), sujet = Object.fromEntries(c.subject.split('\n').map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])); Object.assign(this, { cles: { certificat: c, cle: createPrivateKey(cle), wwdr: new X509Certificate(wwdr) }, pem: { cert: c.toString(), key: cle }, sorte: sujet.UID, equipe: sujet.OU, fin: Date.parse(c.validTo), adresse, sceller, maintenant, envoi: pousser });
    if (!/^pass\./.test(this.sorte || '') || !this.equipe) throw new Error('Ce certificat n’est pas un certificat « Pass Type ID » d’Apple.'); if (!c.checkPrivateKey(this.cles.cle)) throw new Error('La clé Apple ne correspond pas au certificat.');
  }
  secret(client) { return this.sceller('apple', client); }
  // v : poche.mjs ; mot : la dernière nouvelle. Quand elle change, Apple Wallet l'affiche sur l'écran verrouillé.
  passe(b, client, v, mot = '', pres = '') {
    const c1 = b.theme.c1, encre = rgb(sur(c1)), logo = /^data:image\/png;base64,(.+)$/.exec(b.theme.logo || '')?.[1], lieu = b.infos.lieu;
    const p = { formatVersion: 1, passTypeIdentifier: this.sorte, teamIdentifier: this.equipe, serialNumber: client, organizationName: v.titre, description: v.carte, logoText: v.titre, backgroundColor: rgb(c1), foregroundColor: encre, labelColor: encre, webServiceURL: `${this.adresse}/api/apple`, authenticationToken: this.secret(client), sharingProhibited: true,
      barcodes: [{ format: 'PKBarcodeFormatQR', message: v.qr, messageEncoding: 'iso-8859-1', altText: v.code }], ...(lieu ? { locations: [{ latitude: lieu.lat, longitude: lieu.lng, relevantText: pres }] } : {}),
      storeCard: { headerFields: [{ key: 'solde', label: v.solde.nom, value: v.solde.dit }], secondaryFields: [{ key: 'suite', label: v.suite.nom, value: v.suite.dit }], auxiliaryFields: v.cadeau ? [{ key: 'cadeau', label: v.mots.attend, value: v.cadeau }] : [], backFields: [{ key: 'mot', label: v.mots.mot, value: mot || v.mots.vide, changeMessage: '%@' }, { key: 'ouvrir', label: v.mots.ouvrir, value: v.lien }, ...v.infos.map((i) => ({ key: i.cle, label: i.nom, value: i.dit }))] } };
    const f = [['pass.json', Buffer.from(JSON.stringify(p))], ['icon.png', icone(b.theme, 29)], ['icon@2x.png', icone(b.theme, 58)], ['icon@3x.png', icone(b.theme, 87)], ...(logo ? [['logo.png', Buffer.from(logo, 'base64')], ['logo@2x.png', Buffer.from(logo, 'base64')]] : [['logo.png', icone(b.theme, 50)], ['logo@2x.png', icone(b.theme, 100)], ['logo@3x.png', icone(b.theme, 150)]]), ['strip@2x.png', bande(b.theme, v.bande, 750, 246)], ['strip@3x.png', bande(b.theme, v.bande, 1125, 369)]];
    const m = Buffer.from(JSON.stringify(Object.fromEntries(f.map(([n, d]) => [n, createHash('sha1').update(d).digest('hex')])))); return zip([...f, ['manifest.json', m], ['signature', signer(m, this.cles, this.maintenant())]]);
  }
  // Dire à l'iPhone que sa carte a changé : il vient la rechercher lui-même. → true, false, ou null si ce téléphone ne l'a plus
  async pousser(jeton) {
    if (this.envoi) return this.envoi(jeton);
    return new Promise((ok) => {
      const s = connect('https://api.push.apple.com', this.pem), finir = (x) => { clearTimeout(h); s.close(); ok(x); }, h = setTimeout(() => { s.destroy(); ok(false); }, 15000); s.on('error', () => finir(false));
      const r = s.request({ ':method': 'POST', ':path': `/3/device/${jeton}`, 'apns-topic': this.sorte }); let statut = 0, corps = ''; r.on('response', (e) => (statut = e[':status'])); r.setEncoding('utf8'); r.on('data', (x) => (corps += x)); r.on('error', () => finir(false)); r.on('end', () => finir(statut === 200 ? true : statut === 410 || /BadDeviceToken|Unregistered/.test(corps) ? null : false)); r.end('{}');
    });
  }
}
