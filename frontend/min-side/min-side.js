/* Min side: profilen til innlogget kunde og boligene de har lagt inn som ønsker.
   All tekst settes inn med textContent (aldri innerHTML). Tilgangen kontrolleres
   på serveren; her sendes bare utloggede til innlogging. */
(function () {
  "use strict";

  var app = document.getElementById("app");
  var wishApi = window.AluminiumWishes;
  var refreshTimer = null;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function api(url) {
    return fetch(url, { credentials: "same-origin" }).then(function (response) {
      if (response.status === 401) {
        window.location.href = "/login.html";
        throw new Error("Ikke innlogget");
      }
      return response.json().then(function (data) {
        if (!response.ok) throw new Error(data.error || "Forespørselen feilet");
        return data;
      });
    });
  }

  /* SQLite lagrer UTC som «YYYY-MM-DD HH:MM:SS». */
  function formatDate(value, withTime) {
    if (!value) return "";
    var date = new Date(String(value).replace(" ", "T") + "Z");
    if (isNaN(date.getTime())) return "";
    return date.toLocaleString("nb-NO", withTime ? { dateStyle: "long", timeStyle: "short" } : { dateStyle: "long" });
  }

  function profileCard(profile) {
    var card = el("section", "card");
    card.appendChild(el("h2", "", "Profil"));
    var list = el("dl", "facts");
    [
      ["Navn", profile.name],
      ["E-post", profile.email],
      ["Telefon", profile.phone || "Ikke registrert"],
      ["Registrert", formatDate(profile.createdAt) || "Ukjent"],
    ].forEach(function (pair) {
      var row = el("div");
      row.appendChild(el("dt", "", pair[0]));
      row.appendChild(el("dd", "", pair[1]));
      list.appendChild(row);
    });
    card.appendChild(list);
    return card;
  }

  function statusBanner(state) {
    if (state.confirmed) {
      return el(
        "p",
        "banner sent",
        "Boligønskene dine er sendt" + (state.sentAt ? " " + formatDate(state.sentAt, true) : "") + ".",
      );
    }
    if (state.wishes.length > 0) {
      return el("p", "banner draft", "Ikke sendt ennå. Åpne boligønskene dine og bekreft for å sende dem til oss.");
    }
    return null;
  }

  function wishesCard(state) {
    var card = el("section", "card");
    card.appendChild(el("h2", "", "Mine boligønsker"));

    var banner = statusBanner(state);
    if (banner) card.appendChild(banner);

    if (state.wishes.length === 0) {
      card.appendChild(el("p", "muted", "Du har ikke lagt til noen boligønsker ennå."));
      var browse = el("a", "btn", "Se prosjektene");
      browse.href = "/#prosjekter";
      card.appendChild(browse);
      return card;
    }

    card.appendChild(el("p", "muted small", "I prioritert rekkefølge. Nr. 1 er førstevalget."));
    var list = el("ol", "wishes");
    state.wishes.forEach(function (wish) {
      var item = el("li");
      var text = el("div");
      text.appendChild(el("strong", "", "Leilighet " + wish.id));
      text.appendChild(el("span", "muted", " · " + wish.projectName));
      item.appendChild(text);
      var page = wishApi && wishApi.pageFor(wish.projectId);
      if (page) {
        var link = el("a", "link", "Se prosjektet");
        link.href = page;
        item.appendChild(link);
      }
      list.appendChild(item);
    });
    card.appendChild(list);

    if (!state.confirmed && wishApi) {
      var open = el("button", "btn", "Åpne boligønsker og bekreft");
      open.type = "button";
      open.addEventListener("click", function () {
        wishApi.openCart();
      });
      card.appendChild(open);
    }
    return card;
  }

  function render(profile, wishState) {
    app.textContent = "";
    app.appendChild(el("h1", "", "Min side"));
    app.appendChild(profileCard(profile));
    app.appendChild(wishesCard(wishState));
  }

  function showError(message) {
    app.textContent = "";
    app.appendChild(el("p", "error", message));
    var retry = el("button", "btn", "Prøv igjen");
    retry.type = "button";
    retry.addEventListener("click", load);
    app.appendChild(retry);
  }

  function load() {
    Promise.all([api("/api/profile"), api("/api/wishes")])
      .then(function (results) {
        render(results[0].profile, results[1]);
      })
      .catch(function (error) {
        if (error.message !== "Ikke innlogget") showError(error.message);
      });
  }

  /* Oppdater når ønskene endres fra skuffen i toppstolpen (bekreft, fjern ...). */
  if (wishApi) {
    wishApi.subscribe(function () {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(load, 300);
    });
  }

  load();
})();
