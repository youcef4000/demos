import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const base = fileURLToPath(new URL("../../sites/lotika/", import.meta.url)),
  canonical = "https://demos.bornzstudio.com/lotika/";
const items = JSON.parse(
  await readFile(path.join(base, "catalog.json"), "utf8"),
);
const families = [
  [
    "barquettes",
    "Boîtes & barquettes",
    "Choisir entre un pot rond, une barquette à couvercle ou une boîte à charnière selon le service.",
  ],
  [
    "gobelets",
    "Gobelets & couvercles",
    "Sélectionner la capacité du gobelet et contrôler le diamètre du couvercle avant le réassort.",
  ],
  [
    "films",
    "Films & rouleaux",
    "Comparer les rouleaux par largeur et épaisseur pour préparer les expéditions du dépôt.",
  ],
  [
    "sacs",
    "Sacs & sachets",
    "Distinguer les sacs à bretelles comptés à la pièce et les sacs poubelle vendus par rouleaux.",
  ],
];
const advice = {
  "BAR-750":
    "Pour une réserve de restauration à emporter, prévoyez chaque barquette avec son couvercle. Contrôlez la fermeture sur un échantillon avant une commande à la palette.",
  "GOB-330":
    "Pour le service de boissons froides, vérifiez le diamètre extérieur du bord avant de choisir un couvercle. Une même contenance ne garantit pas la compatibilité.",
  "FIL-450":
    "Comparez la largeur utile et l’épaisseur du film, puis demandez le poids net par rouleau au commercial avant de comparer deux offres.",
  "POT-500":
    "Le pot rond et son couvercle se stockent par piles. Vérifiez le volume utile et l’espace occupé par un fardeau complet dans votre réserve.",
  "GOB-180":
    "Le gobelet de petit format se commande ici par fardeau de 2 000 pièces. Vérifiez les conditions de température auprès du fournisseur selon la boisson servie.",
  "SAC-304":
    "Mesurez le plus grand article à emporter avant de choisir les dimensions du sac. Faites confirmer l’épaisseur si le transport concerne des produits lourds.",
  "SAC-100":
    "Le lot est compté en rouleaux de dix sacs. Multipliez les rouleaux par dix pour comparer le coût par sac avec les autres formats.",
  "COU-095":
    "Contrôlez le diamètre de 95 mm sur le gobelet utilisé en magasin et testez le clipsage. La fente accueille une paille.",
  "BOX-001":
    "L’ouverture à charnière limite le nombre de pièces à manipuler au service. Contrôlez le gabarit du repas et la place disponible en réserve.",
};
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const fmt = (n) =>
  Number(n).toLocaleString("fr-DZ", { maximumFractionDigits: 2 });
const prod = (p) => "produits/" + p.sku.toLowerCase() + "/";
function shell(route, title, description, image, schema, content) {
  const back = "../../";
  return `<!doctype html><html lang="fr-DZ"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${canonical + route}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical + route}"><meta property="og:image" content="${canonical + image}"><link rel="icon" href="${back}assets/logo.svg"><link rel="stylesheet" href="${back}style.css"><link rel="stylesheet" href="${back}comptoir.css"><link rel="stylesheet" href="${back}atelier.css"><script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script></head><body><header class="store-header"><div class="frame mast"><a class="brand" href="${back}"><img src="${back}assets/logo.svg" alt="">Lotika<span>.</span></a><nav class="page-nav"><a href="${back}#catalogue">Catalogue</a><a href="${back}espace/">Espace pro</a></nav></div></header><main class="frame product-page">${content}</main><footer><div class="frame">Démo Lotika · conditionnements et visuels illustratifs <a href="${back}analyse-seo.html">Analyse SEO</a></div></footer><script type="module" src="${back}sheet.js"></script></body></html>`;
}
function card(p) {
  return `<a href="../../${prod(p)}"><img loading="lazy" src="../../assets/lot-${p.image}.webp" alt="${esc(p.name)}"><small>${p.sku}</small><b>${esc(p.name)}</b><span>${esc(p.variant)} · ${fmt(p.units)} unités / fardeau</span></a>`;
}
async function write(route, html) {
  await mkdir(path.join(base, route), { recursive: true });
  await writeFile(path.join(base, route, "index.html"), html);
}
for (const [slug, name, desc] of families) {
  const list = items.filter((p) => p.category === name),
    route = "univers/" + slug + "/";
  await write(
    route,
    shell(
      route,
      name + " en gros à Alger | Lotika",
      desc,
      "assets/famille-" + families.findIndex((f) => f[0] === slug) + ".webp",
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name,
        url: canonical + route,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: list.map((p, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: canonical + prod(p),
            name: p.name,
          })),
        },
      },
      `<p class="breadcrumb"><a href="../../">Comptoir</a> / Univers</p><div class="page-intro"><p class="kicker">CONDITIONNEMENTS PROFESSIONNELS</p><h1 class="page-title">${esc(name)}</h1><p>${esc(desc)}</p></div><div class="related">${list.map(card).join("")}</div><a class="pill-dark" href="../../?famille=${encodeURIComponent(name)}#catalogue">Comparer dans le catalogue →</a>`,
    ),
  );
  for (const p of list) {
    const title =
        p.name + " " + p.variant.split(" · ")[0] + " en gros | Lotika",
      description =
        p.name +
        " à Alger, " +
        p.variant.toLowerCase() +
        ". Fardeau de " +
        p.units +
        " unités et palette de " +
        p.packs +
        " fardeaux. Comparaison des deux conditionnements.";
    const route = prod(p),
      spec = [
        ["Format", p.variant],
        ["Pièces ou rouleaux / fardeau", fmt(p.units)],
        ["Fardeaux / palette", fmt(p.packs)],
        ["Unités / palette", fmt(p.units * p.packs)],
      ];
    await write(
      route,
      shell(
        route,
        title,
        description,
        "assets/lot-" + p.image + ".webp",
        {
          "@context": "https://schema.org",
          "@type": "Product",
          name: p.name,
          sku: p.sku,
          description,
          image: canonical + "assets/lot-" + p.image + ".webp",
          category: p.category,
          url: canonical + route,
        },
        `<p class="breadcrumb"><a href="../../">Comptoir</a> / <a href="../../univers/${slug}/">${esc(name)}</a> / ${p.sku}</p><div class="split"><img class="sheet-photo" src="../../assets/lot-${p.image}.webp" alt="${esc(p.name)}"><article class="surface"><p class="kicker">${p.sku} · FICHE DE CONDITIONNEMENT</p><h1 class="page-title">${esc(p.name)}</h1><dl class="sheet-details">${spec.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl><p data-price="${p.sku}">Tarif indicatif · ${fmt(p.packPrice)} DA HT / fardeau</p><a class="pill-dark" href="../../?sku=${p.sku}">Choisir la quantité →</a></article></div><section class="surface" style="margin-top:18px"><h2>À vérifier au réassort</h2><p>${esc(advice[p.sku] || desc)}</p></section><h2>Autres conditionnements</h2><div class="related">${[...list.filter((a) => a !== p), ...items.filter((a) => a.category !== name)].slice(0, 3).map(card).join("")}</div>`,
      ),
    );
  }
}
