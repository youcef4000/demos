import { esc } from "./ui.js";
import { families } from "./storefront.js";
const result = document.querySelector("#auditResult"),
  select = document.querySelector("#snippetPage"),
  run = document.querySelector("#run");
async function audit() {
  run.disabled = true;
  result.textContent = "Lecture des pages du catalogue…";
  try {
    const products = await (await fetch("./catalog.json")).json();
    const routes = [
      "./",
      ...families.map(([s]) => "./univers/" + s + "/"),
      ...products.map((p) => "./produits/" + p.sku.toLowerCase() + "/"),
    ];
    const pages = await Promise.all(
      routes.map(async (path) => {
        try {
          const response = await fetch(path, { cache: "no-store" });
          if (!response.ok) throw Error("HTTP " + response.status);
          const doc = new DOMParser().parseFromString(
              await response.text(),
              "text/html",
            ),
            meta = (n) =>
              doc.querySelector('[name="' + n + '"],[property="' + n + '"]')
                ?.content || "";
          const schema = [
            ...doc.querySelectorAll('script[type="application/ld+json"]'),
          ].map((x) => JSON.parse(x.textContent));
          return {
            path,
            title: doc.title,
            description: meta("description"),
            h1: doc.querySelectorAll("h1").length,
            canonical: doc
              .querySelector('link[rel="canonical"]')
              ?.getAttribute("href"),
            og: meta("og:title") && meta("og:image"),
            schema: schema.some((s) => s["@context"] && s["@type"]),
            robots: meta("robots"),
          };
        } catch (e) {
          return { path, error: e.message };
        }
      }),
    );
    const checks = [
      ["Document accessible", (p) => !p.error],
      [
        "Titre présent et unique",
        (p) => p.title && pages.filter((q) => q.title === p.title).length === 1,
      ],
      ["Description renseignée", (p) => p.description?.length > 0],
      ["Un seul titre H1", (p) => p.h1 === 1],
      [
        "Canonique du catalogue",
        (p) =>
          p.canonical ===
          new URL(p.path, "https://demos.bornzstudio.com/lotika/").href,
      ],
      ["Aperçu social", (p) => p.og],
      ["JSON-LD structuré", (p) => p.schema],
      ["Démo signalée noindex", (p) => p.robots?.includes("noindex")],
    ];
    result.innerHTML = checks
      .map(([name, fn]) => {
        const bad = pages.filter((p) => !fn(p));
        return `<div class="audit-row"><b>${name}</b><span>${pages.length - bad.length} / ${pages.length}${bad.length ? " · À corriger : " + bad.map((p) => esc(p.path)).join(", ") : " vérifiées"}</span></div>`;
      })
      .join("");
    select.innerHTML = pages
      .filter((p) => !p.error)
      .map((p) => `<option value="${esc(p.path)}">${esc(p.title)}</option>`)
      .join("");
    function preview() {
      const p = pages.find((x) => x.path === select.value);
      document.querySelector("#snippet").innerHTML = p
        ? `<small>${esc(p.canonical)}</small><strong>${esc(p.title)}</strong><p>${esc(p.description)}</p>`
        : "Aucune page lisible.";
    }
    select.onchange = preview;
    preview();
  } catch (e) {
    result.textContent = "Audit interrompu · " + e.message;
  } finally {
    run.disabled = false;
  }
}
run.onclick = audit;
audit();
