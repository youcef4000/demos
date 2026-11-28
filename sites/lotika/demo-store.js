/* GitHub Pages keeps the demonstration on this device. One IndexedDB transaction
   commits each business action, including the associated inventory movement. */
const seedUrl = new URL("./catalog.json", import.meta.url);
const productSeed = fetch(seedUrl).then((r) => {
  if (!r.ok) throw Error("Catalogue introuvable.");
  return r.json();
});
const database = new Promise((resolve, reject) => {
  const req = indexedDB.open("lotika-comptoir", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("demo");
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
const transitions = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};
const seller = {
  company: "Lotika · démonstration",
  address: "Semmar, Alger",
  nif: "",
  rc: "",
  ai: "",
  nis: "",
  vat: 0,
};

function reserve(s, input, date = new Date().toISOString()) {
  const existing = s.orders.find((o) => o.key === input.key);
  if (existing) return existing;
  if (input.expectedVat !== s.seller.vat)
    throw Error("Le taux de TVA a changé. Actualisez la boutique.");
  if (!input.lines.length) throw Error("Le panier est vide.");
  const lines = input.lines.map((line) => {
    const p = s.products.find((x) => x.sku === line.sku);
    const packs = line.type === "pallet" ? p?.packs : 1,
      price = line.type === "pallet" ? p?.palletPrice : p?.packPrice;
    if (
      !p ||
      p.paused ||
      !["pack", "pallet"].includes(line.type) ||
      !Number.isSafeInteger(line.qty) ||
      line.qty < 1 ||
      p.stock < packs * line.qty
    )
      throw Error("Stock insuffisant pour " + line.sku + ".");
    if (price !== line.expectedPrice)
      throw Error("Tarif modifié. Actualisez le catalogue.");
    p.stock -= packs * line.qty;
    return {
      sku: p.sku,
      name: p.name,
      type: line.type,
      qty: line.qty,
      packs,
      units: p.units * packs,
      price,
      amount: price * line.qty,
    };
  });
  const subtotal = lines.reduce((sum, l) => sum + l.amount, 0),
    fee = input.customer.mode === "delivery" ? 800 : 0;
  const tax = Math.round((subtotal + fee) * s.seller.vat) / 100;
  const o = {
    id: "D-" + String(++s.serial).padStart(5, "0"),
    token: crypto.randomUUID(),
    key: input.key,
    created: date,
    customer: input.customer,
    source: input.source,
    issuer: { ...s.seller },
    status: "pending",
    history: [{ status: "pending", date }],
    lines,
    subtotal,
    fee,
    tax,
    total: Math.round((subtotal + fee + tax) * 100) / 100,
  };
  s.orders.unshift(o);
  return o;
}
function advance(s, o, status, date = new Date().toISOString()) {
  if (o.status === status) return o;
  if (!transitions[o.status]?.includes(status))
    throw Error("Transition impossible.");
  if (status === "cancelled")
    for (const l of o.lines)
      s.products.find((p) => p.sku === l.sku).stock += l.qty * l.packs;
  if (status === "confirmed") {
    o.invoice = "F-D-" + String(++s.invoice).padStart(5, "0");
    o.invoicedAt = date;
  }
  o.status = status;
  o.history.push({ status, date });
  return o;
}
function initial(products) {
  const s = {
    products: structuredClone(products),
    seller: { ...seller },
    serial: 0,
    invoice: 0,
    orders: [],
  };
  const cases = [
    ["Épicerie du Marché", "Kouba", 0, 2, "delivered", 6],
    ["Comptoir Jasmin", "Draria", 1, 1, "delivered", 4],
    ["Distribution Atlas", "Birtouta", 2, 4, "shipped", 3],
    ["Épicerie du Marché", "Kouba", 4, 3, "confirmed", 2],
    ["Maison des Saveurs", "Hussein Dey", 3, 2, "pending", 1],
    ["Comptoir Jasmin", "Draria", 0, 1, "pending", 0],
  ];
  for (const [company, commune, index, qty, status, days] of cases) {
    const date = new Date(Date.now() - days * 86400000).toISOString(),
      p = products[index];
    const o = reserve(
      s,
      {
        key: crypto.randomUUID(),
        customer: {
          company,
          commune,
          contact: "Compte exemple",
          phone: "",
          address: "",
          nif: "",
          mode: "pickup",
        },
        expectedVat: 0,
        source: "exemple",
        lines: [{ sku: p.sku, type: "pack", qty, expectedPrice: p.packPrice }],
      },
      date,
    );
    for (const next of ["confirmed", "shipped", "delivered"]) {
      if (o.status === status) break;
      advance(s, o, next, date);
    }
  }
  return s;
}
async function transaction(fn) {
  const [db, seed] = await Promise.all([database, productSeed]);
  return new Promise((resolve, reject) => {
    const tx = db.transaction("demo", "readwrite"),
      store = tx.objectStore("demo"),
      read = store.get("state");
    let result, problem;
    read.onsuccess = () => {
      try {
        const state = read.result || initial(seed);
        result = fn(state);
        if (!read.result || result.write) store.put(state, "state");
      } catch (e) {
        problem = e;
        tx.abort();
      }
    };
    tx.oncomplete = () => resolve(result.value);
    tx.onabort = () =>
      reject(problem || tx.error || Error("Écriture interrompue."));
    tx.onerror = () => reject(problem || tx.error);
  });
}
export function demoApi(path, method, body = {}) {
  return transaction((s) => {
    if (path === "catalog") return { value: s.products };
    if (path === "terms") return { value: { vat: s.seller.vat } };
    if (path === "orders") {
      const o = reserve(s, body);
      return { value: { order: o, token: o.token }, write: true };
    }
    if (path === "lookup") {
      const o = s.orders.find(
        (x) => x.id === body.id && x.token === body.token,
      );
      if (!o) throw Error("Commande introuvable sur cet appareil.");
      return { value: o };
    }
    if (path === "admin/orders") return { value: s.orders };
    if (path === "admin/seller") {
      if (method === "POST") {
        if (
          !body.company?.trim() ||
          !body.address?.trim() ||
          !Number.isFinite(body.vat) ||
          body.vat < 0 ||
          body.vat > 100
        )
          throw Error(
            "Renseignez la raison sociale, l’adresse et une TVA valide.",
          );
        s.seller = { ...body };
      }
      return { value: s.seller, write: method === "POST" };
    }
    if (path === "admin/status") {
      const o = s.orders.find((x) => x.id === body.id);
      if (!o) throw Error("Commande introuvable.");
      return { value: advance(s, o, body.status), write: true };
    }
    if (path === "admin/stock") {
      const seen = new Set();
      if (!body.rows?.length) throw Error("Aucune ligne de stock.");
      for (const row of body.rows) {
        const p = s.products.find((x) => x.sku === row.sku);
        if (
          !p ||
          seen.has(row.sku) ||
          ![row.stock, row.packPrice, row.palletPrice].every(
            Number.isSafeInteger,
          ) ||
          row.stock < 0 ||
          row.packPrice <= 0 ||
          row.palletPrice <= 0
        )
          throw Error("Ligne incorrecte : " + row.sku);
        const held = s.orders
          .filter((o) => ["pending", "confirmed"].includes(o.status))
          .flatMap((o) => o.lines)
          .filter((l) => l.sku === row.sku)
          .reduce((a, l) => a + l.packs * l.qty, 0);
        if (row.stock < held)
          throw Error("Stock physique inférieur aux réservations : " + row.sku);
        if (row.handling !== undefined || row.paused !== undefined) {
          if (
            typeof row.handling !== "string" ||
            row.handling.length > 350 ||
            typeof row.paused !== "boolean"
          )
            throw Error("Fiche logistique invalide.");
          p.handling = row.handling.trim();
          p.paused = row.paused;
        }
        p.stock = row.stock - held;
        p.packPrice = row.packPrice;
        p.palletPrice = row.palletPrice;
        seen.add(p.sku);
      }
      return { value: s.products, write: true };
    }
    throw Error("Action indisponible dans cette démo.");
  });
}
