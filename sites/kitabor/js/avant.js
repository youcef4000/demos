// Le livre glisse d'une page à l'autre. Si le navigateur y renonce, la page change simplement, sans message d'erreur.
for (const n of ['pageswap', 'pagereveal']) addEventListener(n, e => { const v = e.viewTransition; if (v) for (const x of [v.ready, v.finished, v.updateCallbackDone]) if (x) x.catch(() => {}); });
