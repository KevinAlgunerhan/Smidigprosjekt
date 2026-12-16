/* Admin: dashbord (kunder) og varsler (sendte boligønsker). Vanlig JS uten byggetrinn.
   All tekst fra databasen (navn, e-post ...) settes inn med textContent, aldri
   innerHTML, siden kundene velger navnet sitt selv. Tilgangen kontrolleres på
   serveren; her sendes bare ikke-admin tilbake til forsiden. */
(function () {
  "use strict";

  var page = document.body.dataset.page;
  var app = document.getElementById("app");
  var barRoot = document.getElementById("admin-bar");

  /* ---------- Hjelpere ---------- */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function api(method, url) {
    return fetch(url, { method: method, credentials: "same-origin" }).then(function (response) {
      if (response.status === 401 || response.status === 403) {
        window.location.href = "/";
        throw new Error("Ingen tilgang");
      }
      return response.json().then(function (data) {
        if (!response.ok) throw new Error(data.error || "Forespørselen feilet");
        return data;
      });
    });
  }

  /* SQLite lagrer UTC som «YYYY-MM-DD HH:MM:SS». */
  function formatDate(value) {
    if (!value) return "";
    var date = new Date(String(value).replace(" ", "T") + "Z");
    if (isNaN(date.getTime())) return "";
    return date.toLocaleString("nb-NO", { dateStyle: "medium", timeStyle: "short" });
  }

  function showError(message) {
    app.textContent = "";
    app.appendChild(el("p", "error", message));
    var retry = el("button", "btn", "Prøv igjen");
    retry.type = "button";
    retry.addEventListener("click", start);
    app.appendChild(retry);
  }

  /* ---------- Toppstolpe ---------- */

  function buildBar(user, summary) {
    barRoot.textContent = "";
    var bar = el("header", "bar");

    bar.appendChild(el("span", "brand", "EIER Boligvelger · Admin"));

    var nav = el("nav", "nav");
    var dashboard = el("a", page === "dashbord" ? "active" : "", "Dashbord");
    dashboard.href = "/admin";
    var notifications = el("a", page === "varsler" ? "active" : "", "Varsler");
    notifications.href = "/admin/varsler";
    if (summary.unread > 0) {
      notifications.appendChild(el("span", "badge", String(summary.unread)));
    }
    nav.appendChild(dashboard);
    nav.appendChild(notifications);
    bar.appendChild(nav);

    var right = el("div", "bar-right");
    right.appendChild(el("span", "welcome", "Velkommen, " + user.name));
    var toSite = el("a", "link-btn", "Til forsiden");
    toSite.href = "/";
    var logout = el("button", "link-btn", "Logg ut");
    logout.type = "button";
    logout.addEventListener("click", function () {
      fetch("/api/logout", { method: "POST", credentials: "same-origin" }).then(function () {
        window.location.href = "/";
      });
    });
    right.appendChild(toSite);
    right.appendChild(logout);
    bar.appendChild(right);

    barRoot.appendChild(bar);
  }

  /* ---------- Dashbord ---------- */

  function statCard(label, value, href) {
    var card = el(href ? "a" : "div", "stat");
    if (href) card.href = href;
    card.appendChild(el("strong", "", String(value)));
    card.appendChild(el("span", "", label));
    return card;
  }

  function customerRow(customer) {
    var row = el("tr");
    row.dataset.search = (customer.name + " " + customer.email).toLowerCase();
    row.appendChild(el("td", "", customer.name));
    row.appendChild(el("td", "", customer.email));
    row.appendChild(el("td", "", formatDate(customer.createdAt) || "Ukjent"));
    row.appendChild(el("td", "num", String(customer.wishCount)));
    var status = el("td");
    if (customer.sentAt) {
      status.appendChild(el("span", "pill sent", "Sendt"));
      status.appendChild(el("span", "muted small", " " + formatDate(customer.sentAt)));
    } else {
      status.appendChild(el("span", "pill", customer.wishCount > 0 ? "Ikke sendt" : "Ingen ønsker"));
    }
    row.appendChild(status);
    return row;
  }

  function renderDashboard(summary, customers) {
    app.textContent = "";
    app.appendChild(el("h1", "", "Dashbord"));

    var stats = el("div", "stats");
    stats.appendChild(statCard("Registrerte kunder", summary.customers));
    stats.appendChild(statCard("Sendte boligønsker", summary.sentLists, "/admin/varsler"));
    stats.appendChild(statCard("Uleste varsler", summary.unread, "/admin/varsler"));
    app.appendChild(stats);

    app.appendChild(el("h2", "", "Kunder"));

    if (customers.length === 0) {
      app.appendChild(el("p", "muted", "Ingen kunder har registrert seg ennå."));
      return;
    }

    var search = el("input", "search");
    search.type = "search";
    search.placeholder = "Søk etter navn eller e-post";
    search.setAttribute("aria-label", "Søk blant kunder");
    app.appendChild(search);

    var wrap = el("div", "table-wrap");
    var table = el("table");
    var head = el("tr");
    ["Navn", "E-post", "Registrert", "Ønsker", "Boligønsker sendt"].forEach(function (title) {
      head.appendChild(el("th", "", title));
    });
    var thead = el("thead");
    thead.appendChild(head);
    table.appendChild(thead);

    var tbody = el("tbody");
    customers.forEach(function (customer) {
      tbody.appendChild(customerRow(customer));
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    app.appendChild(wrap);

    var empty = el("p", "muted", "Ingen kunder matcher søket.");
    empty.hidden = true;
    app.appendChild(empty);

    search.addEventListener("input", function () {
      var query = search.value.trim().toLowerCase();
      var visible = 0;
      Array.prototype.forEach.call(tbody.children, function (row) {
        var match = !query || row.dataset.search.indexOf(query) !== -1;
        row.hidden = !match;
        if (match) visible++;
      });
      empty.hidden = visible > 0;
    });
  }

  /* ---------- Varsler ---------- */

  function notificationCard(notification, onSeen) {
    var card = el("article", "notification" + (notification.unread ? " unread" : ""));

    var head = el("div", "notification-head");
    var who = el("div");
    who.appendChild(el("h3", "", notification.name));
    who.appendChild(el("span", "muted", notification.email));
    head.appendChild(who);

    var meta = el("div", "notification-meta");
    if (notification.unread) meta.appendChild(el("span", "pill new", "Ny"));
    meta.appendChild(el("span", "muted small", "Sendt " + formatDate(notification.sentAt)));
    head.appendChild(meta);
    card.appendChild(head);

    card.appendChild(el("p", "muted small", "Boligønsker i prioritert rekkefølge:"));
    var list = el("ol", "wishes");
    notification.wishes.forEach(function (wish) {
      var item = el("li");
      item.appendChild(el("strong", "", "Leilighet " + wish.id));
      item.appendChild(el("span", "muted", " · " + wish.projectName));
      list.appendChild(item);
    });
    card.appendChild(list);

    if (notification.unread) {
      var button = el("button", "btn", "Marker som lest");
      button.type = "button";
      button.addEventListener("click", function () {
        button.disabled = true;
        api("POST", "/api/admin/notifications/" + encodeURIComponent(notification.userId) + "/seen")
          .then(onSeen)
          .catch(function () {
            button.disabled = false;
          });
      });
      card.appendChild(button);
    }
    return card;
  }

  function renderNotifications(notifications) {
    app.textContent = "";
    app.appendChild(el("h1", "", "Varsler"));
    app.appendChild(
      el("p", "muted", "Kunder som har bekreftet og sendt boligønskene sine."),
    );

    if (notifications.length === 0) {
      app.appendChild(el("p", "muted", "Ingen har sendt inn boligønsker ennå."));
      return;
    }

    var list = el("div", "notifications");
    notifications.forEach(function (notification) {
      list.appendChild(notificationCard(notification, start));
    });
    app.appendChild(list);
  }

  /* ---------- Oppstart ---------- */

  function start() {
    api("GET", "/api/me")
      .then(function (me) {
        if (!me.user || me.user.role !== "admin") {
          window.location.href = "/";
          return null;
        }
        var data = page === "varsler" ? "/api/admin/notifications" : "/api/admin/customers";
        return Promise.all([me.user, api("GET", "/api/admin/summary"), api("GET", data)]);
      })
      .then(function (results) {
        if (!results) return;
        var user = results[0];
        var summary = results[1];
        buildBar(user, summary);
        if (page === "varsler") renderNotifications(results[2].notifications);
        else renderDashboard(summary, results[2].customers);
      })
      .catch(function (error) {
        if (error.message !== "Ingen tilgang") showError(error.message);
      });
  }

  start();
})();
