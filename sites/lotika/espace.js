import { api, runtime, icons, esc, money, statusNames } from "./ui.js";
import { progress } from "./storefront.js";
import { setupInstall } from "./install.js";
const $ = (s) => document.querySelector(s);
function get(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("lotika:" + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function set(key, value) {
  localStorage.setItem("lotika:" + key, JSON.stringify(value));
}
icons();
setupInstall($("#install"));
const profile = get("profile", {});
for (const [k, v] of Object.entries(profile))
  if ($("#profile").elements[k]) $("#profile").elements[k].value = v;
$("#profile").onsubmit = (e) => {
  e.preventDefault();
  const info = Object.fromEntries(new FormData(e.target));
  set("profile", info);
  $("#saved").textContent = "Profil enregistré sur cet appareil.";
  $("#welcome").textContent = info.company + " · " + info.commune;
};
if (profile.company)
  $("#welcome").textContent =
    profile.company + " · " + (profile.commune || "Espace professionnel");
$("#favCount").textContent =
  get("favorites", []).length + " référence(s) enregistrée(s)";
if ((await runtime) === "demo")
  $("#profileHelp").textContent =
    "Démo sur cet appareil. Utilisez les coordonnées fictives de votre choix.";
async function history() {
  const entries = [...get("orders", []), ...get("simulations", [])];
  if (!entries.length) {
    $("#history").innerHTML =
      '<p class="empty">Votre première demande apparaîtra ici avec son suivi et sa pro forma.</p>';
    return;
  }
  const results = await Promise.allSettled(
    entries.map((e) => (e.token ? api("lookup", "POST", e) : e)),
  );
  $("#history").innerHTML = results
    .map((r, i) => {
      if (r.status === "rejected")
        return (
          "<p>" +
          esc(entries[i].id) +
          " · Suivi indisponible. Rechargez la page.</p>"
        );
      const o = r.value;
      return `<div class="order-row"><span class="status ${esc(o.status)}">${statusNames[o.status]}</span><h3>${esc(o.id)} <small>${new Date(o.created).toLocaleDateString("fr-DZ")}</small></h3>${progress(o.status)}<div class="box-title"><b>${money(o.total)}</b><a href="../?commande=${encodeURIComponent(o.id)}">Document et réassort →</a></div></div>`;
    })
    .join("");
}
await history();
window.addEventListener("pageshow", (e) => {
  if (e.persisted) history();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) history();
});
$("#quick").onsubmit = async (e) => {
  e.preventDefault();
  const msg = $("#quickMsg");
  try {
    const products = await api("catalog"),
      cart = get("cart", []);
    for (const raw of $("#lines").value.trim().split(/\r?\n/)) {
      const match = raw.trim().match(/^([\w-]+)\s*[;,\s]\s*(\d+)$/);
      if (!match) throw Error("Ligne invalide : " + raw);
      const p = products.find((x) => x.sku === match[1].toUpperCase()),
        qty = Number(match[2]);
      if (!p || p.paused || !Number.isSafeInteger(qty) || qty < 1)
        throw Error("Vérifiez la référence ou la quantité : " + raw);
      const reserved = cart
        .filter((x) => x.sku === p.sku)
        .reduce((s, l) => s + l.qty * (l.type === "pallet" ? p.packs : 1), 0);
      if (reserved + qty > p.stock)
        throw Error("Quantité indisponible pour " + p.sku);
      const line = cart.find((x) => x.sku === p.sku && x.type === "pack");
      if (line) line.qty += qty;
      else cart.push({ sku: p.sku, type: "pack", qty });
    }
    set("cart", cart);
    set("request", null);
    location.assign("../?action=panier");
  } catch (err) {
    msg.textContent = err.message;
  }
};
