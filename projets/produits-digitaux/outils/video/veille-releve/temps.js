// Les moments de la vidéo, en images (30 par seconde), déduits des repères de la voix. Sert à filmer.js et à compo.html.
(function (g) {
  g.TEMPS = (r) => {
    const f = (s) => Math.round(s * 30);
    const T2 = f(r.trouver) - 6, T3 = f(r.gratuit) - 4;
    return { MOYENNE: f(r.moyenne), AN: f(r.an) - 6, LISTE: f(r.premier) - 6, T2, ENVOI: f(r.releve) - T2 + 2, TROUVE: f(r.repere) - T2 - 4, RESTE: f(r.reste) - T2 - 20, T3, TOTAL: f(r.fin_voix) + 45 };
  };
})(typeof window === 'undefined' ? module.exports : window);
