import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { readFile, mkdir, stat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { join, resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const site = fileURLToPath(new URL("../../sites/lotika/", import.meta.url));
const data = resolve(
  process.env.DATA_DIR || new URL("./data/", import.meta.url).pathname,
);
await mkdir(data, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(join(data, "pilot.sqlite"));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS products(sku TEXT PRIMARY KEY, details TEXT NOT NULL, stock INTEGER NOT NULL, packPrice INTEGER NOT NULL, palletPrice INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, key TEXT UNIQUE NOT NULL, fingerprint TEXT NOT NULL, token TEXT UNIQUE NOT NULL, body TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings(name TEXT PRIMARY KEY, body TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS counters(name TEXT PRIMARY KEY,n INTEGER NOT NULL);`);
const seed = JSON.parse(await readFile(join(site, "catalog.json"), "utf8"));
function tx(fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
tx(() => {
  for (const p of seed)
    db.prepare("INSERT OR IGNORE INTO products VALUES(?,?,?,?,?)").run(
      p.sku,
      JSON.stringify(p),
      p.stock,
      p.packPrice,
      p.palletPrice,
    );
});
const events = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};
const hash = (s) => createHash("sha256").update(s).digest();
function fail(code, message) {
  throw Object.assign(Error(message), { codeHTTP: code });
}
function positive(n, max = 100000000) {
  return Number.isSafeInteger(n) && n > 0 && n <= max;
}
function nextId(type) {
  const { n } = db
    .prepare(
      "INSERT INTO counters VALUES(?,1) ON CONFLICT(name) DO UPDATE SET n=n+1 RETURNING n",
    )
    .get(type);
  return type + "-" + String(n).padStart(6, "0");
}
function product(row) {
  return {
    ...JSON.parse(row.details),
    stock: row.stock,
    packPrice: row.packPrice,
    palletPrice: row.palletPrice,
  };
}
function allProducts() {
  return db.prepare("SELECT * FROM products ORDER BY rowid").all().map(product);
}
function customer(input = {}) {
  const c = {};
  for (const [key, limit] of Object.entries({
    company: 150,
    contact: 100,
    phone: 30,
    commune: 80,
    address: 250,
    nif: 30,
    mode: 10,
  })) {
    if (typeof input[key] !== "string" || input[key].length > limit)
      fail(400, "Coordonnées incomplètes ou trop longues.");
    c[key] = input[key].trim();
  }
  if (
    !c.company ||
    !c.contact ||
    !c.commune ||
    !/^(?:0|\+213)[567]\d{8}$/.test(c.phone.replace(/[\s.-]/g, "")) ||
    !["pickup", "delivery"].includes(c.mode) ||
    (c.mode === "delivery" && !c.address)
  )
    fail(
      400,
      "Vérifiez les coordonnées, le mobile algérien et l’adresse de livraison.",
    );
  return c;
}
const defaultSeller = {
  company: "Lotika · vendeur pilote",
  address: "Semmar, Alger",
  rc: "",
  nif: "",
  ai: "",
  nis: "",
  vat: 0,
};
function seller() {
  const row = db.prepare("SELECT body FROM settings WHERE name='seller'").get();
  return row ? JSON.parse(row.body) : defaultSeller;
}
function saveSeller(input) {
  const profile = {};
  for (const k of ["company", "address", "rc", "nif", "ai", "nis"]) {
    if (typeof input[k] !== "string" || input[k].length > 200)
      fail(400, "Identité vendeur invalide.");
    profile[k] = input[k].trim();
  }
  if (
    !profile.company ||
    !profile.address ||
    !Number.isFinite(input.vat) ||
    input.vat < 0 ||
    input.vat > 100 ||
    Math.round(input.vat * 100) / 100 !== input.vat
  )
    fail(400, "Vérifiez le vendeur et le taux de TVA.");
  profile.vat = input.vat;
  db.prepare(
    "INSERT INTO settings VALUES('seller',?) ON CONFLICT(name) DO UPDATE SET body=excluded.body",
  ).run(JSON.stringify(profile));
  return profile;
}
function order(input) {
  const key = input.key;
  if (typeof key !== "string" || !/^[a-zA-Z0-9-]{20,80}$/.test(key))
    fail(400, "Identifiant de demande invalide.");
  const c = customer(input.customer);
  if (
    !Array.isArray(input.lines) ||
    !input.lines.length ||
    input.lines.length > 100
  )
    fail(400, "Panier vide ou trop volumineux.");
  const fingerprint = hash(JSON.stringify([c, input.lines])).toString("hex");
  return tx(() => {
    const existing = db.prepare("SELECT * FROM orders WHERE key=?").get(key);
    if (existing) {
      if (existing.fingerprint !== fingerprint)
        fail(409, "Cette demande a déjà été modifiée.");
      return { order: JSON.parse(existing.body), token: existing.token };
    }
    const lines = input.lines.map(({ sku, type, qty, expectedPrice }) => {
      if (
        typeof sku !== "string" ||
        !["pack", "pallet"].includes(type) ||
        !positive(qty, 9999)
      )
        fail(400, "Ligne de commande invalide.");
      const row = db.prepare("SELECT * FROM products WHERE sku=?").get(sku);
      if (!row) fail(400, "Référence inconnue.");
      const p = product(row),
        packs = type === "pack" ? 1 : p.packs,
        price = type === "pack" ? p.packPrice : p.palletPrice;
      if (p.paused)
        fail(409, "Prise de commandes suspendue pour " + p.name + ".");
      if (price !== expectedPrice)
        fail(409, "Un tarif a changé. Actualisez le panier.");
      if (row.stock < qty * packs)
        fail(409, "Quantité indisponible pour " + p.name + ".");
      db.prepare("UPDATE products SET stock=stock-? WHERE sku=?").run(
        qty * packs,
        sku,
      );
      return {
        sku,
        name: p.name + " · " + p.variant,
        type,
        qty,
        packs,
        units: p.units * packs,
        price,
        amount: qty * price,
      };
    });
    const subtotal = lines.reduce((a, l) => a + l.amount, 0),
      fee = c.mode === "pickup" ? 0 : 800;
    const issuer = seller(),
      tax = Math.round((subtotal + fee) * issuer.vat) / 100;
    if (input.expectedVat !== issuer.vat)
      fail(409, "La fiscalité a changé. Actualisez le catalogue.");
    const source = ["depot", "facebook", "instagram", "whatsapp"].includes(
      input.source,
    )
      ? input.source
      : "direct";
    const o = {
      issuer,
      tax,
      source,
      id: nextId("CMD"),
      status: "pending",
      created: new Date().toISOString(),
      customer: c,
      lines,
      subtotal,
      fee,
      total: Math.round((subtotal + fee + tax) * 100) / 100,
    };
    const token = randomBytes(32).toString("hex");
    db.prepare("INSERT INTO orders VALUES(?,?,?,?,?)").run(
      o.id,
      key,
      fingerprint,
      token,
      JSON.stringify(o),
    );
    return { order: o, token };
  });
}
function updateOrder(id, status) {
  return tx(() => {
    const row = db.prepare("SELECT body FROM orders WHERE id=?").get(id);
    if (!row) fail(404, "Commande introuvable.");
    const o = JSON.parse(row.body);
    if (o.status === status) return o;
    if (!events[o.status].includes(status)) fail(409, "Transition impossible.");
    if (status === "confirmed") {
      o.invoice = nextId("FAC");
      o.invoicedAt = new Date().toISOString();
    }
    if (status === "cancelled")
      for (const l of o.lines)
        db.prepare("UPDATE products SET stock=stock+? WHERE sku=?").run(
          l.qty * l.packs,
          l.sku,
        );
    o.status = status;
    db.prepare("UPDATE orders SET body=? WHERE id=?").run(
      JSON.stringify(o),
      id,
    );
    return o;
  });
}
function adjustStock(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 2000)
    fail(400, "Import vide ou trop long.");
  return tx(() => {
    const seen = new Set();
    for (const r of rows) {
      if (
        !r ||
        typeof r.sku !== "string" ||
        seen.has(r.sku) ||
        !Number.isSafeInteger(r.stock) ||
        r.stock < 0 ||
        r.stock > 1000000 ||
        !positive(r.packPrice) ||
        !positive(r.palletPrice)
      )
        fail(400, "Ligne de stock invalide ou doublon.");
      seen.add(r.sku);
      const row = db
        .prepare("SELECT details FROM products WHERE sku=?")
        .get(r.sku);
      if (!row) fail(400, "Référence inconnue : " + r.sku);
      if (r.handling !== undefined || r.paused !== undefined) {
        if (
          typeof r.handling !== "string" ||
          r.handling.length > 350 ||
          typeof r.paused !== "boolean"
        )
          fail(400, "Fiche logistique invalide.");
        const details = {
          ...JSON.parse(row.details),
          handling: r.handling.trim(),
          paused: r.paused,
        };
        db.prepare("UPDATE products SET details=? WHERE sku=?").run(
          JSON.stringify(details),
          r.sku,
        );
      }
      // The supplier supplies physical stock. Deduct all outstanding reservations.
      const reserved = db
        .prepare(
          "SELECT COALESCE(SUM(json_extract(l.value,'$.packs')*json_extract(l.value,'$.qty')),0) AS n FROM orders o,json_each(o.body,'$.lines') l WHERE json_extract(o.body,'$.status') IN ('pending','confirmed') AND json_extract(l.value,'$.sku')=?",
        )
        .get(r.sku).n;
      if (r.stock < reserved)
        fail(409, "Stock physique inférieur aux réservations pour " + r.sku);
      db.prepare(
        "UPDATE products SET stock=?, packPrice=?, palletPrice=? WHERE sku=?",
      ).run(r.stock - reserved, r.packPrice, r.palletPrice, r.sku);
    }
    return allProducts();
  });
}
const pass = process.env.LOTIKA_ADMIN_PASSWORD;
const sessions = new Map(),
  attempts = new Map(),
  orderAttempts = new Map();
function limit(map, id, max) {
  const now = Date.now(),
    old = map.get(id);
  if (!old || old.until < now) map.set(id, { n: 1, until: now + 600000 });
  else if (++old.n > max)
    fail(429, "Trop de tentatives. Réessayez dans dix minutes.");
}
setInterval(() => {
  for (const [k, v] of sessions) if (v < Date.now()) sessions.delete(k);
  for (const m of [attempts, orderAttempts])
    for (const [k, v] of m) if (v.until < Date.now()) m.delete(k);
}, 600000).unref();
async function read(req) {
  let size = 0;
  const parts = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 512000) fail(413, "Requête trop volumineuse.");
    parts.push(chunk);
  }
  try {
    const b = JSON.parse(Buffer.concat(parts));
    if (!b || typeof b !== "object") throw Error();
    return b;
  } catch {
    fail(400, "JSON invalide.");
  }
}
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
};
const server = createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  const send = (data, code = 200) => {
    res.writeHead(code, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(data));
  };
  try {
    const url = new URL(req.url, "http://local"),
      path = url.pathname;
    if (path === "/runtime.json") return send({ mode: "server" });
    if (!path.startsWith("/api/")) {
      if (!["GET", "HEAD"].includes(req.method)) fail(405, "Méthode invalide.");
      const file = resolve(
        site,
        "." +
          decodeURIComponent(path.endsWith("/") ? path + "index.html" : path),
      );
      if (!file.startsWith(resolve(site) + sep) || !mime[extname(file)])
        fail(404, "Page introuvable.");
      const s = await stat(file).catch(() => null);
      if (!s?.isFile()) fail(404, "Page introuvable.");
      res.writeHead(200, {
        "Content-Type": mime[extname(file)],
        "Content-Length": s.size,
      });
      if (req.method === "HEAD") res.end();
      else createReadStream(file).pipe(res);
      return;
    }
    const post = req.method === "POST",
      get = req.method === "GET";
    if (
      post &&
      (req.headers["sec-fetch-site"] === "cross-site" ||
        !req.headers["content-type"]?.startsWith("application/json"))
    )
      fail(403, "Origine ou format refusé.");
    const token = (req.headers.cookie || "").match(
      /(?:^|;\s*)lotika=([a-f0-9]{64})/,
    )?.[1];
    if (path === "/api/terms" && get) return send({ vat: seller().vat });
    if (path === "/api/catalog" && get) return send(allProducts());
    if (path === "/api/orders" && post) {
      limit(orderAttempts, req.socket.remoteAddress, 60);
      return send(order(await read(req)), 201);
    }
    if (path === "/api/lookup" && post) {
      const b = await read(req);
      const row = db
        .prepare("SELECT body FROM orders WHERE id=? AND token=?")
        .get(String(b.id), String(b.token));
      if (!row) fail(404, "Commande introuvable.");
      return send(JSON.parse(row.body));
    }
    if (path === "/api/login" && post) {
      if (!pass || pass.length < 12)
        fail(
          503,
          "Configurez LOTIKA_ADMIN_PASSWORD (12 caractères minimum) sur le serveur.",
        );
      limit(attempts, req.socket.remoteAddress, 20);
      const b = await read(req);
      if (!timingSafeEqual(hash(String(b.password)), hash(pass)))
        fail(401, "Mot de passe incorrect.");
      const id = randomBytes(32).toString("hex");
      sessions.set(id, Date.now() + 8 * 3600000);
      res.setHeader(
        "Set-Cookie",
        "lotika=" +
          id +
          "; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800" +
          (process.env.COOKIE_SECURE === "1" ? "; Secure" : ""),
      );
      return send({ ok: true });
    }
    if (!sessions.has(token) || sessions.get(token) < Date.now())
      fail(401, "Connexion commerciale requise.");
    if (path === "/api/logout" && post) {
      sessions.delete(token);
      res.setHeader(
        "Set-Cookie",
        "lotika=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict",
      );
      return send({ ok: true });
    }
    if (path === "/api/admin/seller" && get) return send(seller());
    if (path === "/api/admin/seller" && post)
      return send(saveSeller(await read(req)));
    if (path === "/api/admin/orders" && get)
      return send(
        db
          .prepare("SELECT body FROM orders ORDER BY rowid DESC")
          .all()
          .map((r) => JSON.parse(r.body)),
      );
    if (path === "/api/admin/tracking" && post) {
      const b = await read(req);
      const r = db
        .prepare("SELECT id,token FROM orders WHERE id=?")
        .get(String(b.id));
      if (!r) fail(404, "Commande introuvable.");
      return send(r);
    }
    if (path === "/api/admin/status" && post) {
      const b = await read(req);
      return send(updateOrder(String(b.id), b.status));
    }
    if (path === "/api/admin/stock" && post) {
      const b = await read(req);
      return send(adjustStock(b.rows));
    }
    fail(404, "Route inconnue.");
  } catch (e) {
    if (!e.codeHTTP) console.error(e.message);
    send(
      { error: e.codeHTTP ? e.message : "Erreur interne." },
      e.codeHTTP || 500,
    );
  }
});
server.listen(
  Number(process.env.PORT || 3100),
  process.env.HOST || "127.0.0.1",
  () => console.log("Lotika écoute sur le port " + server.address().port),
);
