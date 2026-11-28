import {
  api,
  runtime,
  root,
  esc,
  num,
  money,
  statusNames,
  documentHTML,
  printDoc,
  icon,
  icons,
} from "./ui.js";
import { progress } from "./storefront.js";
const $ = (s) => document.querySelector(s);
const modules = {
  tableau: ["chart", "Vue d’ensemble"],
  commandes: ["receipt", "Commandes"],
  stock: ["box", "Stock et tarifs"],
  clients: ["user", "Clients professionnels"],
  reglages: ["settings", "Facturation"],
};
const next = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};
const verbs = {
  confirmed: "Confirmer après appel",
  shipped: "Marquer expédiée",
  delivered: "Marquer livrée",
  cancelled: "Annuler la demande",
};
let orders = [],
  products = [],
  seller = {},
  demo = false,
  section = "tableau";
const fmtDate = (d) =>
  new Date(d).toLocaleDateString("fr-DZ", { day: "numeric", month: "short" });
const label = (s) =>
  `<span class="status ${esc(s)}">${esc(statusNames[s])}</span>`;
const feedback = (text) => ($("#message").textContent = text);
function popup(title, content) {
  $("#editTitle").textContent = title;
  $("#panelBody").innerHTML = content;
  if (!$("#editor").open) $("#editor").showModal();
}
$("#close").onclick = () => $("#editor").close();
function csvDownload(name, rows) {
  const cell = (v) =>
    '"' +
    String(v ?? "")
      .replace(/^[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  const url = URL.createObjectURL(
    new Blob(
      ["\uFEFF" + rows.map((row) => row.map(cell).join(";")).join("\r\n")],
      { type: "text/csv;charset=utf-8" },
    ),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function held(p) {
  return orders
    .filter((o) => ["pending", "confirmed"].includes(o.status))
    .flatMap((o) => o.lines)
    .filter((l) => l.sku === p.sku)
    .reduce((sum, l) => sum + l.qty * l.packs, 0);
}
function orderTable(list) {
  return list.length
    ? `<div class="table-wrap"><table><thead><tr><th>Commande</th><th>Commerce</th><th>Statut</th><th>Total TTC</th><th></th></tr></thead><tbody>${list.map((o) => `<tr><td><b>${esc(o.id)}</b><small>${fmtDate(o.created)}</small></td><td>${esc(o.customer.company)}<small>${esc(o.customer.commune)}</small></td><td>${label(o.status)}</td><td>${money(o.total)}</td><td><button class="table-action" data-order="${esc(o.id)}">Ouvrir →</button></td></tr>`).join("")}</tbody></table></div>`
    : '<p class="empty">Aucune commande dans cette sélection.</p>';
}
function dashboard() {
  const shipped = orders.filter((o) => o.status === "delivered"),
    pending = orders.filter((o) => o.status === "pending");
  const stock = products.reduce((s, p) => s + p.stock, 0);
  const stats = [
    [
      money(shipped.reduce((s, o) => s + o.total, 0)),
      "Montant livré TTC",
      "chart",
    ],
    [String(pending.length), "Demandes à rappeler", "phone"],
    [
      String(orders.filter((o) => o.status === "confirmed").length),
      "À préparer",
      "layers",
    ],
    [num(stock), "Fardeaux disponibles", "box"],
  ];
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + i);
    const sum = orders
      .filter(
        (o) =>
          o.status !== "cancelled" &&
          new Date(o.created).toDateString() === date.toDateString(),
      )
      .reduce((s, o) => s + o.total, 0);
    return { date, sum };
  });
  const max = Math.max(1, ...days.map((d) => d.sum));
  return `<div class="kpis">${stats.map(([v, k, i]) => `<article><i>${icon(i)}</i><small>${k}</small><strong>${v}</strong></article>`).join("")}</div><div class="desk-grid"><section class="surface"><div class="box-title"><div><p class="kicker">ACTIVITÉ COMMERCIALE</p><h2>Demandes sur 7 jours</h2></div><small>DA TTC</small></div><div class="bars">${days.map(({ date, sum }) => `<div><span>${num(sum)}</span><i style="--h:${Math.max(2, Math.round((100 * sum) / max))}%"></i><small>${fmtDate(date)}</small></div>`).join("")}</div></section><section class="surface"><p class="kicker">PRÉPARATION</p><h2>Couverture de stock</h2>${products
    .slice()
    .sort((a, b) => a.stock / a.packs - b.stock / b.packs)
    .slice(0, 3)
    .map(
      (p) =>
        `<button class="coverage" data-edit="${p.sku}"><span>${esc(p.name)}<small>${num(p.stock)} fardeaux disponibles</small></span><b>${Math.floor(p.stock / p.packs)} pal.</b></button>`,
    )
    .join(
      "",
    )}</section></div><section class="surface"><div class="box-title"><h2>Dernières commandes</h2><a href="#commandes">Toutes les commandes →</a></div>${orderTable(orders.slice(0, 5))}</section>`;
}
function orderScreen() {
  return `<section class="surface"><div class="toolbar"><input id="findOrder" type="search" class="tool-input" placeholder="N° de commande, commerce ou commune" aria-label="Rechercher une commande"><select id="orderStatus" aria-label="Filtrer le statut"><option value="">Tous les statuts</option>${Object.entries(
    statusNames,
  )
    .map(([k, v]) => `<option value="${k}">${v}</option>`)
    .join(
      "",
    )}</select><button class="light-btn" id="exportOrders">Exporter le CSV</button></div><div id="orderTable"></div></section>`;
}
function inventoryScreen() {
  return `<section class="surface"><div class="toolbar"><input type="search" class="tool-input" id="findSku" placeholder="Produit ou référence" aria-label="Rechercher dans le stock"><button class="light-btn" id="exportStock">Exporter le stock</button><button class="pill-dark" id="importStock">Importer un relevé</button></div><div id="stocks"></div></section>`;
}
function customerGroups() {
  const map = new Map();
  for (const o of orders) {
    const key = [o.customer.company, o.customer.phone].join("|");
    if (!map.has(key)) map.set(key, { customer: o.customer, orders: [] });
    map.get(key).orders.push(o);
  }
  return [...map.values()].sort((a, b) => b.orders.length - a.orders.length);
}
function render() {
  const raw = location.hash.slice(1);
  section = Object.hasOwn(modules, raw) ? raw : "tableau";
  $("#title").textContent = modules[section][1];
  document.title = modules[section][1] + " · Bureau Lotika";
  $("#sections").innerHTML = Object.entries(modules)
    .map(
      ([id, [i, name]]) =>
        `<a href="#${id}" ${id === section ? 'aria-current="page"' : ""}>${icon(i)}${name}</a>`,
    )
    .join("");
  $("#screen").innerHTML = {
    tableau: dashboard,
    commandes: orderScreen,
    stock: inventoryScreen,
    clients: () =>
      '<section class="surface"><input type="search" id="findClient" class="tool-input" placeholder="Commerce ou commune" aria-label="Rechercher un client"><div id="clients"></div></section>',
    reglages: () =>
      '<section class="surface"><h2>Émetteur des documents</h2><p>Les prochaines commandes utiliseront ces coordonnées et ce taux de TVA.</p><form class="form-stack" id="seller"></form></section>',
  }[section]();
  if (section === "commandes") {
    const matches = () =>
      orders.filter(
        (o) =>
          (!$("#orderStatus").value || o.status === $("#orderStatus").value) &&
          [o.id, o.customer.company, o.customer.commune]
            .join(" ")
            .toLowerCase()
            .includes($("#findOrder").value.trim().toLowerCase()),
      );
    const draw = () => ($("#orderTable").innerHTML = orderTable(matches()));
    $("#orderStatus").onchange = draw;
    $("#findOrder").oninput = draw;
    draw();
    $("#exportOrders").onclick = () =>
      csvDownload("lotika-commandes.csv", [
        ["Commande", "Commerce", "Statut", "Total TTC", "Source"],
        ...matches().map((o) => [
          o.id,
          o.customer.company,
          statusNames[o.status],
          o.total,
          o.source,
        ]),
      ]);
  }
  if (section === "stock") {
    const draw = () => {
      const q = $("#findSku").value.toLowerCase();
      $("#stocks").innerHTML =
        `<div class="table-wrap"><table><thead><tr><th>Référence</th><th>Disponible</th><th>Réservé</th><th>Fardeau HT</th><th>Palette HT</th><th></th></tr></thead><tbody>${products
          .filter((p) => (p.name + p.sku).toLowerCase().includes(q))
          .map(
            (p) =>
              `<tr><td><b>${esc(p.name)}</b><small>${p.sku}${p.paused ? " · Vente suspendue" : ""}</small></td><td>${num(p.stock)}</td><td>${num(held(p))}</td><td>${money(p.packPrice)}</td><td>${money(p.palletPrice)}</td><td><button class="table-action" data-edit="${p.sku}">Modifier</button></td></tr>`,
          )
          .join("")}</tbody></table></div>`;
    };
    draw();
    $("#findSku").oninput = draw;
    $("#exportStock").onclick = () => {
      const rows = [
        ["sku", "stock", "packPrice", "palletPrice"],
        ...products.map((p) => [
          p.sku,
          p.stock + held(p),
          p.packPrice,
          p.palletPrice,
        ]),
      ];
      const a = document.createElement("a"),
        u = URL.createObjectURL(
          new Blob([rows.map((r) => r.join(";")).join("\n")], {
            type: "text/csv",
          }),
        );
      a.href = u;
      a.download = "lotika-stock.csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
    };
    $("#importStock").onclick = importForm;
  }
  if (section === "clients") {
    const groups = customerGroups(),
      draw = () => {
        const q = $("#findClient").value.toLowerCase();
        $("#clients").innerHTML =
          groups
            .map((g, i) => [g, i])
            .filter(([g]) =>
              (g.customer.company + g.customer.commune)
                .toLowerCase()
                .includes(q),
            )
            .map(
              ([g, i]) =>
                `<button class="coverage" data-client="${i}"><span><b>${esc(g.customer.company)}</b><small>${esc(g.customer.commune)} · ${g.orders.length} commande(s)</small></span><span>Historique →</span></button>`,
            )
            .join("") || "<p>Aucun commerce dans cette sélection.</p>";
      };
    draw();
    $("#findClient").oninput = draw;
  }
  if (section === "reglages") {
    $("#seller").innerHTML =
      Object.entries({
        company: "Raison sociale",
        address: "Adresse",
        rc: "Registre du commerce",
        nif: "NIF",
        ai: "Article d’imposition",
        nis: "NIS",
        vat: "TVA (%)",
      })
        .map(
          ([k, v]) =>
            `<label>${v}<input name="${k}" value="${esc(seller[k])}" ${k === "vat" ? 'type="number" min="0" max="100" step="0.01" required' : 'maxlength="200"'}></label>`,
        )
        .join("") + '<button class="pill-dark">Enregistrer</button>';
    $("#seller").onsubmit = async (e) => {
      e.preventDefault();
      const body = Object.fromEntries(new FormData(e.target));
      body.vat = Number(body.vat);
      try {
        await api("admin/seller", "POST", body);
        await load();
        feedback("Paramètres enregistrés.");
      } catch (err) {
        feedback(err.message);
      }
    };
  }
}
async function load() {
  [orders, products, seller] = await Promise.all([
    api("admin/orders"),
    api("catalog"),
    api("admin/seller"),
  ]);
  $("#workspace").hidden = false;
  $("#login").hidden = true;
  $("#logout").hidden = demo;
  render();
}
function editStock(sku) {
  const p = products.find((x) => x.sku === sku),
    reserved = held(p);
  popup(
    p.name,
    `<p>${esc(p.sku)} · ${reserved} fardeaux réservés</p><form id="changeStock" class="form-stack"><label>Stock physique (réservations incluses)<input required name="stock" type="number" min="${reserved}" value="${p.stock + reserved}"></label><label>Fardeau HT (DA)<input required name="packPrice" type="number" min="1" value="${p.packPrice}"></label><label>Palette HT (DA)<input required name="palletPrice" type="number" min="1" value="${p.palletPrice}"></label><label>Instruction de préparation<textarea name="handling" maxlength="350" rows="2">${esc(p.handling || "")}</textarea></label><label>Prise de commandes<select name="paused"><option value="no">Ouverte</option><option value="yes" ${p.paused ? "selected" : ""}>Suspendue</option></select></label><button class="pill-dark">Enregistrer les modifications</button><p role="status"></p></form>`,
  );
  $("#changeStock").onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    try {
      await api("admin/stock", "POST", {
        rows: [
          {
            sku,
            handling: data.handling.trim(),
            paused: data.paused === "yes",
            stock: +data.stock,
            packPrice: +data.packPrice,
            palletPrice: +data.palletPrice,
          },
        ],
      });
      $("#editor").close();
      await load();
      feedback("Stock et tarifs enregistrés.");
    } catch (err) {
      $("#changeStock p").textContent = err.message;
    }
  };
}
function importForm() {
  popup(
    "Importer le stock physique",
    '<form id="upload" class="form-stack"><p>Utilisez le CSV exporté depuis le stock. Un relevé met à jour toutes ses lignes ensemble.</p><label>Fichier fournisseur<input id="file" type="file" accept=".csv"></label><label>Relevé CSV<textarea id="csv" required rows="7" placeholder="sku;stock;packPrice;palletPrice"></textarea></label><button class="pill-dark">Appliquer le relevé</button><p role="status"></p></form>',
  );
  $("#file").onchange = async (e) => {
    if (e.target.files[0]) $("#csv").value = await e.target.files[0].text();
  };
  $("#upload").onsubmit = async (e) => {
    e.preventDefault();
    try {
      const lines = $("#csv").value.trim().split(/\r?\n/);
      if (
        lines.shift().replace(/^\uFEFF/, "") !==
        "sku;stock;packPrice;palletPrice"
      )
        throw Error("Vérifiez les quatre en-têtes du modèle.");
      const rows = lines.map((line) => {
        const [sku, ...n] = line.split(";");
        if (n.length !== 3 || !n.every((v) => /^\d+$/.test(v)))
          throw Error("Ligne incorrecte : " + line);
        return { sku, stock: +n[0], packPrice: +n[1], palletPrice: +n[2] };
      });
      await api("admin/stock", "POST", { rows });
      $("#editor").close();
      await load();
      feedback("Import enregistré.");
    } catch (err) {
      $("#upload p:last-child").textContent = err.message;
    }
  };
}
function orderDetail(o) {
  popup(
    o.id,
    `${progress(o.status)}<p>${label(o.status)} · ${esc(o.source || "direct")}</p>${documentHTML(o)}<div class="actions"><button class="light-btn" data-print>Imprimer / PDF</button>${!demo ? '<button class="light-btn" data-share>Lien de suivi privé</button>' : ""}${next[o.status].map((s) => `<button class="pill-dark" data-to="${s}">${verbs[s]}</button>`).join("")}</div><p id="detailMsg" role="status"></p>`,
  );
  $("#panelBody [data-print]").onclick = () => printDoc(o);
  const share = $("#panelBody [data-share]");
  if (share)
    share.onclick = async () => {
      try {
        const item = await api("admin/tracking", "POST", { id: o.id }),
          u = new URL(root);
        u.hash = new URLSearchParams({ suivi: item.id, cle: item.token });
        const field = document.createElement("input");
        field.readOnly = true;
        field.value = u.href;
        $("#detailMsg").replaceChildren(field);
        field.select();
      } catch (e) {
        $("#detailMsg").textContent = e.message;
      }
    };
  document.querySelectorAll("#editor [data-to]").forEach(
    (b) =>
      (b.onclick = async () => {
        if (
          b.dataset.to === "cancelled" &&
          !confirm("Annuler la commande et libérer les fardeaux ?")
        )
          return;
        b.disabled = true;
        try {
          await api("admin/status", "POST", { id: o.id, status: b.dataset.to });
          await load();
          orderDetail(orders.find((x) => x.id === o.id));
        } catch (e) {
          $("#detailMsg").textContent = e.message;
          b.disabled = false;
        }
      }),
  );
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.order)
    orderDetail(orders.find((o) => o.id === b.dataset.order));
  if (b.dataset.edit) editStock(b.dataset.edit);
  if (b.dataset.client) {
    const g = customerGroups()[+b.dataset.client];
    popup(
      g.customer.company,
      "<p>" +
        esc(g.customer.contact) +
        " · " +
        esc(g.customer.commune) +
        " · " +
        esc(g.customer.phone) +
        "</p>" +
        orderTable(g.orders),
    );
  }
});
$("#auth").onsubmit = async (e) => {
  e.preventDefault();
  try {
    await api("login", "POST", { password: e.target.password.value });
    e.target.reset();
    await load();
    feedback("");
  } catch (err) {
    feedback(err.message);
  }
};
$("#logout").onclick = async () => {
  await api("logout", "POST", {});
  location.reload();
};
$("#refresh").onclick = () =>
  load()
    .then(() => feedback("Données actualisées."))
    .catch((e) => feedback(e.message));
window.addEventListener("hashchange", () => {
  if (!$("#workspace").hidden) render();
});
document.addEventListener("visibilitychange", () => {
  if (
    !document.hidden &&
    !$("#workspace").hidden &&
    !$("#editor").open &&
    section !== "reglages"
  )
    load().catch((e) => feedback(e.message));
});
icons();
try {
  demo = (await runtime) === "demo";
  $("#mode").textContent = demo
    ? "Données de démonstration · cet appareil"
    : "Serveur partagé";
  await load();
} catch (e) {
  $("#login").hidden = demo;
  if (!e.message.includes("Connexion commerciale")) feedback(e.message);
}
