const paths = {
  user: '<circle cx="12" cy="7" r="3.5"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  chart: '<path d="M3 20h18M5 17v-5m5 5V8m5 9v-7m5 7V3"/>',
  settings:
    '<path d="M3 7h8m5 0h5M3 17h3m5 0h10"/><circle cx="13" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',

  box: '<path d="m12 2 9 5-9 5-9-5zM3 7v10l9 5 9-5V7M12 12v10"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  truck:
    '<path d="M2 5h12v12H2zM14 9h4l4 4v4h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  phone: '<path d="m6 3 3 4-2 3a15 15 0 0 0 7 7l3-2 4 3-1 3C11 23 1 13 3 5z"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  cart: '<path d="M2 3h3l3 12h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
  receipt: '<path d="M5 3h14v18l-3-2-4 2-4-2-3 2zM8 8h8M8 12h6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.7"/><path d="m16 16 5 5"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  heart:
    '<path d="M20.5 4.8c-2.5-2.2-6.2-1.4-8.5 1.6-2.3-3-6-3.8-8.5-1.6-3.1 2.8-2.1 6.8 1 9.7L12 21l7.5-6.5c3.1-2.9 4.1-6.9 1-9.7Z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  tray: '<path d="M2 9h20l-3 9H5zM6 6h12"/>',
  cup: '<path d="M5 3h14l-2.5 18h-9zM6 8h12"/>',
  film: '<path d="m6 12 9-9c3-2 8 3 6 6l-9 10"/><ellipse cx="8" cy="16" rx="4" ry="5" transform="rotate(-40 8 16)"/>',
  bag: '<path d="M4 7h16l1 14H3zM8 8V6a4 4 0 0 1 8 0v2"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  sort: '<path d="M4 7h16M4 12h11M4 17h6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};
export function icon(k) {
  return (
    '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
    (paths[k] || "") +
    "</svg>"
  );
}
export function icons() {
  document
    .querySelectorAll("[data-i]")
    .forEach((i) => (i.innerHTML = icon(i.dataset.i)));
}
export const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const num = (v) =>
  Number(v).toLocaleString("fr-DZ", { maximumFractionDigits: 2 });
export const money = (v) => num(v) + " DA";
export const unit = (p) => (p.sku === "SAC-100" ? "rouleaux" : "pièces");
export const packLabel = (t) => (t === "pallet" ? "Palette" : "Fardeau");
export const statusNames = {
  pending: "À confirmer",
  confirmed: "Confirmée",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
};
export const root = new URL("./", import.meta.url);
export const runtime = fetch(new URL("runtime.json", root), {
  cache: "no-store",
}).then(async (r) => {
  if (!r.ok) throw Error("Impossible de déterminer le mode de la boutique.");
  const { mode } = await r.json();
  if (!["demo", "server"].includes(mode)) throw Error("Mode invalide.");
  return mode;
});
export async function api(path, method = "GET", body) {
  if ((await runtime) === "demo")
    return (await import("./demo-store.js")).demoApi(path, method, body);
  const r = await fetch(new URL("api/" + path, root), {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r
    .json()
    .catch(() => ({ error: "Le serveur de commandes est indisponible." }));
  if (!r.ok || data.error) throw Error(data.error || "La requête a échoué.");
  return data;
}
export function documentHTML(o) {
  const invoice = Boolean(o.invoice);
  const issuer = o.issuer || {
    company: "Lotika · vendeur pilote",
    address: "Semmar, Alger",
    vat: 0,
  };
  return (
    '<article class="document"><div class="doc-head"><b>Lotika.</b><span>Document pilote · DA</span></div><h2>' +
    (invoice ? "Facture" : "Pro forma") +
    " " +
    esc(invoice ? o.invoice : o.id) +
    "</h2><p>Commande " +
    esc(o.id) +
    " · " +
    esc(new Date(o.invoicedAt || o.created).toLocaleDateString("fr-DZ")) +
    " · " +
    esc(statusNames[o.status]) +
    "</p><h3>Vendeur</h3><p>" +
    [
      issuer.company,
      issuer.address,
      issuer.rc && "RC " + issuer.rc,
      issuer.nif && "NIF " + issuer.nif,
      issuer.ai && "AI " + issuer.ai,
      issuer.nis && "NIS " + issuer.nis,
    ]
      .filter(Boolean)
      .map(esc)
      .join(" · ") +
    "</p><h3>Acheteur</h3><p>" +
    [
      o.customer.company,
      o.customer.contact,
      o.customer.phone,
      o.customer.commune,
      o.customer.address,
      o.customer.nif && "NIF " + o.customer.nif,
    ]
      .filter(Boolean)
      .map(esc)
      .join(" · ") +
    "</p><table><thead><tr><th>Désignation</th><th>Qté</th><th>P.U. HT</th><th>Montant HT</th></tr></thead><tbody>" +
    o.lines
      .map(
        (l) =>
          "<tr><td>" +
          esc(l.name) +
          "<small>" +
          esc(l.sku) +
          " · " +
          packLabel(l.type) +
          " · " +
          num(l.units) +
          " unités</small></td><td>" +
          num(l.qty) +
          "</td><td>" +
          money(l.price) +
          "</td><td>" +
          money(l.amount) +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table><p>Marchandises HT <b>" +
    money(o.subtotal) +
    "</b></p><p>" +
    esc(
      o.customer.mode === "pickup" ? "Retrait à Semmar" : "Livraison sur Alger",
    ) +
    " <b>" +
    money(o.fee) +
    "</b></p><p>TVA (" +
    num(issuer.vat) +
    " %) <b>" +
    money(o.tax || 0) +
    "</b></p><h3>Total TTC · " +
    money(o.total) +
    '</h3><p class="note">Document du pilote. Montants et conditions à vérifier avant toute facturation réelle.</p></article>'
  );
}
export function printDoc(o) {
  document.querySelector("#paper").innerHTML = documentHTML(o);
  window.print();
}
