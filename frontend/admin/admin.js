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

  function api(method, url, body) {
    var options = { method: method, credentials: "same-origin" };
    if (body !== undefined) {
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify(body);
    }
    return fetch(url, options).then(function (response) {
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
    return date.toLocaleString("nb-NO", {
      dateStyle: "medium",
      timeStyle: "short",
    });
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

    /* Samme logo som forsiden: Bolig.Velgerne */
    var logo = el("a", "logo");
    logo.href = "/";
    logo.appendChild(document.createTextNode("Bolig"));
    logo.appendChild(el("span", "", "."));
    logo.appendChild(document.createTextNode("Velgerne"));
    logo.appendChild(el("small", "", "Admin"));
    bar.appendChild(logo);

    var nav = el("nav", "nav");
    var dashboard = el("a", page === "dashbord" ? "active" : "", "Dashbord");
    dashboard.href = "/admin";
    var users = el("a", page === "brukere" ? "active" : "", "Brukere");
    users.href = "/admin/brukere";
    var notifications = el("a", page === "varsler" ? "active" : "", "Varsler");
    notifications.href = "/admin/varsler";
    if (summary.unread > 0) {
      notifications.appendChild(el("span", "badge", String(summary.unread)));
    }
    nav.appendChild(dashboard);
    nav.appendChild(users);
    nav.appendChild(notifications);
    bar.appendChild(nav);

    var right = el("div", "bar-right");
    right.appendChild(el("span", "welcome", "Velkommen, " + user.name));
    var toSite = el("a", "link-btn", "Til forsiden");
    toSite.href = "/";
    var logout = el("button", "link-btn", "Logg ut");
    logout.type = "button";
    logout.addEventListener("click", function () {
      fetch("/api/logout", { method: "POST", credentials: "same-origin" }).then(
        function () {
          window.location.href = "/";
        },
      );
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
    row.appendChild(el("td", "", customer.phone || "–"));
    row.appendChild(el("td", "", formatDate(customer.createdAt) || "Ukjent"));
    row.appendChild(el("td", "num", String(customer.wishCount)));
    var status = el("td");
    if (customer.sentAt) {
      status.appendChild(el("span", "pill sent", "Sendt"));
      status.appendChild(
        el("span", "muted small", " " + formatDate(customer.sentAt)),
      );
    } else {
      status.appendChild(
        el(
          "span",
          "pill",
          customer.wishCount > 0 ? "Ikke sendt" : "Ingen ønsker",
        ),
      );
    }
    row.appendChild(status);
    return row;
  }

  /* Hvor mange som har meldt interesse for hvert prosjekt (også prosjekter med 0). */
  function interestOverview(byProject) {
    var section = el("section");
    section.appendChild(el("h2", "", "Meldt interesse per prosjekt"));

    var wrap = el("div", "table-wrap");
    var table = el("table", "compact");
    var head = el("tr");
    ["Prosjekt", "Antall interesserte", "Uleste"].forEach(function (title) {
      head.appendChild(el("th", "", title));
    });
    var thead = el("thead");
    thead.appendChild(head);
    table.appendChild(thead);

    var tbody = el("tbody");
    byProject.forEach(function (project) {
      var row = el("tr");
      row.appendChild(el("td", "", project.projectName));
      row.appendChild(el("td", "num", String(project.count)));
      var unread = el("td", "num");
      if (project.unread > 0) {
        unread.appendChild(el("span", "pill new", String(project.unread)));
      } else {
        unread.textContent = "–";
      }
      row.appendChild(unread);
      tbody.appendChild(row);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    section.appendChild(wrap);
    return section;
  }

  function renderDashboard(summary, customers) {
    app.textContent = "";
    app.appendChild(el("h1", "", "Dashbord"));

    var stats = el("div", "stats");
    stats.appendChild(statCard("Registrerte kunder", summary.customers));
    stats.appendChild(
      statCard("Meldt interesse", summary.interests || 0, "/admin/varsler"),
    );
    stats.appendChild(
      statCard(
        "Status på sendte boligønsker",
        summary.sentLists,
        "/admin/varsler",
      ),
    );
    stats.appendChild(
      statCard("Uleste varsler", summary.unread, "/admin/varsler"),
    );
    app.appendChild(stats);

    app.appendChild(interestOverview(summary.interestsByProject || []));

    app.appendChild(el("h2", "", "Kunder"));

    if (customers.length === 0) {
      app.appendChild(
        el("p", "muted", "Ingen kunder har registrert seg ennå."),
      );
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
    ["Navn", "E-post", "Telefon", "Registrert", "Ønsker", "Boligønsker sendt"].forEach(
      function (title) {
        head.appendChild(el("th", "", title));
      },
    );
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

  /* ---------- Brukere: legg til og slett kunder ---------- */

  function field(labelText, input) {
    var label = el("label", "field");
    label.appendChild(el("span", "", labelText));
    label.appendChild(input);
    return label;
  }

  function input(type, name, autocomplete) {
    var node = el("input");
    node.type = type;
    node.name = name;
    node.required = true;
    node.autocomplete = autocomplete;
    return node;
  }

  function createUserForm(onCreated) {
    var card = el("section", "card");
    card.appendChild(el("h2", "", "Legg til bruker"));
    card.appendChild(
      el(
        "p",
        "muted small",
        "Oppretter en vanlig kunde. Passordet må være 6–72 tegn.",
      ),
    );

    var form = el("form", "form");
    var nameInput = input("text", "name", "off");
    nameInput.maxLength = 100;
    var emailInput = input("email", "email", "off");
    var phoneInput = input("tel", "phone", "off");
    phoneInput.maxLength = 25;
    var passwordInput = input("password", "password", "new-password");
    passwordInput.minLength = 6;

    var submit = el("button", "btn", "Legg til bruker");
    submit.type = "submit";
    var message = el("p", "form-message");
    message.setAttribute("role", "status");

    form.appendChild(field("Navn", nameInput));
    form.appendChild(field("E-post", emailInput));
    form.appendChild(field("Telefonnummer", phoneInput));
    form.appendChild(field("Passord", passwordInput));
    form.appendChild(submit);
    card.appendChild(form);
    card.appendChild(message);

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      message.className = "form-message";
      message.textContent = "";
      submit.disabled = true;
      api("POST", "/api/admin/users", {
        name: nameInput.value,
        email: emailInput.value,
        phone: phoneInput.value,
        password: passwordInput.value,
      })
        .then(function (result) {
          form.reset();
          onCreated(result.user.name + " ble lagt til.");
        })
        .catch(function (error) {
          message.className = "form-message error";
          message.textContent = error.message;
          submit.disabled = false;
        });
    });
    return card;
  }

  function userRow(customer, onDeleted, setMessage) {
    var row = el("tr");
    row.appendChild(el("td", "", customer.name));
    row.appendChild(el("td", "", customer.email));
    row.appendChild(el("td", "", customer.phone || "–"));
    row.appendChild(el("td", "", formatDate(customer.createdAt) || "Ukjent"));
    row.appendChild(el("td", "num", String(customer.wishCount)));

    var actions = el("td");
    var remove = el("button", "btn danger", "Slett");
    remove.type = "button";
    remove.setAttribute("aria-label", "Slett " + customer.name);
    remove.addEventListener("click", function () {
      var ok = window.confirm(
        "Slette " +
          customer.name +
          " (" +
          customer.email +
          ")?\n\n" +
          "Boligønskene deres slettes også, og de logges ut. Dette kan ikke angres.",
      );
      if (!ok) return;
      remove.disabled = true;
      api("DELETE", "/api/admin/users/" + encodeURIComponent(customer.id))
        .then(function () {
          onDeleted(customer.name + " ble slettet.");
        })
        .catch(function (error) {
          remove.disabled = false;
          setMessage(error.message, true);
        });
    });
    actions.appendChild(remove);
    row.appendChild(actions);
    return row;
  }

  function renderUsers(customers, notice) {
    app.textContent = "";
    app.appendChild(el("h1", "", "Brukere"));

    var status = el("p", "form-message");
    status.setAttribute("role", "status");
    function setMessage(text, isError) {
      status.className = "form-message" + (isError ? " error" : " ok");
      status.textContent = text;
    }

    app.appendChild(
      createUserForm(function (text) {
        start(text);
      }),
    );
    app.appendChild(status);
    if (notice) setMessage(notice, false);

    app.appendChild(el("h2", "", "Kunder (" + customers.length + ")"));
    if (customers.length === 0) {
      app.appendChild(el("p", "muted", "Ingen kunder ennå."));
      return;
    }

    var wrap = el("div", "table-wrap");
    var table = el("table");
    var head = el("tr");
    ["Navn", "E-post", "Telefon", "Registrert", "Ønsker", ""].forEach(function (title) {
      head.appendChild(el("th", "", title));
    });
    var thead = el("thead");
    thead.appendChild(head);
    table.appendChild(thead);

    var tbody = el("tbody");
    customers.forEach(function (customer) {
      tbody.appendChild(
        userRow(
          customer,
          function (text) {
            start(text);
          },
          setMessage,
        ),
      );
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    app.appendChild(wrap);
  }

  /* ---------- Varsler ---------- */

  function notificationCard(notification, onSeen) {
    var card = el(
      "article",
      "notification" + (notification.unread ? " unread" : ""),
    );

    var head = el("div", "notification-head");
    var who = el("div");
    who.appendChild(el("h3", "", notification.name));
    who.appendChild(el("span", "muted", notification.email));
    head.appendChild(who);

    var meta = el("div", "notification-meta");
    if (notification.unread) meta.appendChild(el("span", "pill new", "Ny"));
    meta.appendChild(
      el("span", "muted small", "Sendt " + formatDate(notification.sentAt)),
    );
    head.appendChild(meta);
    card.appendChild(head);

    card.appendChild(
      el("p", "muted small", "Boligønsker i prioritert rekkefølge:"),
    );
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
        api(
          "POST",
          "/api/admin/notifications/" +
            encodeURIComponent(notification.userId) +
            "/seen",
        )
          .then(onSeen)
          .catch(function () {
            button.disabled = false;
          });
      });
      card.appendChild(button);
    }
    return card;
  }

  /* Én «Meld interesse» fra forsiden (besøkende trenger ikke være innlogget). */
  function interestCard(interest, onSeen) {
    var card = el("article", "notification" + (interest.unread ? " unread" : ""));

    var head = el("div", "notification-head");
    var who = el("div");
    who.appendChild(el("h3", "", interest.fullName));
    who.appendChild(el("span", "muted", interest.projectName));
    head.appendChild(who);

    var meta = el("div", "notification-meta");
    if (interest.unread) meta.appendChild(el("span", "pill new", "Ny"));
    meta.appendChild(
      el("span", "muted small", "Meldt " + formatDate(interest.createdAt)),
    );
    head.appendChild(meta);
    card.appendChild(head);

    var contact = el("dl", "contact");
    [
      ["E-post", interest.email],
      ["Telefon", interest.phone],
    ].forEach(function (pair) {
      var row = el("div");
      row.appendChild(el("dt", "", pair[0]));
      row.appendChild(el("dd", "", pair[1]));
      contact.appendChild(row);
    });
    card.appendChild(contact);

    if (interest.unread) {
      var button = el("button", "btn", "Marker som lest");
      button.type = "button";
      button.addEventListener("click", function () {
        button.disabled = true;
        api("POST", "/api/admin/interests/" + encodeURIComponent(interest.id) + "/seen")
          .then(onSeen)
          .catch(function () {
            button.disabled = false;
          });
      });
      card.appendChild(button);
    }
    return card;
  }

  function renderNotifications(notifications, interests) {
    app.textContent = "";
    app.appendChild(el("h1", "", "Varsler"));

    app.appendChild(el("h2", "", "Meldt interesse"));
    app.appendChild(
      el("p", "muted", "Besøkende som har meldt interesse for et prosjekt på forsiden."),
    );
    if (interests.length === 0) {
      app.appendChild(el("p", "muted", "Ingen har meldt interesse ennå."));
    } else {
      var interestList = el("div", "notifications");
      interests.forEach(function (interest) {
        interestList.appendChild(interestCard(interest, start));
      });
      app.appendChild(interestList);
    }

    app.appendChild(el("h2", "", "Sendte boligønsker"));
    app.appendChild(
      el("p", "muted", "Kunder som har bekreftet og sendt boligønskene sine."),
    );
    if (notifications.length === 0) {
      app.appendChild(
        el("p", "muted", "Ingen har sendt inn boligønsker ennå."),
      );
      return;
    }

    var list = el("div", "notifications");
    notifications.forEach(function (notification) {
      list.appendChild(notificationCard(notification, start));
    });
    app.appendChild(list);
  }

  /* ---------- Oppstart ---------- */

  /* notice = melding som vises etter en handling (f.eks. «Ola ble slettet.») */
  function start(notice) {
    api("GET", "/api/me")
      .then(function (me) {
        if (!me.user || me.user.role !== "admin") {
          window.location.href = "/";
          return null;
        }
        var data =
          page === "varsler"
            ? Promise.all([
                api("GET", "/api/admin/notifications"),
                api("GET", "/api/admin/interests"),
              ]).then(function (both) {
                return { notifications: both[0].notifications, interests: both[1].interests };
              })
            : api("GET", "/api/admin/customers");
        return Promise.all([me.user, api("GET", "/api/admin/summary"), data]);
      })
      .then(function (results) {
        if (!results) return;
        var user = results[0];
        var summary = results[1];
        buildBar(user, summary);
        if (page === "varsler")
          renderNotifications(results[2].notifications, results[2].interests);
        else if (page === "brukere")
          renderUsers(
            results[2].customers,
            typeof notice === "string" ? notice : "",
          );
        else renderDashboard(summary, results[2].customers);
      })
      .catch(function (error) {
        if (error.message !== "Ingen tilgang") showError(error.message);
      });
  }

  start();
})();
