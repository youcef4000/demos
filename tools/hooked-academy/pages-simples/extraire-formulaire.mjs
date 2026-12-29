// Reprend les textes du formulaire de l'ancienne page /ia/ (clés ia.f.* de ia/ia-i18n.js) sous les clés fn.f.*.
//   node tools/hooked-academy/pages-simples/extraire-formulaire.mjs "$PWD/sites/hooked-academy" > tools/hooked-academy/pages-simples/formulaire.json
const root = process.argv[2];
const i18n = await import(`${root}/assets/js/i18n.js`);
await import(`${root}/ia/ia-i18n.js`);
const keys = ['legend','name','name.ph','pack','ia','crea','full','full.x','both','all','dev','soon','email','email.ph','wilaya','wilaya.ph','ok','send','bad','check','err','rate','wa','waMsg','done','donex','ds1','ds2','ds3','dwa','dcod','dmsg'];
const out = {};
for (const l of ['fr','en','ar']) {
  out[l] = {};
  for (const k of keys) {
    if (!i18n.has(`ia.f.${k}`, l)) { console.error('MANQUE', l, k); continue; }
    out[l][`fn.f.${k}`] = i18n.tIn(l, `ia.f.${k}`);
  }
}
process.stdout.write(JSON.stringify(out, null, 2));
