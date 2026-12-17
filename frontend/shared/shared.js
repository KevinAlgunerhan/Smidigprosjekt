/* Felles for alle prosjektsidene (A, B, C, D): boligønsker og en lik toppstolpe
   med «Tilbake til forsiden». Lastes som vanlig <script> før appene, og
   eksponerer window.AluminiumWishes.

   Boligønsker krever innlogging og lagres på serveren per bruker (/api/wishes).
   Alle prosjektsidene ligger på samme adresse og deler innloggingen (cookie). */
(function () {
  "use strict";

  if (window.AluminiumWishes) return;

  var MAX_TEXT_LENGTH = 100;

  /* Hvorfor «legg til boligønske» er låst. Tom tekst = ikke noe å forklare. */
  var ACCESS_MESSAGES = {
    loading: "",
    anonymous: "Du må være innlogget for å legge til boligønsker",
    locked: "Ønskene dine er bekreftet og kan ikke endres",
    admin: "Admin kan ikke legge til boligønsker",
    open: "",
  };

  var listeners = [];
  /* Prosjektnavn fra databasen (/api/projects), så alle sider viser samme navn. */
  var projectNames = {};
  /* Adressen til hvert prosjekts side, også fra databasen (projects.pagePath). */
  var projectPages = {};
  var account = { user: null, wishes: [], confirmed: false };
  var sessionReady = false;
  var writeSequence = 0;
  var pendingWrites = 0;

  function isValidText(value) {
    return (
      typeof value === "string" &&
      value.length > 0 &&
      value.length <= MAX_TEXT_LENGTH
    );
  }

  /* Data fra serveren behandles ikke som betrodd: bare velformede ønsker slipper gjennom. */
  function parseWishes(raw) {
    if (!raw) return [];
    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      return [];
    }
    if (!Array.isArray(parsed)) return [];

    var seen = {};
    var wishes = [];
    parsed.forEach(function (item) {
      if (
        !item ||
        !isValidText(item.id) ||
        !isValidText(item.projectId) ||
        !isValidText(item.projectName)
      ) {
        return;
      }
      var key = item.projectId + "/" + item.id;
      if (seen[key]) return;
      seen[key] = true;
      wishes.push({
        id: item.id,
        projectId: item.projectId,
        projectName: item.projectName,
      });
    });
    return wishes;
  }

  /* Samme objekt returneres til listen endres (kreves av useSyncExternalStore). */
  function list() {
    return account.wishes;
  }

  function isConfirmed() {
    return account.confirmed;
  }

  function isLoggedIn() {
    return Boolean(account.user);
  }

  /* "loading" | "anonymous" | "admin" | "locked" | "open": om bruker kan legge til ønsker nå. */
  function access() {
    if (!sessionReady) return "loading";
    if (!account.user) return "anonymous";
    if (account.user.role === "admin") return "admin";
    if (account.confirmed) return "locked";
    return "open";
  }

  function accessMessage() {
    return ACCESS_MESSAGES[access()];
  }

  function notify() {
    listeners.slice().forEach(function (listener) {
      listener();
    });
  }

  function subscribe(listener) {
    listeners.push(listener);
    return function unsubscribe() {
      listeners = listeners.filter(function (item) {
        return item !== listener;
      });
    };
  }

  /* ---------- Serverkall ---------- */

  function api(method, url, body) {
    var options = { method: method, credentials: "same-origin" };
    if (body !== undefined) {
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify(body);
    }
    return fetch(url, options).then(function (response) {
      return response
        .json()
        .catch(function () {
          return {};
        })
        .then(function (data) {
          if (!response.ok) {
            var error = new Error(data.error || "Forespørselen feilet");
            error.status = response.status;
            throw error;
          }
          return data;
        });
    });
  }

  function applyServerState(state) {
    account.wishes = parseWishes(JSON.stringify(state.wishes));
    account.confirmed = state.confirmed === true;
    notify();
  }

  /* Utløpt sesjon: brukeren er ikke lenger innlogget. */
  function leaveAccountMode() {
    account = { user: null, wishes: [], confirmed: false };
    notify();
    updateUserUi();
  }

  function handleServerError(error) {
    if (error.status === 401) {
      leaveAccountMode();
    } else {
      refreshFromServer();
    }
  }

  function refreshFromServer() {
    if (!account.user || pendingWrites > 0) return;
    api("GET", "/api/wishes").then(applyServerState).catch(handleServerError);
  }

  /* Hele listen sendes hver gang (maks 50 stk). Bare det siste svaret gjelder. */
  function pushWishesToServer() {
    var sequence = ++writeSequence;
    pendingWrites++;
    api("PUT", "/api/wishes", {
      wishes: account.wishes.map(function (wish) {
        return { id: wish.id, projectId: wish.projectId };
      }),
    })
      .then(function (state) {
        if (sequence === writeSequence) applyServerState(state);
      })
      .catch(function (error) {
        pendingWrites--;
        handleServerError(error);
        pendingWrites++;
      })
      .then(function () {
        pendingWrites--;
      });
  }

  function saveWishes(wishes) {
    account.wishes = wishes;
    notify();
    pushWishesToServer();
  }

  function enterAccountMode(user) {
    return api("GET", "/api/wishes").then(function (server) {
      account = {
        user: user,
        wishes: parseWishes(JSON.stringify(server.wishes)),
        confirmed: server.confirmed === true,
      };
      updateUserUi();
    });
  }

  /* Finner ut om noen er innlogget. Både «ja» og «nei» betyr at vi vet nok til
     å låse opp eller forklare hvorfor knappene er låst. */
  function loadSession() {
    api("GET", "/api/me")
      .then(function (body) {
        if (body.user && isValidText(body.user.name)) {
          return enterAccountMode(body.user);
        }
      })
      .catch(function () {
        /* ikke innlogget, eller serveren svarer ikke */
      })
      .then(function () {
        sessionReady = true;
        updateUserUi();
        notify();
      });
  }

  function logout() {
    api("POST", "/api/logout")
      .catch(function () {
        /* last siden uansett, så skjermen stemmer med sesjonen */
      })
      .then(function () {
        window.location.reload();
      });
  }

  /* ---------- Operasjoner (krever innlogging og en ubekreftet liste) ---------- */

  function has(id, projectId) {
    return list().some(function (wish) {
      return wish.id === id && wish.projectId === projectId;
    });
  }

  /* Legger til eller fjerner. Returnerer false hvis det ikke er tillatt akkurat nå. */
  function toggle(wish) {
    if (access() !== "open") return false;
    if (!isValidText(wish.id) || !isValidText(wish.projectId) || !isValidText(wish.projectName)) {
      return false;
    }
    var current = list();
    if (has(wish.id, wish.projectId)) {
      saveWishes(
        current.filter(function (item) {
          return !(item.id === wish.id && item.projectId === wish.projectId);
        }),
      );
    } else {
      saveWishes(
        current.concat([
          { id: wish.id, projectId: wish.projectId, projectName: wish.projectName },
        ]),
      );
    }
    return true;
  }

  function remove(id, projectId) {
    if (access() !== "open" || !has(id, projectId)) return;
    saveWishes(
      list().filter(function (item) {
        return !(item.id === id && item.projectId === projectId);
      }),
    );
  }

  /* direction: -1 = opp (høyere prioritet), 1 = ned. */
  function move(index, direction) {
    var target = index + direction;
    var next = list().slice();
    if (access() !== "open" || index < 0 || index >= next.length || target < 0 || target >= next.length) {
      return;
    }
    var moved = next[index];
    next[index] = next[target];
    next[target] = moved;
    saveWishes(next);
  }

  function confirm() {
    if (access() !== "open" || list().length === 0) return;
    api("POST", "/api/wishes/confirm").then(applyServerState).catch(handleServerError);
  }

  function reset() {
    if (!account.user) return;
    api("POST", "/api/wishes/reset").then(applyServerState).catch(handleServerError);
  }

  /* ---------- UI: små DOM-hjelpere (textContent, aldri innerHTML) ---------- */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function iconButton(label, symbol, onClick, disabled) {
    var button = el("button", "ab-icon-btn", symbol);
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.disabled = Boolean(disabled);
    button.addEventListener("click", onClick);
    return button;
  }

  var bar = null;
  var cartButton = null;
  var userArea = null;
  var cartCount = null;
  var drawer = null;
  var drawerBody = null;
  var closeButton = null;

  function buildBar() {
    bar = el("header", "ab-bar");

    var back = el("a", "ab-back", "← Tilbake til forsiden");
    back.href = "/";

    /* Logoen er den samme som på forsiden: Bolig.Velgerne */
    var logo = el("a", "ab-logo");
    logo.href = "/";
    logo.setAttribute("aria-label", "Bolig.Velgerne – til forsiden");
    logo.appendChild(document.createTextNode("Bolig"));
    logo.appendChild(el("span", "", "."));
    logo.appendChild(document.createTextNode("Velgerne"));

    var left = el("div", "ab-left");
    left.appendChild(logo);
    left.appendChild(back);

    cartButton = el("button", "ab-cart");
    cartButton.type = "button";
    cartButton.setAttribute("aria-haspopup", "dialog");
    cartButton.appendChild(document.createTextNode("Mine boligønsker ("));
    cartCount = el("span", "", "0");
    cartButton.appendChild(cartCount);
    cartButton.appendChild(document.createTextNode(")"));
    cartButton.addEventListener("click", openCart);

    userArea = el("span", "ab-user");
    var right = el("div", "ab-right");
    right.appendChild(userArea);
    right.appendChild(cartButton);

    bar.appendChild(left);
    bar.appendChild(right);
    document.body.insertBefore(bar, document.body.firstChild);
  }

  /* «Velkommen, navn» + Logg ut når innlogget, ellers en lenke til innlogging. */
  function updateUserUi() {
    if (!userArea) return;
    userArea.textContent = "";
    if (account.user) {
      userArea.appendChild(el("span", "ab-welcome", "Velkommen, " + account.user.name));
      /* Kunder har «Min side»; admin har dashbordet. */
      var isAdmin = account.user.role === "admin";
      cartButton.hidden = isAdmin;
      var homeLink = el("a", "ab-login", isAdmin ? "Dashbord" : "Min side");
      homeLink.href = isAdmin ? "/admin" : "/min-side";
      userArea.appendChild(homeLink);
      var logoutButton = el("button", "ab-logout", "Logg ut");
      logoutButton.type = "button";
      logoutButton.addEventListener("click", logout);
      userArea.appendChild(logoutButton);
    } else {
      var loginLink = el("a", "ab-login", "Logg inn");
      loginLink.href = "/login.html";
      userArea.appendChild(loginLink);
    }
  }

  function buildDrawer() {
    drawer = el("div", "ab-overlay");
    drawer.hidden = true;
    drawer.addEventListener("click", function (event) {
      if (event.target === drawer) closeCart();
    });

    var panel = el("aside", "ab-drawer");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "ab-drawer-title");

    var head = el("div", "ab-drawer-head");
    var title = el("h2", "", "Mine boligønsker");
    title.id = "ab-drawer-title";
    closeButton = iconButton("Lukk boligønskene","✕", closeCart);
    head.appendChild(title);
    head.appendChild(closeButton);

    drawerBody = el("div", "ab-drawer-body");
    panel.appendChild(head);
    panel.appendChild(drawerBody);
    drawer.appendChild(panel);
    document.body.appendChild(drawer);

    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      if (confirmDialog) closeConfirmDialog();
      else if (!drawer.hidden) closeCart();
    });
  }

  function wishRow(wish, index, total, locked) {
    var row = el("li", "ab-wish" + (index === 0 ? " first" : ""));

    var info = el("div", "ab-wish-info");
    info.appendChild(el("strong", "", index + 1 + ". Leilighet " + wish.id));
    info.appendChild(
      el("span", "", projectNames[wish.projectId] || wish.projectName),
    );
    var page = projectPages[wish.projectId];
    if (page) {
      var link = el("a", "", "Se prosjektet");
      link.href = page;
      info.appendChild(link);
    }
    row.appendChild(info);

    if (!locked) {
      row.appendChild(
        iconButton("Flytt opp", "↑", function () {
          move(index, -1);
        }, index === 0),
      );
      row.appendChild(
        iconButton("Flytt ned", "↓", function () {
          move(index, 1);
        }, index === total - 1),
      );
      row.appendChild(
        iconButton("Fjern fra boligønsker","✕", function () {
          remove(wish.id, wish.projectId);
        }),
      );
    }
    return row;
  }

  function renderDrawer() {
    var wishes = list();
    var locked = isConfirmed();
    drawerBody.textContent = "";

    drawerBody.appendChild(
      el(
        "p",
        "ab-sub",
        locked
          ? "Ønskene dine er bekreftet og kan ikke endres."
          : "Prioriter boligene dine. Nr. 1 er førstevalget.",
      ),
    );

    if (sessionReady && !account.user) {
      drawerBody.appendChild(
        el("p", "ab-empty", "Logg inn for å legge til og lagre boligønsker."),
      );
      var loginLink = el("a", "ab-primary ab-link-button", "Logg inn");
      loginLink.href = "/login.html";
      drawerBody.appendChild(loginLink);
      return;
    }

    if (wishes.length === 0) {
      drawerBody.appendChild(
        el("p", "ab-empty", "Du har ikke lagt til noen boliger ennå."),
      );
    } else {
      var listNode = el("ol", "ab-wish-list");
      wishes.forEach(function (wish, index) {
        listNode.appendChild(wishRow(wish, index, wishes.length, locked));
      });
      drawerBody.appendChild(listNode);
    }

    if (locked) {
      drawerBody.appendChild(
        el("p", "ab-success", "Takk! Boligønskene dine er bekreftet."),
      );
      var restart = el("button", "ab-secondary", "Start på nytt");
      restart.type = "button";
      restart.addEventListener("click", reset);
      drawerBody.appendChild(restart);
    } else {
      var confirmButton = el("button", "ab-primary", "Bekreft boligønskene");
      confirmButton.type = "button";
      confirmButton.disabled = wishes.length === 0;
      confirmButton.addEventListener("click", openConfirmDialog);
      drawerBody.appendChild(confirmButton);
    }
  }

  /* ---------- Pop-up: «Før du sender inn» ----------
     Alle tre punktene må krysses av før «Send valg» kan trykkes. */

  var confirmDialog = null;

  function closeConfirmDialog() {
    if (!confirmDialog) return;
    confirmDialog.remove();
    confirmDialog = null;
  }

  function openConfirmDialog() {
    var count = list().length;
    if (access() !== "open" || count === 0) return;
    closeConfirmDialog();

    var overlay = el("div", "ab-modal-overlay");
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) closeConfirmDialog();
    });

    var box = el("div", "ab-modal");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-labelledby", "ab-modal-title");

    var title = el("h2", "", "Før du sender inn");
    title.id = "ab-modal-title";
    box.appendChild(title);

    var items = [
      "Du har valgt " + count + (count === 1 ? " bolig" : " boliger"),
      "Du har sett kostnadene",
      "Du forstår prioriteringen",
    ];

    var sendButton = el("button", "ab-modal-send", "Send valg ✓");
    sendButton.type = "button";
    sendButton.disabled = true;

    var checks = [];
    function updateSend() {
      sendButton.disabled = !checks.every(function (button) {
        return button.getAttribute("aria-checked") === "true";
      });
    }

    var checklist = el("div", "ab-modal-checklist");
    items.forEach(function (text) {
      var item = el("button", "ab-modal-check");
      item.type = "button";
      item.setAttribute("role", "checkbox");
      item.setAttribute("aria-checked", "false");
      item.appendChild(el("span", "ab-modal-tick", "✓"));
      item.appendChild(el("span", "", text));
      item.addEventListener("click", function () {
        var checked = item.getAttribute("aria-checked") !== "true";
        item.setAttribute("aria-checked", String(checked));
        updateSend();
      });
      checks.push(item);
      checklist.appendChild(item);
    });
    box.appendChild(checklist);

    sendButton.addEventListener("click", function () {
      if (sendButton.disabled) return;
      closeConfirmDialog();
      confirm();
    });
    box.appendChild(sendButton);

    var cancel = el("button", "ab-modal-cancel", "Avbryt");
    cancel.type = "button";
    cancel.addEventListener("click", closeConfirmDialog);
    box.appendChild(cancel);

    overlay.appendChild(box);
    document.body.appendChild(overlay);
    confirmDialog = overlay;
    checks[0].focus();
  }

  function openCart() {
    renderDrawer();
    drawer.hidden = false;
    document.body.classList.add("ab-no-scroll");
    closeButton.focus();
  }

  function closeCart() {
    drawer.hidden = true;
    document.body.classList.remove("ab-no-scroll");
    cartButton.focus();
  }

  function refreshUi() {
    cartCount.textContent = String(list().length);
    if (!drawer.hidden) renderDrawer();
  }

  /* Bare interne adresser slipper gjennom (ingen «javascript:» eller andre nettsteder). */
  function isInternalPath(value) {
    return typeof value === "string" && /^\/[A-Za-z0-9_\-\/]*$/.test(value) && value.indexOf("//") === -1;
  }

  /* Navn og sideadresser kommer fra databasen. Feiler henting, vises navnet appen
     lagret, og lenker til prosjektsidene utelates. */
  function loadProjectNames() {
    fetch("/api/projects")
      .then(function (response) {
        return response.ok ? response.json() : null;
      })
      .then(function (body) {
        if (!body || !Array.isArray(body.projects)) return;
        body.projects.forEach(function (project) {
          if (isValidText(project.id) && isValidText(project.name)) {
            projectNames[project.id] = project.name;
          }
          if (isValidText(project.id) && isInternalPath(project.page)) {
            projectPages[project.id] = project.page;
          }
        });
        refreshUi();
        notify(); /* så Min side og andre som viser lenkene tegner seg på nytt */
      })
      .catch(function () {
        /* bruker lagret navn */
      });
  }

  function mountUi() {
    buildBar();
    buildDrawer();
    subscribe(refreshUi);
    refreshUi();
    loadProjectNames();
    loadSession();
    window.addEventListener("focus", refreshFromServer);
  }

  window.AluminiumWishes = {
    list: list,
    has: has,
    isConfirmed: isConfirmed,
    isLoggedIn: isLoggedIn,
    access: access,
    accessMessage: accessMessage,
    toggle: toggle,
    remove: remove,
    move: move,
    confirm: confirm,
    reset: reset,
    subscribe: subscribe,
    openCart: function () {
      if (drawer) openCart();
    },
    /* Adressen til prosjektets side, eller null. */
    pageFor: function (projectId) {
      return projectPages[projectId] || null;
    },
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountUi);
  } else {
    mountUi();
  }
})();
