/* Felles for alle prosjektsidene (A, B, D ...): boligønsker som handlekurv og
   en lik toppstolpe med «Tilbake til forsiden». Lastes som vanlig <script> før
   appene, og eksponerer window.AluminiumWishes.

   Handlekurven lagres i localStorage under én nøkkel. Alle prosjektsidene ligger
   på samme adresse, så de ser den samme listen. */
(function () {
  "use strict";

  if (window.AluminiumWishes) return;

  var WISHES_KEY = "aluminium-housing-wishes";
  var CONFIRMED_KEY = "aluminium-housing-wishes-confirmed";
  var MAX_TEXT_LENGTH = 100;
  /* Samme oppslag som projectPages i frontend/forside/src/data.js. */
  var PROJECT_PAGES = { A: "/prosjektA", B: "/prosjektB", D: "/prosjektD" };

  var listeners = [];
  /* Prosjektnavn fra databasen (/api/projects), så alle sider viser samme navn. */
  var projectNames = {};
  var memoryStore = {};
  var cachedRaw = null;
  var cachedWishes = [];

  /* ---------- Lagring (tåler at localStorage er blokkert) ---------- */

  function readStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      return memoryStore[key] === undefined ? null : memoryStore[key];
    }
  }

  function writeStorage(key, value) {
    try {
      if (value === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, value);
    } catch (error) {
      memoryStore[key] = value;
    }
  }

  function isValidText(value) {
    return (
      typeof value === "string" &&
      value.length > 0 &&
      value.length <= MAX_TEXT_LENGTH
    );
  }

  /* Lagret data er ikke betrodd: bare velformede ønsker slipper gjennom. */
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

  /* Samme objekt returneres til rå data endres (kreves av useSyncExternalStore). */
  function list() {
    var raw = readStorage(WISHES_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedWishes = parseWishes(raw);
    }
    return cachedWishes;
  }

  function isConfirmed() {
    return readStorage(CONFIRMED_KEY) === "true";
  }

  function notify() {
    listeners.slice().forEach(function (listener) {
      listener();
    });
  }

  function saveWishes(wishes) {
    writeStorage(WISHES_KEY, JSON.stringify(wishes));
    notify();
  }

  function subscribe(listener) {
    listeners.push(listener);
    return function unsubscribe() {
      listeners = listeners.filter(function (item) {
        return item !== listener;
      });
    };
  }

  /* Endringer fra en annen fane eller prosjektside. */
  window.addEventListener("storage", function (event) {
    if (event.key === null || event.key === WISHES_KEY || event.key === CONFIRMED_KEY) {
      notify();
    }
  });

  /* ---------- Handlekurv-operasjoner ---------- */

  function has(id, projectId) {
    return list().some(function (wish) {
      return wish.id === id && wish.projectId === projectId;
    });
  }

  /* Legger til eller fjerner. Returnerer false når handlekurven er låst. */
  function toggle(wish) {
    if (isConfirmed()) return false;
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
    if (isConfirmed() || !has(id, projectId)) return;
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
    if (isConfirmed() || index < 0 || index >= next.length || target < 0 || target >= next.length) {
      return;
    }
    var moved = next[index];
    next[index] = next[target];
    next[target] = moved;
    saveWishes(next);
  }

  function confirm() {
    if (list().length === 0) return;
    writeStorage(CONFIRMED_KEY, "true");
    notify();
  }

  function reset() {
    writeStorage(CONFIRMED_KEY, null);
    writeStorage(WISHES_KEY, null);
    notify();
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
  var cartCount = null;
  var drawer = null;
  var drawerBody = null;
  var closeButton = null;

  function buildBar() {
    bar = el("header", "ab-bar");

    var back = el("a", "ab-back", "← Tilbake til forsiden");
    back.href = "/";

    var brand = el("span", "ab-brand", "EIER Boligvelger");

    cartButton = el("button", "ab-cart");
    cartButton.type = "button";
    cartButton.setAttribute("aria-haspopup", "dialog");
    cartButton.appendChild(document.createTextNode("Mine boligønsker ("));
    cartCount = el("span", "", "0");
    cartButton.appendChild(cartCount);
    cartButton.appendChild(document.createTextNode(")"));
    cartButton.addEventListener("click", openCart);

    bar.appendChild(back);
    bar.appendChild(brand);
    bar.appendChild(cartButton);
    document.body.insertBefore(bar, document.body.firstChild);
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
      if (event.key === "Escape" && !drawer.hidden) closeCart();
    });
  }

  function wishRow(wish, index, total, locked) {
    var row = el("li", "ab-wish" + (index === 0 ? " first" : ""));

    var info = el("div", "ab-wish-info");
    info.appendChild(el("strong", "", index + 1 + ". Leilighet " + wish.id));
    info.appendChild(
      el("span", "", projectNames[wish.projectId] || wish.projectName),
    );
    var page = PROJECT_PAGES[wish.projectId];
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
      confirmButton.addEventListener("click", confirm);
      drawerBody.appendChild(confirmButton);
    }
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

  /* Navnene er bare pynt: feiler henting, vises navnet som appen lagret. */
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
        });
        refreshUi();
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
  }

  window.AluminiumWishes = {
    list: list,
    has: has,
    isConfirmed: isConfirmed,
    toggle: toggle,
    remove: remove,
    move: move,
    confirm: confirm,
    reset: reset,
    subscribe: subscribe,
    openCart: function () {
      if (drawer) openCart();
    },
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountUi);
  } else {
    mountUi();
  }
})();
