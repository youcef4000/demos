import { money, num, esc, icon, root } from "./ui.js";
export const families = [
  [
    "barquettes",
    "Boîtes & barquettes",
    "Conditionner un repas ou une portion individuelle.",
  ],
  [
    "gobelets",
    "Gobelets & couvercles",
    "Associer le format de boisson et son couvercle.",
  ],
  [
    "films",
    "Films & rouleaux",
    "Regrouper les colis et stabiliser les palettes.",
  ],
  ["sacs", "Sacs & sachets", "Préparer la remise en magasin et la collecte."],
];
export function prepareStorefront(products) {
  const grid = document.querySelector("#universeGrid");
  grid.innerHTML = families
    .map(([slug, name], i) => {
      const n = products.filter((p) => p.category === name).length;
      return `<a class="universe" href="./univers/${slug}/"><img src="./assets/famille-${i}.webp" alt="" loading="lazy"><span class="go">${icon("arrow")}</span><small>${n} référence${n > 1 ? "s" : ""}</small><strong>${esc(name)}</strong></a>`;
    })
    .join("");
  const form = document.querySelector("#calc");
  const select = form.querySelector("#calcProduct");
  select.innerHTML = products
    .map(
      (p) =>
        `<option value="${esc(p.sku)}">${esc(p.name)} · ${esc(p.sku)}</option>`,
    )
    .join("");
  const calculate = () => {
    const result = form.querySelector("output"),
      p = products.find((x) => x.sku === select.value);
    if (!form.checkValidity()) {
      result.textContent = "Saisissez des montants positifs ou nuls.";
      return;
    }
    const pallet = form.querySelector("#calcPack").value === "pallet",
      units = p.units * (pallet ? p.packs : 1);
    const cost =
        (pallet ? p.palletPrice : p.packPrice) +
        Number(form.querySelector("#calcFee").value),
      sales = Number(form.querySelector("#calcRetail").value) * units,
      margin = sales - cost;
    result.innerHTML = `<small>Marge brute estimée pour ${num(units)} unités</small><b>${money(margin)}</b><small>Coût de revient unitaire · ${money(cost / units)} &nbsp;·&nbsp; Taux de marque · ${sales ? num((100 * margin) / sales) + " %" : "—"}</small>`;
  };
  form.oninput = calculate;
  form.onsubmit = (e) => e.preventDefault();
  calculate();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)"),
    gsap = window.gsap;
  function intro() {
    if (!gsap || reduced.matches) return;
    gsap
      .timeline({ defaults: { duration: 0.55, ease: "power2.out" } })
      .from(".location-label", { opacity: 0, y: 8 }, 0)
      .from("#coverTitle", { opacity: 0, y: 18 }, 0.07)
      .from(
        "#coverText, #coverCta",
        { y: 10, opacity: 0, stagger: 0.07 },
        0.16,
      );
  }
  intro();
  const slides = [
    [
      "COMPTOIR DE SEMMAR",
      "L’emballage<br><em>en gros.</em>",
      "Du fardeau à la palette, composez votre réassort d’emballages pour les commerces d’Alger.",
      "Parcourir le catalogue",
      "#catalogue",
    ],
    [
      "COLLECTION EMBALLAGE",
      "Le bon lot,<br><em>à la pièce près.</em>",
      "Comparez le coût unitaire, le nombre de pièces et la capacité de chaque palette.",
      "Calculer ma marge",
      "#calculateur",
    ],
  ];
  document.querySelectorAll("[data-slide]").forEach(
    (btn, i) =>
      (btn.onclick = () => {
        const s = slides[i];
        document.querySelector("#coverDepot").hidden = i !== 0;
        document.querySelector("#coverCollection").hidden = i !== 1;
        document.querySelector("#coverKicker").textContent = s[0];
        document.querySelector("#coverTitle").innerHTML = s[1];
        document.querySelector("#coverText").textContent = s[2];
        const cta = document.querySelector("#coverCta");
        cta.innerHTML = s[3] + " " + icon("arrow");
        cta.href = s[4];
        document
          .querySelectorAll("[data-slide]")
          .forEach((x, j) => x.setAttribute("aria-pressed", i === j));
        intro();
      }),
  );
  if ("IntersectionObserver" in window && !reduced.matches && gsap) {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            gsap.from(entry.target, {
              opacity: 0.65,
              y: 16,
              duration: 0.55,
              ease: "power2.out",
            });
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.12 },
    );
    document
      .querySelectorAll(".universe,.calculator,.help-block")
      .forEach((el) => observer.observe(el));
  }
}
export function progress(status) {
  const steps = ["pending", "confirmed", "shipped", "delivered"],
    labels = ["Demande reçue", "Confirmée", "Expédiée", "Livrée"];
  if (status === "cancelled")
    return '<p class="status cancelled">Commande annulée</p>';
  return (
    '<div class="timeline" aria-label="Suivi de commande">' +
    steps
      .map(
        (s, i) =>
          `<span class="${i <= steps.indexOf(status) ? "done" : ""}">${i <= steps.indexOf(status) ? "✓ " : ""}${labels[i]}</span>`,
      )
      .join("") +
    "</div>"
  );
}
