// Écrire à quelqu'un. Avec une clé Resend, l'e-mail part. Sans clé, il s'affiche dans le terminal (essais sur son ordinateur).
export function courrier({ cle = '', de = 'Client Difficile <onboarding@resend.dev>', chercher = fetch } = {}) {
  if (!cle) return async ({ a, sujet, texte }) => { console.log(`\n── e-mail pour ${a}\n   ${sujet}\n   ${texte.replace(/\n/g, '\n   ')}\n`); };
  return async ({ a, sujet, texte }) => {
    const r = await chercher('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: de, to: [a], subject: sujet, text: texte }), signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error(`E-mail refusé (${r.status}) : ${(await r.text()).slice(0, 300)}`);
  };
}
