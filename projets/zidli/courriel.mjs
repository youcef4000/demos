// Écrire à quelqu'un. Avec une clé Resend, l'e-mail part. Sans clé, il s'affiche dans le terminal (essais sur son ordinateur).
export function courrier({ cle = '', de = 'Zidli <onboarding@resend.dev>', chercher = fetch } = {}) {
  if (!cle) return async ({ a, sujet, texte }) => { console.log(`\n── e-mail pour ${a}\n   ${sujet}\n   ${texte.replace(/\n/g, '\n   ')}\n`); };
  return async ({ a, sujet, texte }) => {
    const r = await chercher('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: de, to: [a], subject: sujet, text: texte }), signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error(`E-mail refusé (${r.status}) : ${(await r.text()).slice(0, 300)}`);
  };
}
const MOTS = {
  fr: { sujet: '{code}, votre code Zidli', texte: 'Votre code : {code}\nIl marche pendant dix minutes. Si vous n’avez rien demandé, ignorez ce message.' },
  ar: { sujet: '{code} رمزك في Zidli', texte: 'رمزك: {code}\nصالح لمدة عشر دقائق. إن لم تطلب شيئًا، تجاهل هذه الرسالة.' },
  en: { sujet: '{code} is your Zidli code', texte: 'Your code: {code}\nIt works for ten minutes. If you did not ask for it, ignore this message.' },
};
export function lettreCode(code, langue) { const m = MOTS[langue] || MOTS.fr, c = `${code.slice(0, 3)} ${code.slice(3)}`; return { sujet: m.sujet.replace('{code}', c), texte: `${m.texte.replace('{code}', c)}\n\nZidli` }; }
