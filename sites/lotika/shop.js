import { setupInstall } from "./install.js";
import { prepareStorefront, progress } from "./storefront.js";
import {
  runtime,
  icon,
  icons,
  esc,
  num,
  money,
  unit,
  packLabel,
  statusNames,
  api,
  documentHTML,
  printDoc,
} from "./ui.js";
const $ = (s) => document.querySelector(s),
  panel = $("#panel"),
  body = $("#panelBody");
function stored(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("lotika:" + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key, val) {
  localStorage.setItem("lotika:" + key, JSON.stringify(val));
}
let catalog = [],
  category = "",
  favOnly = false,
  live = false,
  vat = 0;
const favorites = new Set(stored("favorites", []));
let cart = stored("cart", []),
  requestKey = stored("request", null);
const channel = new URLSearchParams(location.search).get("source");
const channels = ["depot", "facebook", "instagram", "whatsapp"];
if (channels.includes(channel))
  sessionStorage.setItem("lotika:source", channel);
const categories = {
  "Boîtes & barquettes": "tray",
  "Gobelets & couvercles": "cup",
  "Films & rouleaux": "film",
  "Sacs & sachets": "bag",
};
const lookup = (sku) => catalog.find((p) => p.sku === sku);
const price = (p, t) => (t === "pallet" ? p.palletPrice : p.packPrice);
const factor = (p, t) => (t === "pallet" ? p.packs : 1);
const subtotal = () =>
  cart.reduce((s, l) => s + l.qty * price(lookup(l.sku), l.type), 0);
const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
function updateCart() {
  save("cart", cart);
  requestKey = null;
  save("request", null);
  badge();
}
function badge() {
  $("#cartN").textContent = cart.reduce((s, l) => s + l.qty, 0);
}
function modal(title, html) {
  $("#panelTitle").textContent = title;
  body.innerHTML = html;
  if (!panel.open) panel.showModal();
  body.scrollTop = 0;
}
function empty(s) {
  return '<div class="empty">' + esc(s) + "</div>";
}
let timer;
function toast(s) {
  $("#toast").textContent = s;
  $("#toast").classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => $("#toast").classList.remove("show"), 2600);
}
function render() {
  const query = $("#search").value.trim().toLocaleLowerCase("fr");
  const list = catalog.filter(
    (p) =>
      (!category || p.category === category) &&
      (!favOnly || favorites.has(p.sku)) &&
      [p.sku, p.name, p.variant, p.category]
        .join(" ")
        .toLocaleLowerCase("fr")
        .includes(query),
  );
  if ($("#sort").value === "price")
    list.sort((a, b) => a.packPrice - b.packPrice);
  if ($("#sort").value === "name")
    list.sort((a, b) => a.name.localeCompare(b.name, "fr"));
  $("#count").textContent =
    list.length + " référence" + (list.length === 1 ? "" : "s");
  $("#filters").innerHTML = [
    ["", "grid"],
    ...Array.from(new Set(catalog.map((p) => p.category)), (c) => [
      c,
      categories[c] || "box",
    ]),
  ]
    .map(
      ([name, i]) =>
        '<button data-cat="' +
        esc(name) +
        '" class="filter ' +
        (category === name ? "active" : "") +
        '" aria-pressed="' +
        (category === name) +
        '">' +
        icon(i) +
        (name || "Tous les produits") +
        "</button>",
    )
    .join("");
  $("#favFilter").setAttribute("aria-pressed", favOnly);
  $("#products").innerHTML =
    list
      .map(
        (p) =>
          '<article class="card"><div class="product-img"><button class="photo" data-product="' +
          p.sku +
          '" aria-label="Voir ' +
          esc(p.name) +
          '"><img src="./assets/lot-' +
          p.image +
          '.webp" alt="' +
          esc(p.name) +
          '"></button><span class="sku">' +
          esc(p.sku) +
          '</span><button class="fav ' +
          (favorites.has(p.sku) ? "on" : "") +
          '" data-fav="' +
          p.sku +
          '" aria-label="Favori · ' +
          esc(p.name) +
          '" aria-pressed="' +
          favorites.has(p.sku) +
          '">' +
          icon("heart") +
          '</button></div><div class="card-info"><div class="category">' +
          esc(p.category) +
          '</div><button class="product-name" data-product="' +
          p.sku +
          '">' +
          esc(p.name) +
          "</button><p>" +
          esc(p.variant) +
          '</p><span class="packnote">' +
          icon("box") +
          "Fardeau de " +
          num(p.units) +
          " " +
          unit(p) +
          '</span><div class="card-buy"><div><b>' +
          money(p.packPrice) +
          '</b><small> / fardeau</small></div><button class="add" data-product="' +
          p.sku +
          '" aria-label="Choisir le conditionnement de ' +
          esc(p.name) +
          '">' +
          icon("plus") +
          "</button></div></div></article>",
      )
      .join("") || empty("Aucune référence pour cette sélection.");
}
function available(p) {
  if (p.paused) return 0;
  return (
    p.stock -
    cart
      .filter((l) => l.sku === p.sku)
      .reduce((s, l) => s + l.qty * factor(p, l.type), 0)
  );
}
function detail(sku) {
  const p = lookup(sku);
  modal(
    "Fiche produit",
    '<img class="detail-photo" src="./assets/lot-' +
      p.image +
      '.webp" alt="' +
      esc(p.name) +
      '"><div class="category">' +
      esc(p.category) +
      " · " +
      p.sku +
      '</div><h3 class="big">' +
      esc(p.name) +
      "</h3><p>" +
      esc(p.variant) +
      '</p><label>Conditionnement<select id="type"><option value="pack">Fardeau de ' +
      num(p.units) +
      " " +
      unit(p) +
      '</option><option value="pallet">Palette de ' +
      num(p.packs) +
      ' fardeaux</option></select></label><div id="tier"></div><form id="addForm"><label>Quantité<input id="qty" type="number" min="1" max="9999" value="1" required></label><p id="quote" aria-live="polite"></p><button class="primary">Ajouter au panier ' +
      icon("plus") +
      "</button></form>",
  );
  if (p.handling || p.paused) {
    const note = document.createElement("p");
    note.className = "note";
    note.textContent = [
      p.paused ? "Prise de commandes suspendue." : "",
      p.handling,
    ]
      .filter(Boolean)
      .join(" ");
    $("#tier").before(note);
  }
  const sheet = document.createElement("a");
  sheet.className = "catalog-link";
  sheet.textContent = "Voir la fiche technique complète ↗";
  sheet.href = "./produits/" + encodeURIComponent(p.sku.toLowerCase()) + "/";
  $("#addForm").after(sheet);
  const sync = () => {
    const t = $("#type").value,
      n = Number($("#qty").value),
      size = factor(p, t),
      max = Math.max(0, Math.floor(available(p) / size));
    $("#qty").max = Math.min(9999, max);
    $("#tier").innerHTML =
      '<p class="summary">' +
      money(price(p, t)) +
      " / " +
      packLabel(t).toLowerCase() +
      "<small>" +
      money(price(p, t) / (size * p.units)) +
      " par unité · " +
      num(size * p.units) +
      " unités</small></p>";
    $("#quote").textContent =
      "Disponible à ajouter : " +
      num(max) +
      " · Total : " +
      money(n * price(p, t));
    $("#addForm button").disabled = max < 1;
  };
  $("#type").onchange = sync;
  $("#qty").oninput = sync;
  sync();
  $("#addForm").onsubmit = (e) => {
    e.preventDefault();
    const t = $("#type").value,
      n = Number($("#qty").value);
    if (!Number.isInteger(n) || n < 1 || n * factor(p, t) > available(p))
      return;
    const item = cart.find((l) => l.sku === sku && l.type === t);
    if (item) item.qty += n;
    else cart.push({ sku, type: t, qty: n });
    updateCart();
    panel.close();
    toast("Ajouté au panier");
  };
}
function cartView() {
  modal(
    "Mon panier",
    cart.length
      ? cart
          .map((l, i) => {
            const p = lookup(l.sku);
            return (
              '<div class="basket-line"><img src="./assets/lot-' +
              p.image +
              '.webp" alt=""><div><b>' +
              esc(p.name) +
              "</b><small>" +
              packLabel(l.type) +
              " · " +
              money(price(p, l.type)) +
              '</small><div class="step"><button data-minus="' +
              i +
              '" aria-label="Diminuer">−</button>' +
              num(l.qty) +
              '<button data-plus="' +
              i +
              '" aria-label="Augmenter">+</button><button class="link" data-remove="' +
              i +
              '">Retirer</button></div></div><strong>' +
              money(l.qty * price(p, l.type)) +
              "</strong></div>"
            );
          })
          .join("") +
          '<div class="total">Marchandises <b>' +
          money(subtotal()) +
          '</b></div><button class="primary" id="toCheckout">Passer commande ' +
          icon("arrow") +
          "</button>"
      : empty(
          "Votre panier est vide. Sélectionnez un produit dans le catalogue.",
        ),
  );
  if ($("#toCheckout")) $("#toCheckout").onclick = checkout;
}
const input = (label, name, attrs = "") =>
  "<label>" + label + '<input name="' + name + '" ' + attrs + "></label>";
