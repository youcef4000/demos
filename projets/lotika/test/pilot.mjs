import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
const pass = randomUUID(),
  dir = await mkdtemp(join(tmpdir(), "lotika-"));
let proc, base, cookie, receipt;
const buyer = {
  company: "Commerce test",
  contact: "Test",
  phone: "0550000000",
  mode: "pickup",
  address: "",
  commune: "Alger",
  nif: "",
};
const line = (qty = 1) => ({
  sku: "BAR-750",
  type: "pack",
  qty,
  expectedPrice: 3150,
});
function payload(lines = [line()]) {
  return { lines, customer: buyer, key: randomUUID(), expectedVat: 0 };
}
async function request(route, body, admin = false) {
  const r = await fetch(base + "/api/" + route, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(admin ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return {
    s: r.status,
    b: await r.json(),
    cookie: r.headers.get("set-cookie")?.split(";")[0],
  };
}
async function start() {
  proc = spawn(process.execPath, ["server.mjs"], {
    cwd: new URL("../", import.meta.url),
    env: {
      ...process.env,
      PORT: "0",
      HOST: "127.0.0.1",
      DATA_DIR: dir,
      LOTIKA_ADMIN_PASSWORD: pass,
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const [data] = await once(proc.stdout, "data");
  base = "http://127.0.0.1:" + data.toString().match(/port (\d+)/)[1];
}
async function stop() {
  const closed = once(proc, "exit");
  proc.kill();
  await closed;
}
async function adminLogin() {
  cookie = (await request("login", { password: pass })).cookie;
}
const stock = async () =>
  (await request("catalog")).b.find((p) => p.sku === "BAR-750").stock;
before(start);
after(async () => {
  await stop();
  await rm(dir, { recursive: true, force: true });
});
test("catalogue public et bureau privé", async () => {
  assert.equal((await request("catalog")).b.length, 9);
  assert.equal((await request("admin/orders")).s, 401);
  await adminLogin();
  assert.ok(cookie);
});
test("commandes simultanées identiques, un seul débit", async () => {
  const data = payload();
  const [a, b] = await Promise.all([
    request("orders", data),
    request("orders", data),
  ]);
  assert.equal(a.s, 201);
  assert.deepEqual(a.b, b.b);
  receipt = a.b;
  assert.equal(await stock(), 81);
  assert.equal((await request("orders", { ...data, lines: [line(2)] })).s, 409);
});
test("stock agrégé et prix revalidés sur le serveur", async () => {
  assert.equal((await request("orders", payload([line(), line(81)]))).s, 409);
  assert.equal(
    (await request("orders", payload([{ ...line(), expectedPrice: 1 }]))).s,
    409,
  );
  assert.equal(await stock(), 81);
});
test("stock physique importé net des réservations et import atomique", async () => {
  const row = {
    sku: "BAR-750",
    stock: 100,
    packPrice: 3150,
    palletPrice: 70560,
  };
  assert.equal((await request("admin/stock", { rows: [row] }, true)).s, 200);
  assert.equal(await stock(), 99);
  assert.equal(
    (
      await request(
        "admin/stock",
        {
          rows: [
            { ...row, stock: 10 },
            { ...row, sku: "FAUX" },
          ],
        },
        true,
      )
    ).s,
    400,
  );
  assert.equal(await stock(), 99);
});
test("annulation restitue une seule fois le stock", async () => {
  const change = { id: receipt.order.id, status: "cancelled" };
  await request("admin/status", change, true);
  await request("admin/status", change, true);
  assert.equal(await stock(), 100);
});
test("facture figée, TVA, palette, livraison et accès acheteur", async () => {
  const seller = {
    company: "Émetteur test",
    address: "Alger",
    nif: "",
    ai: "",
    rc: "",
    nis: "",
    vat: 19,
  };
  assert.equal((await request("admin/seller", seller, true)).s, 200);
  const data = {
    ...payload([{ ...line(), type: "pallet", expectedPrice: 70560 }]),
    customer: { ...buyer, mode: "delivery", address: "Rue de test" },
    expectedVat: 19,
  };
  receipt = (await request("orders", data)).b;
  const id = receipt.order.id;
  assert.equal(receipt.order.total, 84918.4);
  assert.equal(await stock(), 76);
  assert.equal((await request("lookup", { id, token: "fake" })).s, 404);
  assert.equal(
    (await request("admin/status", { id, status: "delivered" }, true)).s,
    409,
  );
  const confirmed = (
    await request("admin/status", { id, status: "confirmed" }, true)
  ).b;
  assert.match(confirmed.invoice, /^FAC-/);
  await request("admin/seller", { ...seller, vat: 0 }, true);
  for (const status of ["shipped", "delivered"])
    assert.equal((await request("admin/status", { id, status }, true)).s, 200);
  const o = (await request("lookup", { id, token: receipt.token })).b;
  assert.equal(o.total, 84918.4);
  assert.equal(o.status, "delivered");
  assert.equal(o.issuer.vat, 19);
  assert.equal(confirmed.invoice, o.invoice);
});
test("commandes et réservations persistent après redémarrage", async () => {
  await stop();
  await start();
  assert.equal(await stock(), 76);
  assert.equal(
    (await request("lookup", { id: receipt.order.id, token: receipt.token })).b
      .status,
    "delivered",
  );
});

test("suspension d’une référence, maintien après import et reprise", async () => {
  await adminLogin();
  const row = {
    sku: "BAR-750",
    stock: 100,
    packPrice: 3150,
    palletPrice: 70560,
  };
  assert.equal(
    (
      await request(
        "admin/stock",
        {
          rows: [
            { ...row, paused: true, handling: "Contrôler les couvercles." },
          ],
        },
        true,
      )
    ).s,
    200,
  );
  assert.equal((await request("admin/stock", { rows: [row] }, true)).s, 200);
  const p = (await request("catalog")).b.find((x) => x.sku === row.sku);
  assert.equal(p.paused, true);
  assert.equal(p.handling, "Contrôler les couvercles.");
  assert.equal((await request("orders", payload())).s, 409);
  await request(
    "admin/stock",
    { rows: [{ ...row, paused: false, handling: "" }] },
    true,
  );
  assert.equal((await request("orders", payload())).s, 201);
});
