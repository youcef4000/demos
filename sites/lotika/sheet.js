import { api, money, num } from "./ui.js";
const el = document.querySelector("[data-price]");
if (el) {
  try {
    const p = (await api("catalog")).find((x) => x.sku === el.dataset.price);
    if (p)
      el.textContent =
        money(p.packPrice) +
        " HT / fardeau · " +
        money(p.palletPrice) +
        " HT / palette · " +
        num(p.stock) +
        " fardeaux disponibles" +
        (p.paused ? " · Prise de commandes suspendue" : "") +
        (p.handling ? " · " + p.handling : "");
  } catch {
    el.textContent =
      "Tarif actualisé indisponible. Réessayez depuis le catalogue.";
  }
}