function checkout() {
  modal(
    "Coordonnées professionnelles",
    '<form id="checkout"><p class="note">' +
      (live
        ? "Pilote · un commercial doit confirmer la disponibilité et les conditions avant expédition."
        : "Essai sur cet appareil · aucune demande ne sera transmise. Utilisez des coordonnées fictives.") +
      "</p>" +
      input(
        "Entreprise ou commerce",
        "company",
        'required maxlength="150" autocomplete="organization"',
      ) +
      input(
        "Nom du contact",
        "contact",
        'required maxlength="100" autocomplete="name"',
      ) +
      input(
        "Mobile algérien",
        "phone",
        'type="tel" required placeholder="0550 00 00 00" maxlength="30" autocomplete="tel"',
      ) +
      input("NIF (facultatif)", "nif", 'maxlength="30"') +
      input("Commune", "commune", 'required maxlength="80"') +
      '<label>Réception<select name="mode"><option value="pickup">Retrait à Semmar · gratuit</option><option value="delivery">Livraison sur Alger · 800 DA simulés</option></select></label><label id="addressRow" hidden>Adresse de livraison<input name="address" maxlength="250"></label><div class="total">Total TTC indicatif <b id="due"></b></div><p class="error" id="error" role="alert"></p><button class="primary">Valider la demande ' +
      icon("arrow") +
      "</button></form>",
  );
  const f = $("#checkout"),
    profile = stored("profile", {});
  for (const [name, value] of Object.entries(profile))
    if (f.elements[name]) f.elements[name].value = value;
  if (!live) {
    const sample = document.createElement("button");
    sample.type = "button";
    sample.className = "secondary";
    sample.textContent = "Remplir avec un commerce fictif";
    f.querySelector(".note").after(sample);
    sample.onclick = () => {
      Object.entries({
        company: "Comptoir Essai",
        contact: "Acheteur démo",
        phone: "0550000000",
        commune: "Kouba",
        address: "Adresse de démonstration",
      }).forEach(([k, v]) => (f.elements[k].value = v));
    };
  }
  const sync = () => {
    const delivery = f.elements.mode.value === "delivery";
    $("#addressRow").hidden = !delivery;
    f.elements.address.required = delivery;
    $("#due").textContent = money(
      Math.round((subtotal() + (delivery ? 800 : 0)) * (100 + vat)) / 100,
    );
  };
  f.elements.mode.onchange = sync;
  sync();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = f.querySelector("button.primary");
    btn.disabled = true;
    const c = Object.fromEntries(new FormData(f));
    if (!/^(?:0|\+213)[567]\d{8}$/.test(c.phone.replace(/[\s.-]/g, ""))) {
      $("#error").textContent = "Saisissez un numéro mobile algérien valide.";
      btn.disabled = false;
      return;
    }
    const lines = cart.map((l) => ({
      ...l,
      expectedPrice: price(lookup(l.sku), l.type),
    }));
    const signature = JSON.stringify([lines, c, vat]);
    if (requestKey?.signature !== signature) {
      requestKey = { signature, key: uid() };
      save("request", requestKey);
    }
    try {
      const result = await api("orders", "POST", {
        lines,
        customer: c,
        key: requestKey.key,
        expectedVat: vat,
        source: sessionStorage.getItem("lotika:source") || "direct",
      });
      const o = result.order;
      const list = stored("orders", []);
      if (!list.some((x) => x.id === o.id))
        list.unshift({ id: o.id, token: result.token });
      save("orders", list);
      cart = [];
      updateCart();
      viewOrder(o);
      catalog = await api("catalog");
      render();
    } catch (err) {
      const el = $("#error");
      if (el) el.textContent = err.message;
      else toast(err.message);
    } finally {
      btn.disabled = false;
    }
  };
}
function viewOrder(o) {
  modal(
    "Commande " + o.id,
    progress(o.status) +
      documentHTML(o) +
      '<button class="primary" id="print">Imprimer / enregistrer en PDF</button> <button class="secondary" id="again">Reprendre ces articles</button>',
  );
  $("#print").onclick = () => printDoc(o);
  $("#again").onclick = () => {
    const next = cart.map((l) => ({ ...l }));
    for (const l of o.lines) {
      const p = lookup(l.sku);
      if (!p || p.paused) {
        toast("Référence indisponible : " + l.sku);
        return;
      }
      const held = next
        .filter((x) => x.sku === l.sku)
        .reduce((s, x) => s + x.qty * factor(p, x.type), 0);
      if (held + l.qty * factor(p, l.type) > p.stock) {
        toast("Stock insuffisant pour " + p.name);
        return;
      }
      const old = next.find((x) => x.sku === l.sku && x.type === l.type);
      if (old) old.qty += l.qty;
      else next.push({ sku: l.sku, type: l.type, qty: l.qty });
    }
    cart = next;
    updateCart();
    cartView();
  };
}
async function orders() {
  const list = [...stored("orders", []), ...stored("simulations", [])];
  modal(
    "Mes commandes",
    list
      .map(
        (o, i) =>
          '<button class="order-btn" data-order="' +
          i +
          '"><b>' +
          esc(o.id) +
          "</b><span>Consulter " +
          icon("arrow") +
          "</span></button>",
      )
      .join("") ||
      empty("Les commandes passées depuis cet appareil apparaîtront ici."),
  );
  body.querySelectorAll("[data-order]").forEach(
    (b) =>
      (b.onclick = async () => {
        try {
          const item = list[Number(b.dataset.order)];
          viewOrder(item.token ? await api("lookup", "POST", item) : item);
        } catch (err) {
          toast(err.message);
        }
      }),
  );
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if ("cat" in d) {
    category = d.cat;
    render();
  }
  if (d.product) detail(d.product);
  if (d.fav) {
    favorites.has(d.fav) ? favorites.delete(d.fav) : favorites.add(d.fav);
    save("favorites", [...favorites]);
    render();
  }
  for (const action of ["plus", "minus", "remove"])
    if (action in d) {
      const i = Number(d[action]),
        l = cart[i];
      if (
        action === "plus" &&
        available(lookup(l.sku)) < factor(lookup(l.sku), l.type)
      ) {
        toast("Stock disponible atteint");
        return;
      }
      if (action === "remove" || (action === "minus" && l.qty === 1))
        cart.splice(i, 1);
      else l.qty += action === "plus" ? 1 : -1;
      updateCart();
      cartView();
    }
});
$("#search").oninput = () => {
  render();
  if ($("#search").value) $("#catalogue").scrollIntoView({ block: "start" });
};
$("#sort").onchange = render;
$("#favFilter").onclick = () => {
  favOnly = !favOnly;
  render();
};
$("#cart").onclick = cartView;
document.querySelector("[data-open-cart]").onclick = cartView;
$("#close").onclick = () => panel.close();
panel.onclick = (e) => {
  if (e.target === panel) panel.close();
};
icons();
try {
  live = (await runtime) === "server";
  catalog = await api("catalog");
  vat = (await api("terms")).vat;
  prepareStorefront(catalog);
  setupInstall();
  const privateLink = new URLSearchParams(location.hash.slice(1));
  if (live && privateLink.has("suivi") && privateLink.has("cle")) {
    const item = {
      id: privateLink.get("suivi"),
      token: privateLink.get("cle"),
    };
    history.replaceState(null, "", location.pathname + location.search);
    try {
      const o = await api("lookup", "POST", item);
      const list = stored("orders", []);
      if (!list.some((x) => x.id === item.id)) save("orders", [item, ...list]);
      viewOrder(o);
    } catch (err) {
      toast(err.message);
    }
  }
  cart = cart.filter(
    (l) =>
      lookup(l.sku) &&
      ["pack", "pallet"].includes(l.type) &&
      Number.isInteger(l.qty) &&
      l.qty > 0,
  );
  badge();
  render();
  const q = new URLSearchParams(location.search);
  if (q.get("sku") && lookup(q.get("sku"))) detail(q.get("sku"));
  else if (q.get("famille")) {
    category = q.get("famille");
    render();
    $("#catalogue").scrollIntoView();
  } else if (q.get("action") === "panier") cartView();
  else if (q.get("action") === "commandes") await orders();
  else if (q.get("action") === "favoris") {
    favOnly = true;
    render();
    $("#catalogue").scrollIntoView();
  } else if (q.get("commande")) {
    const item =
      stored("orders", []).find((o) => o.id === q.get("commande")) ||
      stored("simulations", []).find((o) => o.id === q.get("commande"));
    if (item) viewOrder(item.token ? await api("lookup", "POST", item) : item);
  }
} catch (e) {
  $("#products").innerHTML = empty(
    "Chargement impossible. Actualisez la page.",
  );
}
