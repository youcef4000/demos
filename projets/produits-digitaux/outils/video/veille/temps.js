// Les moments de la vidéo, en images (30 par seconde), déduits des repères de la voix. Sert à filmer.js et à compo.html.
(function (g) {
  g.TEMPS = (r) => {
    const f = (s) => Math.round(s * 30);
    const C = [0, 1, 2, 3, 4, 5, 6].map((k) => f(r['c' + k]) + 7);
    const T1 = Math.max(f(r.total) - 8, C[6] + 10), T2 = f(r.appli) - 8, T3 = f(r.gratuit) - 4;
    return { C, T1, OUBLIES: f(r.oublies) - 4, T2, P: f(r.previent) - T2 - 6, G: f(r.gardes) - T2 - 4, R: f(r.resilies) - T2 - 8, T3, TOTAL: f(r.fin_voix) + 45 };
  };
})(typeof window === 'undefined' ? module.exports : window);
