/* Commande : WhatsApp (Algérie, BaridiMob/CCP) ou lien de paiement Stripe (Europe).
   Aucune donnée secrète ici : un lien de paiement Stripe est public par nature.
   La page définit window.BOUTIQUE avant de charger ce fichier :
   {
     produit: "Nom du produit",
     whatsapp: "213XXXXXXXXX",          // numéro au format international, sans +
     pixel: "",                          // ID du pixel Meta (vide = pas de pixel)
     marches: {
       dz: { prix: "2 900 DA", valeur: 2900, devise: "DZD", paiement: "BaridiMob ou CCP" },
       eu: { prix: "12 €", valeur: 12, devise: "EUR", stripe: "", livraison: "" }   // stripe vide = commande via WhatsApp ; livraison = texte facultatif
     }
   }
*/
(function () {
  var B = window.BOUTIQUE || {};
  var marches = B.marches || {};

  function marcheParDefaut() {
    var p = new URLSearchParams(location.search).get("m");
    if (p && marches[p]) return p;
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      if (tz === "Africa/Algiers" && marches.dz) return "dz";
    } catch (e) {}
    return marches.eu ? "eu" : "dz";
  }

  var marche = marcheParDefaut();

  function lienWhatsApp(m) {
    var info = marches[m];
    var texte =
      "Bonjour, je souhaite commander « " + B.produit + " » (" + info.prix + ")." +
      (m === "dz" ? " Paiement par " + (info.paiement || "BaridiMob ou CCP") + "." : "");
    return "https://wa.me/" + B.whatsapp + "?text=" + encodeURIComponent(texte);
  }

  function suivre(evt, m) {
    if (typeof window.fbq === "function") {
      var info = marches[m] || {};
      window.fbq("track", evt, { content_name: B.produit, value: info.valeur, currency: info.devise });
    }
  }

  function appliquer() {
    var info = marches[marche];
    if (!info) return;
    document.documentElement.dataset.marche = marche;
    document.querySelectorAll("[data-prix]").forEach(function (el) { el.textContent = info.prix; });
    document.querySelectorAll("[data-prix-barre]").forEach(function (el) {
      el.textContent = info.prixNormal || "";
      el.hidden = !info.prixNormal;
    });
    document.querySelectorAll("[data-paiement]").forEach(function (el) {
      el.textContent = marche === "dz"
        ? "Paiement par " + (info.paiement || "BaridiMob ou CCP") + ". Le fichier vous est envoyé sur WhatsApp dès réception du reçu."
        : (info.stripe ? (info.livraison || "Paiement sécurisé par carte. Le fichier vous est envoyé par e-mail après le paiement.")
                       : "Commande sur WhatsApp : nous vous envoyons le lien de paiement par carte, puis le fichier.");
    });
    document.querySelectorAll("[data-commander]").forEach(function (a) {
      var carte = marche === "eu" && info.stripe;
      a.href = carte ? info.stripe : lienWhatsApp(marche);
      a.target = "_blank";
      a.rel = "noopener";
      a.dataset.evt = carte ? "InitiateCheckout" : "Contact";
    });
    document.querySelectorAll("[data-choix-marche]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.choixMarche === marche));
    });
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-commander]");
    if (a) suivre(a.dataset.evt || "Contact", marche);
    var b = e.target.closest("[data-choix-marche]");
    if (b && marches[b.dataset.choixMarche]) { marche = b.dataset.choixMarche; appliquer(); }
  });

  // Pixel Meta, chargé seulement si un ID est renseigné
  if (B.pixel) {
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", B.pixel);
    window.fbq("track", "PageView");
    window.fbq("track", "ViewContent", { content_name: B.produit });
  }

  appliquer();
})();
