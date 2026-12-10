/* Aula Conjunta · Campus del estudiante
   Funciones locales del navegador. No representa autenticación ni sincronización con Routicket. */
(function () {
  "use strict";
  if (window.__AC_CAMPUS_LOADED__) return;
  window.__AC_CAMPUS_LOADED__ = true;
  try {
  var head = document.head || document.getElementsByTagName("head")[0];
  if (head && !document.querySelector('link[data-ac-campus-styles]')) {
    var styleLink = document.createElement("link");
    styleLink.rel = "stylesheet";
    styleLink.href = "/campus.css?v=20261207-1";
    styleLink.setAttribute("data-ac-campus-styles", "true");
    head.appendChild(styleLink);
  }
  if (head && !document.querySelector('link[rel="manifest"]')) {
    var manifestLink = document.createElement("link");
    manifestLink.rel = "manifest";
    manifestLink.href = "/manifest.webmanifest";
    head.appendChild(manifestLink);
  }
  if (head && !document.querySelector('meta[name="theme-color"]')) {
    var themeMeta = document.createElement("meta");
    themeMeta.name = "theme-color";
    themeMeta.content = "#121F3D";
    head.appendChild(themeMeta);
  }

  var KEY = "ac-campus-v1";
  var LEGACY_PROGRESS = "ac-progreso";
  var LEGACY_POINTS = "ac-puntos";
  var DEFAULTS = {
    weeklyGoal: 120,
    theme: "light",
    fontScale: 100,
    focusMode: false,
    favorites: [],
    tasks: [],
    notes: [],
    lastCourse: null,
    studySecondsByDay: {},
    studySecondsByCourse: {},
    studyDays: [],
    pomodoroCompleted: 0,
    bookmarks: []
  };

  function readJson(key, fallback) {
    try {
      var value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      return fallback;
    }
  }
  function saveJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (error) { showToast("No se pudo guardar: el almacenamiento del navegador está lleno."); return false; }
  }
  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULTS));
  }
  var state = readJson(KEY, null);
  if (!state || typeof state !== "object" || Array.isArray(state)) state = cloneDefaults();
  Object.keys(DEFAULTS).forEach(function (key) {
    if (typeof state[key] === "undefined") state[key] = DEFAULTS[key];
  });
  if (!Array.isArray(state.favorites)) state.favorites = [];
  if (!Array.isArray(state.tasks)) state.tasks = [];
  if (!Array.isArray(state.notes)) state.notes = [];
  if (!Array.isArray(state.studyDays)) state.studyDays = [];
  if (!Array.isArray(state.bookmarks)) state.bookmarks = [];
  if (!state.studySecondsByDay || typeof state.studySecondsByDay !== "object" || Array.isArray(state.studySecondsByDay)) state.studySecondsByDay = {};
  if (!state.studySecondsByCourse || typeof state.studySecondsByCourse !== "object" || Array.isArray(state.studySecondsByCourse)) state.studySecondsByCourse = {};
  state.tasks = state.tasks.filter(function (item) { return item && typeof item === "object"; });
  state.notes = state.notes.filter(function (item) { return item && typeof item === "object"; });
  function persist() { saveJson(KEY, state); }
  function localDay(date) {
    var d = date || new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function dateOffset(offset) {
    var d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + offset);
    return localDay(d);
  }
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function getCourses() {
    var el = document.getElementById("datos-cursos");
    if (!el) return [];
    try {
      var data = JSON.parse(el.textContent);
      return Array.isArray(data) ? data : [];
    } catch (error) { return []; }
  }
  var courses = getCourses();
  function legacyProgress() {
    var p = readJson(LEGACY_PROGRESS, {});
    return p && typeof p === "object" ? p : {};
  }
  function legacyPoints() {
    var p = readJson(LEGACY_POINTS, {});
    return p && typeof p === "object" ? p : {};
  }
  function countDone(slug) {
    var p = legacyProgress();
    var count = 0;
    Object.keys(p).forEach(function (key) {
      if (p[key] && key.indexOf(slug + "-") === 0) count++;
    });
    return count;
  }
  function getCourse(slug) {
    for (var i = 0; i < courses.length; i++) if (courses[i].slug === slug) return courses[i];
    return null;
  }
  function progressFor(course) {
    var total = Number(course && course.total) || 0;
    var done = course ? countDone(course.slug) : 0;
    return { done: done, total: total, percent: total ? Math.min(100, Math.round(done / total * 100)) : 0 };
  }
  function allProgress() {
    var total = 0, done = 0;
    courses.forEach(function (course) {
      var p = progressFor(course);
      total += p.total;
      done += Math.min(p.done, p.total);
    });
    return { done: done, total: total, percent: total ? Math.round(done / total * 100) : 0 };
  }
  function totalPoints() {
    var p = legacyPoints(), sum = 0;
    Object.keys(p).forEach(function (key) { sum += Number(p[key]) || 0; });
    return sum;
  }
  function currentSlug() {
    var bar = document.getElementById("progreso-curso");
    if (bar) return bar.getAttribute("data-curso") || "";
    var path = (location.pathname || "").split("/").pop().replace(/\.html?$/i, "");
    return getCourse(path) ? path : "";
  }
  var currentCourseSlug = currentSlug();
  var currentCourse = getCourse(currentCourseSlug);
  function markStudyDay() {
    var today = localDay();
    if (state.studyDays.indexOf(today) === -1) state.studyDays.push(today);
    if (state.studyDays.length > 500) state.studyDays = state.studyDays.slice(-500);
    persist();
  }
  function getStreak() {
    var days = state.studyDays.slice().sort();
    var check = state.studyDays.indexOf(localDay()) !== -1 ? 0 : -1;
    if (check === -1 && state.studyDays.indexOf(dateOffset(-1)) !== -1) check = -1;
    var streak = 0;
    for (var i = 0; i < 500; i++) {
      var key = dateOffset(check - i);
      if (days.indexOf(key) === -1) break;
      streak++;
    }
    return streak;
  }
  function weeklySeconds() {
    var total = 0;
    for (var i = 0; i < 7; i++) total += Number(state.studySecondsByDay[dateOffset(-i)]) || 0;
    return total;
  }
  function formatMinutes(seconds) {
    var m = Math.round((Number(seconds) || 0) / 60);
    if (m < 60) return m + " min";
    return Math.floor(m / 60) + " h " + (m % 60) + " min";
  }
  function showToast(message) {
    var el = document.getElementById("ac-campus-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "ac-campus-toast";
      el.className = "ac-campus-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add("visible");
    window.clearTimeout(el._timer);
    el._timer = window.setTimeout(function () { el.classList.remove("visible"); }, 2600);
  }

  /* Navegación compartida: el acceso al espacio del estudiante está presente en todas las páginas. */
  function makeNavLink(className) {
    var a = document.createElement("a");
    a.href = "estudio";
    a.className = className;
    a.innerHTML = '<i class="fa-solid fa-graduation-cap" aria-hidden="true"></i><span>Mi estudio</span>';
    a.setAttribute("aria-label", "Abrir mi espacio de estudio");
    if (location.pathname.indexOf("estudio") !== -1) a.classList.add("activo");
    return a;
  }
  var topbar = document.querySelector(".app-topbar");
  var sidebar = document.querySelector(".sidebar");
  var accountArea = document.getElementById("area-usuario");
  var sideNav = document.querySelector(".sidebar nav");
  /* En fichas de curso, los accesos y la cuenta viven en el menú lateral.
     La cabecera queda reservada para la marca y el botón de menú móvil. */
  if (sidebar && accountArea && accountArea.parentNode !== sidebar) {
    var sidebarBrand = sidebar.querySelector(".brand");
    if (sidebarBrand && sidebarBrand.nextSibling) sidebar.insertBefore(accountArea, sidebarBrand.nextSibling);
    else sidebar.insertBefore(accountArea, sidebar.firstChild);
  }
  var oldHeaderStudyLink = document.querySelector(".app-topbar .ac-header-study-link");
  if (oldHeaderStudyLink) oldHeaderStudyLink.remove();
  var oldCampusTopLink = document.querySelector(".app-topbar .ac-campus-top-link");
  if (oldCampusTopLink) oldCampusTopLink.remove();
  var existingHeaderMenuToggle = topbar && topbar.querySelector(".menu-toggle, #menu-toggle");
  if (topbar && sidebar && !existingHeaderMenuToggle && !document.getElementById("ac-mobile-menu-toggle")) {
    var menuToggle = document.createElement("button");
    menuToggle.type = "button";
    menuToggle.id = "ac-mobile-menu-toggle";
    menuToggle.className = "ac-mobile-menu-toggle";
    menuToggle.setAttribute("aria-label", "Abrir menú");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-controls", "ac-course-sidebar");
    menuToggle.innerHTML = '<i class="fa-solid fa-bars" aria-hidden="true"></i><span>Menú</span>';
    topbar.appendChild(menuToggle);
    sidebar.id = "ac-course-sidebar";
    var closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "ac-sidebar-close";
    closeButton.setAttribute("aria-label", "Cerrar menú");
    closeButton.innerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';
    sidebar.insertBefore(closeButton, sidebar.firstChild);
    var backdrop = document.createElement("div");
    backdrop.className = "ac-sidebar-backdrop";
    backdrop.hidden = true;
    backdrop.setAttribute("aria-hidden", "true");
    topbar.insertAdjacentElement("afterend", backdrop);
    document.body.classList.add("ac-mobile-menu-ready");
    function setCourseMenu(open) {
      sidebar.classList.toggle("ac-menu-open", open);
      document.body.classList.toggle("ac-menu-lock", open);
      backdrop.hidden = !open;
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      menuToggle.innerHTML = open
        ? '<i class="fa-solid fa-xmark" aria-hidden="true"></i><span>Cerrar</span>'
        : '<i class="fa-solid fa-bars" aria-hidden="true"></i><span>Menú</span>';
      if (open) closeButton.focus();
      else menuToggle.focus();
    }
    menuToggle.addEventListener("click", function () { setCourseMenu(!sidebar.classList.contains("ac-menu-open")); });
    closeButton.addEventListener("click", function () { setCourseMenu(false); });
    backdrop.addEventListener("click", function () { setCourseMenu(false); });
    sidebar.querySelectorAll("nav a").forEach(function (link) {
      link.addEventListener("click", function () {
        if (window.matchMedia("(max-width: 1023px)").matches) setCourseMenu(false);
      });
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && sidebar.classList.contains("ac-menu-open")) setCourseMenu(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth >= 1024) {
        sidebar.classList.remove("ac-menu-open");
        document.body.classList.remove("ac-menu-lock");
        backdrop.hidden = true;
        menuToggle.setAttribute("aria-expanded", "false");
      }
    });
  }
  var sideNav = document.querySelector(".sidebar nav");
  if (sideNav && !sideNav.querySelector('[data-nav="estudio"]')) {
    var side = makeNavLink("");
    side.setAttribute("data-nav", "estudio");
    sideNav.insertBefore(side, sideNav.querySelector('[data-nav="cursos"]')?.nextSibling || sideNav.firstChild);
  }
  var bottomNav = document.querySelector(".nav-inferior");
  if (bottomNav && !bottomNav.querySelector('[data-nav="estudio"]')) {
    var bottom = makeNavLink("");
    bottom.setAttribute("data-nav", "estudio");
    var studyNavCourseLink = bottomNav.querySelector('[data-nav="cursos"]');
    if (studyNavCourseLink && studyNavCourseLink.nextSibling) bottomNav.insertBefore(bottom, studyNavCourseLink.nextSibling);
    else bottomNav.appendChild(bottom);
  }
  document.querySelectorAll('[data-nav="estudio"]').forEach(function (link) {
    if (location.pathname.indexOf("estudio") !== -1) link.classList.add("activo");
  });

  /* Preferencias accesibles del alumno. */
  function applyPreferences() {
    document.documentElement.setAttribute("data-ac-theme", state.theme === "dark" ? "dark" : "light");
    document.documentElement.style.setProperty("--ac-font-scale", (Number(state.fontScale) || 100) + "%");
    document.body.classList.toggle("ac-focus-mode", !!state.focusMode);
  }
  applyPreferences();
  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) document.documentElement.classList.add("ac-reduced-motion");

  /* Actividad real: suma tiempo con pestaña visible e interacción reciente. */
  var lastActivity = Date.now();
  ["pointerdown", "keydown", "touchstart", "scroll"].forEach(function (eventName) {
    document.addEventListener(eventName, function () { lastActivity = Date.now(); }, { passive: true });
  });
  var lastSavedAt = Date.now();
  window.setInterval(function () {
    var now = Date.now();
    if (document.visibilityState !== "visible" || now - lastActivity > 120000) return;
    var elapsed = Math.min(20, Math.max(0, Math.round((now - lastSavedAt) / 1000)));
    if (elapsed <= 0) return;
    var day = localDay();
    state.studySecondsByDay[day] = (Number(state.studySecondsByDay[day]) || 0) + elapsed;
    if (currentCourseSlug) {
      state.studySecondsByCourse[currentCourseSlug] = (Number(state.studySecondsByCourse[currentCourseSlug]) || 0) + elapsed;
    }
    if (state.studySecondsByDay[day] >= 60) markStudyDay();
    if (now - lastSavedAt > 45000) persist();
    lastSavedAt = now;
    /* Actualiza solo el dato dinámico; reconstruir todo el dashboard cada 15 s
       interrumpe foco/lectura y genera trabajo de DOM innecesario. */
    if (document.getElementById("ac-campus-weekly-time")) {
      document.getElementById("ac-campus-weekly-time").textContent = formatMinutes(weeklySeconds());
    }
  }, 15000);
  document.addEventListener("visibilitychange", function () { lastActivity = Date.now(); lastSavedAt = Date.now(); });
  window.addEventListener("beforeunload", persist);

  /* Registra navegación y retoma el curso más reciente. */
  if (currentCourse) {
    state.lastCourse = { slug: currentCourse.slug, title: currentCourse.titulo, url: currentCourse.slug, at: Date.now() };
    persist();
  }
  document.addEventListener("click", function (event) {
    var lessonButton = event.target.closest && event.target.closest(".btn-leccion");
    var activity = event.target.closest && event.target.closest(".actividad");
    if (lessonButton || (activity && activity.classList.contains("completada"))) markStudyDay();
  });

  /* Herramientas comunes en cada lección: nota, guardar y modo concentración. */
  function injectCourseTools() {
    if (!currentCourse || !topbar || topbar.querySelector(".ac-course-tools")) return;
    var tools = document.createElement("div");
    tools.className = "ac-course-tools";
    tools.innerHTML =
      '<button type="button" data-action="note"><i class="fa-regular fa-note-sticky"></i> Nota</button>' +
      '<button type="button" data-action="favorite"><i class="fa-regular fa-bookmark"></i> Guardar</button>' +
      '<button type="button" data-action="focus"><i class="fa-solid fa-bullseye"></i> Enfocarme</button>';
    topbar.appendChild(tools);
    syncFavoriteButtons();
  }
  injectCourseTools();

  /* Catálogo: búsqueda, áreas, estado, orden y favoritos. */
  function normalizeSearch(value) { return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function categoryMap() {
    var map = {};
    document.querySelectorAll(".sidebar .cat").forEach(function (cat) {
      var title = (cat.querySelector(".cat-btn") || {}).textContent || "Otros";
      cat.querySelectorAll("a.sub[href]").forEach(function (a) {
        var slug = a.getAttribute("href").split("/").pop().replace(/\.html?$/i, "");
        map[slug] = title.replace(/\s+/g, " ").trim();
      });
    });
    return map;
  }
  var categories = categoryMap();
  function injectCatalogTools() {
    var catalog = document.getElementById("catalogo");
    if (!catalog || document.getElementById("ac-catalog-tools")) return;
    var cards = Array.prototype.slice.call(catalog.querySelectorAll(".card"));
    var wrap = document.createElement("section");
    wrap.id = "ac-catalog-tools";
    wrap.className = "ac-catalog-tools card";
    var opts = ['<option value="">Todas las áreas</option>'];
    var unique = {};
    cards.forEach(function (card) {
      var bar = card.querySelector(".mini-progreso");
      var slug = bar && bar.getAttribute("data-curso");
      if (slug && categories[slug] && !unique[categories[slug]]) {
        unique[categories[slug]] = true;
        opts.push('<option value="' + escapeHtml(categories[slug]) + '">' + escapeHtml(categories[slug]) + "</option>");
      }
    });
    wrap.innerHTML =
      '<div><label for="ac-course-search">Buscar un curso</label><input id="ac-course-search" type="search" placeholder="Ej. inglés, marketing, inteligencia artificial" autocomplete="off"></div>' +
      '<div class="ac-catalog-selects"><div><label for="ac-course-category">Área</label><select id="ac-course-category">' + opts.join("") + "</select></div>" +
      '<div><label for="ac-course-status">Mi avance</label><select id="ac-course-status"><option value="">Todos</option><option value="new">Sin empezar</option><option value="progress">En progreso</option><option value="done">Completados</option><option value="saved">Guardados</option></select></div>' +
      '<div><label for="ac-course-sort">Ordenar por</label><select id="ac-course-sort"><option value="featured">Orden recomendado</option><option value="name">Nombre A–Z</option><option value="progress">Mayor avance</option><option value="recent">Actividad reciente</option></select></div></div>' +
      '<p id="ac-course-results" aria-live="polite"></p>';
    catalog.parentNode.insertBefore(wrap, catalog);
    cards.forEach(function (card) {
      var bar = card.querySelector(".mini-progreso");
      var slug = bar && bar.getAttribute("data-curso");
      if (!slug) return;
      card.setAttribute("data-ac-course", slug);
      var heading = card.querySelector("h2");
      if (heading && !heading.querySelector(".ac-favorite")) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "ac-favorite";
        b.setAttribute("data-favorite-course", slug);
        b.setAttribute("aria-label", "Guardar curso en favoritos");
        b.innerHTML = '<i class="fa-regular fa-bookmark"></i>';
        heading.appendChild(b);
      }
    });
    function filter() {
      var query = normalizeSearch(document.getElementById("ac-course-search").value || "");
      var category = document.getElementById("ac-course-category").value;
      var status = document.getElementById("ac-course-status").value;
      var sort = document.getElementById("ac-course-sort").value;
      var enriched = cards.map(function (card, index) {
        var slug = card.getAttribute("data-ac-course");
        var course = getCourse(slug) || {};
        var p = progressFor(course);
        var favorite = state.favorites.indexOf(slug) !== -1;
        var haystack = normalizeSearch((card.textContent || "") + " " + (card.getAttribute("data-tags") || "") + " " + (card.getAttribute("data-etiquetas") || "") + " " + (card.getAttribute("data-keywords") || "") + " " + (course.descripcion || course.description || ""));
        return { card: card, slug: slug, index: index, p: p, favorite: favorite, haystack: haystack, category: categories[slug] || "Otros", at: state.lastCourse && state.lastCourse.slug === slug ? state.lastCourse.at : 0 };
      });
      var shown = enriched.filter(function (item) {
        if (query && !query.split(" ").every(function (term) { return item.haystack.indexOf(term) !== -1; })) return false;
        if (category && item.category !== category) return false;
        if (status === "new" && item.p.done > 0) return false;
        if (status === "progress" && (item.p.done === 0 || item.p.percent === 100)) return false;
        if (status === "done" && item.p.percent < 100) return false;
        if (status === "saved" && !item.favorite) return false;
        return true;
      });
      shown.sort(function (a, b) {
        if (sort === "name") return (getCourse(a.slug).titulo).localeCompare(getCourse(b.slug).titulo, "es");
        if (sort === "progress") return b.p.percent - a.p.percent;
        if (sort === "recent") return b.at - a.at;
        return a.index - b.index;
      });
      var parent = cards[0] && cards[0].parentNode;
      shown.forEach(function (item) { parent.appendChild(item.card); item.card.hidden = false; });
      enriched.filter(function (item) { return shown.indexOf(item) === -1; }).forEach(function (item) { item.card.hidden = true; });
      document.getElementById("ac-course-results").textContent = "Mostrando " + shown.length + " de " + cards.length + " cursos";
      syncFavoriteButtons();
    }
    ["ac-course-search", "ac-course-category", "ac-course-status", "ac-course-sort"].forEach(function (id) {
      var el = document.getElementById(id);
      el.addEventListener(id === "ac-course-search" ? "input" : "change", filter);
    });
    filter();
  }
  function syncFavoriteButtons() {
    document.querySelectorAll("[data-favorite-course]").forEach(function (button) {
      var active = state.favorites.indexOf(button.getAttribute("data-favorite-course")) !== -1;
      button.classList.toggle("is-saved", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
      button.innerHTML = active ? '<i class="fa-solid fa-bookmark"></i>' : '<i class="fa-regular fa-bookmark"></i>';
      button.setAttribute("aria-label", active ? "Quitar de guardados" : "Guardar curso en favoritos");
    });
  }
  function toggleFavorite(slug) {
    var i = state.favorites.indexOf(slug);
    if (i === -1) state.favorites.push(slug); else state.favorites.splice(i, 1);
    persist();
    syncFavoriteButtons();
    renderDashboard();
    showToast(i === -1 ? "Curso guardado en tu lista." : "Curso quitado de tu lista.");
  }
  injectCatalogTools();
  document.addEventListener("click", function (event) {
    var favorite = event.target.closest && event.target.closest("[data-favorite-course]");
    if (favorite) {
      event.preventDefault();
      event.stopPropagation();
      toggleFavorite(favorite.getAttribute("data-favorite-course"));
    }
    var tool = event.target.closest && event.target.closest(".ac-course-tools [data-action]");
    if (tool) {
      var action = tool.getAttribute("data-action");
      if (action === "note") openNoteEditor(currentCourseSlug);
      if (action === "favorite") toggleFavorite(currentCourseSlug);
      if (action === "focus") toggleFocusMode();
    }
  });

  /* Modal de notas compartido por todas las lecciones. */
  function openNoteEditor(slug) {
    if (!slug) return;
    var note = state.notes.find(function (n) { return n.courseSlug === slug; }) || { title: "", body: "" };
    var overlay = document.getElementById("ac-note-modal");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "ac-note-modal";
      overlay.className = "ac-modal";
      overlay.innerHTML = '<div class="ac-modal-box" role="dialog" aria-modal="true" aria-labelledby="ac-note-title">' +
        '<button type="button" class="ac-modal-close" aria-label="Cerrar">×</button><h2 id="ac-note-title">Mi cuaderno</h2>' +
        '<label for="ac-note-heading">Título</label><input id="ac-note-heading" type="text" maxlength="100" placeholder="Idea principal">' +
        '<label for="ac-note-body">Notas de esta clase</label><textarea id="ac-note-body" rows="8" maxlength="12000" placeholder="Escribe tus apuntes aquí…"></textarea>' +
        '<p class="ac-note-status" aria-live="polite">Se guarda en este navegador.</p><div class="ac-modal-actions"><button type="button" class="ac-btn-primary" id="ac-note-save">Guardar nota</button><button type="button" class="ac-btn-secondary ac-modal-close">Cerrar</button></div></div>';
      document.body.appendChild(overlay);
      overlay.querySelectorAll(".ac-modal-close").forEach(function (b) { b.addEventListener("click", closeNoteEditor); });
      overlay.addEventListener("click", function (e) { if (e.target === overlay) closeNoteEditor(); });
      overlay.querySelector("#ac-note-save").addEventListener("click", function () { saveNote(slug); });
      overlay.querySelector("#ac-note-body").addEventListener("input", function () {
        overlay.querySelector(".ac-note-status").textContent = "Cambios pendientes; pulsa Guardar nota.";
      });
    }
    overlay.dataset.courseSlug = slug;
    overlay.querySelector("#ac-note-heading").value = note.title || "";
    overlay.querySelector("#ac-note-body").value = note.body || "";
    overlay.querySelector(".ac-note-status").textContent = note.updatedAt ? "Última edición: " + new Date(note.updatedAt).toLocaleString("es-MX") : "Se guarda en este navegador.";
    overlay.classList.add("open");
    overlay.querySelector("#ac-note-heading").focus();
  }
  function saveNote(slug) {
    var overlay = document.getElementById("ac-note-modal");
    if (!overlay) return;
    var title = overlay.querySelector("#ac-note-heading").value.trim();
    var body = overlay.querySelector("#ac-note-body").value.trim();
    var old = state.notes.find(function (n) { return n.courseSlug === slug; });
    if (!body && !title) {
      state.notes = state.notes.filter(function (n) { return n.courseSlug !== slug; });
    } else {
      var item = old || { id: "note-" + Date.now(), courseSlug: slug };
      item.title = title || (getCourse(slug) || {}).titulo || "Apuntes";
      item.body = body;
      item.updatedAt = Date.now();
      if (!old) state.notes.push(item);
      state.bookmarks = state.bookmarks.filter(function (b) { return b.courseSlug !== slug; });
    }
    persist();
    overlay.querySelector(".ac-note-status").textContent = "Nota guardada en este navegador.";
    renderDashboard();
    showToast("Tu nota quedó guardada.");
  }
  function closeNoteEditor() {
    var overlay = document.getElementById("ac-note-modal");
    if (overlay) overlay.classList.remove("open");
  }

  /* Modo concentración: oculta navegación secundaria y deja lectura limpia. */
  function toggleFocusMode() {
    state.focusMode = !state.focusMode;
    persist();
    applyPreferences();
    showToast(state.focusMode ? "Modo concentración activado. Pulsa Esc para salir." : "Modo concentración desactivado.");
  }
  document.addEventListener("keydown", function (event) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      var search = document.getElementById("ac-course-search");
      if (search) { event.preventDefault(); search.focus(); }
    }
    if (event.key === "Escape") {
      if (document.getElementById("ac-note-modal")?.classList.contains("open")) closeNoteEditor();
      if (state.focusMode) { state.focusMode = false; persist(); applyPreferences(); }
    }
  });

  /* Resumen de campus y herramientas del alumno. */
  function getAchievements() {
    var p = allProgress();
    var streak = getStreak();
    var weeks = weeklySeconds();
    return [
      { icon: "fa-seedling", title: "Primer paso", description: "Completa tu primera lección o actividad", earned: p.done >= 1 },
      { icon: "fa-book-open", title: "Constancia", description: "Completa 10 pasos de estudio", earned: p.done >= 10 },
      { icon: "fa-bolt", title: "Racha de 3 días", description: "Estudia 3 días consecutivos", earned: streak >= 3 },
      { icon: "fa-clock", title: "Una hora de estudio", description: "Acumula 60 minutos activos", earned: weeks >= 3600 },
      { icon: "fa-trophy", title: "Meta cumplida", description: "Completa al menos un curso", earned: courses.some(function (c) { return progressFor(c).percent === 100; }) }
    ];
  }
  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
  }
  function courseLink(course, label) {
    if (!course) return '<p>Aún no hay un curso registrado. Explora el catálogo y elige por dónde empezar.</p>';
    var p = progressFor(course);
    var lastStep = readJson("ac-last-step", null);
    var target = lastStep && lastStep.course === course.slug ? course.slug + "#" + encodeURIComponent(lastStep.anchor) : course.slug;
    return '<div class="ac-course-resume"><div><strong>' + escapeHtml(course.titulo) + '</strong><p>' + p.done + " de " + p.total + " pasos · " + p.percent + '%</p><div class="ac-meter"><span style="width:' + p.percent + '%"></span></div></div><a class="ac-btn-primary" href="' + escapeHtml(target) + '"><i class="fa-solid fa-play"></i> ' + escapeHtml(label || "Continuar estudiando") + '</a></div>';
  }
  function renderDashboard() {
    var root = document.getElementById("campus-dashboard");
    if (!root) return;
    var overall = allProgress();
    var recent = state.lastCourse ? getCourse(state.lastCourse.slug) : null;
    if (!recent) recent = courses.filter(function (c) { return progressFor(c).done > 0 && progressFor(c).percent < 100; }).sort(function (a, b) { return progressFor(b).done - progressFor(a).done; })[0] || null;
    var mins = weeklySeconds();
    var goal = Math.max(30, Number(state.weeklyGoal) || 120) * 60;
    var goalPct = Math.min(100, Math.round(mins / goal * 100));
    var achievements = getAchievements();
    var pendingTasks = state.tasks.filter(function (t) { return !t.done; });
    var recentNotes = state.notes.slice().sort(function (a, b) { return b.updatedAt - a.updatedAt; });
    var profile = readJson("ac-usuario", null);
    var greeting = profile && profile.nombre ? "Hola, " + escapeHtml(profile.nombre) : "Tu espacio de estudio";
    root.innerHTML =
      '<section class="ac-welcome"><div><p class="ac-eyebrow">CAMPUS ROUTICKET</p><h2>' + greeting + '</h2><p>Organiza tus clases, retoma tu aprendizaje y gana 5 puntos por cada lección y 10 por cada actividad. Además, cuentas con $200 MXN de crédito promocional para cursos piloto elegibles.</p><span class="ac-local-note"><i class="fa-solid fa-cloud-arrow-up"></i> El progreso se sincroniza con tu correo Routicket.</span></div><div class="ac-welcome-actions"><a class="ac-btn-primary" href="/#catalogo"><i class="fa-solid fa-compass"></i> Explorar cursos</a><a class="ac-btn-secondary" href="/premium"><i class="fa-solid fa-star"></i> Activar Aula Premium</a><a class="ac-btn-secondary" href="/progreso"><i class="fa-solid fa-chart-line"></i> Ver progreso</a><a class="ac-btn-secondary" href="/comunidad"><i class="fa-solid fa-comments"></i> Chat por categoría</a></div></section>' +
      '<section class="ac-commerce-grid"><article class="ac-panel ac-promo-panel"><div class="ac-panel-heading"><div><p class="ac-eyebrow">BENEFICIO DE BIENVENIDA</p><h3>Tu saldo promocional</h3></div><i class="fa-solid fa-gift"></i></div><strong class="ac-promo-amount" id="ac-promo-amount">$200.00 <small>MXN</small></strong><p>Crédito de bienvenida para comprar cursos piloto elegibles de $10 MXN. Se aplica automáticamente antes de usar tu Wallet real.</p><span class="ac-promo-footnote">No es efectivo ni saldo retirable. Cuando se agote, los cursos podrán pagarse con Wallet Routicket.</span></article><article class="ac-panel ac-wallet-panel"><div class="ac-panel-heading"><div><p class="ac-eyebrow">PAGOS ROUTICKET</p><h3>Tu Wallet</h3></div><i class="fa-solid fa-wallet"></i></div><p>Consulta aquí tu saldo oficial de Routicket. Es independiente de cualquier beneficio promocional de Aula Conjunta.</p><div class="ac-wallet-balance" aria-live="polite"><p>Preparando consulta segura del Wallet…</p></div></article><article class="ac-panel ac-community-panel"><div class="ac-panel-heading"><div><p class="ac-eyebrow">COMUNIDAD</p><h3>Aprende con otros</h3></div><i class="fa-solid fa-comments"></i></div><p>Participa en conversaciones, comparte ideas y propón talleres o actividades con otros estudiantes.</p><div class="ac-community-actions"><a class="ac-btn-primary" href="/comunidad"><i class="fa-solid fa-comments"></i> Abrir comunidad</a><a class="ac-btn-secondary" href="/comunidad#global"><i class="fa-solid fa-inbox"></i> Conversaciones</a></div></article><article class="ac-panel ac-notification-panel"><div class="ac-panel-heading"><div><p class="ac-eyebrow">ACTIVIDAD</p><h3>Notificaciones</h3></div><span class="ac-count" id="ac-notification-count">0</span></div><div id="ac-notification-list"><p class="ac-empty">Inicia sesión con Routicket para recibir avisos de respuestas y menciones.</p></div></article></section>' +
      '<section class="ac-stats"><article><span class="ac-stat-icon"><i class="fa-solid fa-chart-line"></i></span><strong>' + overall.percent + '%</strong><small>Avance global</small></article><article><span class="ac-stat-icon"><i class="fa-solid fa-clock"></i></span><strong id="ac-campus-weekly-time">' + formatMinutes(mins) + '</strong><small>Estudio activo (7 días)</small></article><article><span class="ac-stat-icon"><i class="fa-solid fa-fire"></i></span><strong>' + getStreak() + '</strong><small>Días de racha</small></article><article><span class="ac-stat-icon"><i class="fa-solid fa-star"></i></span><strong>' + totalPoints() + '</strong><small>Puntos obtenidos</small></article></section>' +
      '<section class="ac-campus-grid">' +
        '<article class="ac-panel ac-panel-wide"><div class="ac-panel-heading"><div><p class="ac-eyebrow">SIGUE DONDE TE QUEDASTE</p><h3>Continuar estudiando</h3></div><a href="/progreso">Mi progreso</a></div>' + courseLink(recent, "Reanudar curso") + '</article>' +
        '<article class="ac-panel"><div class="ac-panel-heading"><div><p class="ac-eyebrow">OBJETIVO SEMANAL</p><h3>Tu ritmo de aprendizaje</h3></div><i class="fa-solid fa-bullseye"></i></div><strong class="ac-goal-value">' + formatMinutes(mins) + ' / ' + formatMinutes(goal) + '</strong><div class="ac-meter"><span style="width:' + goalPct + '%"></span></div><p>' + goalPct + '% de tu meta semanal</p><form id="ac-goal-form" class="ac-inline-form"><label for="ac-goal-select">Meta por semana</label><select id="ac-goal-select"><option value="60">1 hora</option><option value="120">2 horas</option><option value="180">3 horas</option><option value="300">5 horas</option><option value="600">10 horas</option></select><button class="ac-btn-secondary" type="submit">Guardar meta</button></form></article>' +
        '<article class="ac-panel"><div class="ac-panel-heading"><div><p class="ac-eyebrow">PLAN DE ESTUDIO</p><h3>Próximas tareas</h3></div><span class="ac-count">' + pendingTasks.length + '</span></div><form id="ac-task-form" class="ac-task-form"><input id="ac-task-text" type="text" maxlength="140" placeholder="Ej. Terminar el módulo 2" required><input id="ac-task-date" type="date" min="' + localDay() + '"><select id="ac-task-course"><option value="">Sin curso</option>' + courses.map(function (c) { return '<option value="' + escapeHtml(c.slug) + '">' + escapeHtml(c.titulo) + '</option>'; }).join("") + '</select><button class="ac-btn-primary" type="submit">Añadir tarea</button></form><div id="ac-task-list">' + renderTasks() + '</div></article>' +
        '<article class="ac-panel"><div class="ac-panel-heading"><div><p class="ac-eyebrow">CUADERNO</p><h3>Mis apuntes</h3></div><span class="ac-count">' + state.notes.length + '</span></div><div id="ac-notes-list">' + renderNotes(recentNotes.slice(0, 4)) + '</div><a class="ac-text-link" href="#cuaderno" data-action="jump-notes">Abrir cuaderno completo</a></article>' +
        '<article class="ac-panel"><div class="ac-panel-heading"><div><p class="ac-eyebrow">LISTA PERSONAL</p><h3>Cursos guardados</h3></div><span class="ac-count">' + state.favorites.length + '</span></div>' + renderFavorites() + '</article>' +
        '<article class="ac-panel"><div class="ac-panel-heading"><div><p class="ac-eyebrow">RECONOCIMIENTOS</p><h3>Logros de aprendizaje</h3></div><i class="fa-solid fa-medal"></i></div><div class="ac-achievements">' + achievements.map(function (a) { return '<div class="ac-achievement ' + (a.earned ? "earned" : "locked") + '"><i class="fa-solid ' + a.icon + '"></i><span><strong>' + a.title + '</strong><small>' + a.description + '</small></span></div>'; }).join("") + '</div></article>' +
        '<article class="ac-panel ac-panel-wide" id="temporizador"><div class="ac-panel-heading"><div><p class="ac-eyebrow">SESIÓN DE ESTUDIO</p><h3>Temporizador de concentración</h3></div><i class="fa-solid fa-hourglass-half"></i></div><div class="ac-timer"><strong id="ac-timer-display">25:00</strong><span id="ac-timer-label">Bloque de estudio</span><div class="ac-timer-actions"><button class="ac-btn-primary" type="button" id="ac-timer-start">Iniciar</button><button class="ac-btn-secondary" type="button" id="ac-timer-pause" disabled>Pausar</button><button class="ac-btn-secondary" type="button" id="ac-timer-reset">Reiniciar</button></div><div class="ac-timer-modes"><button type="button" data-timer="25" class="active">25 min</button><button type="button" data-timer="50">50 min</button><button type="button" data-timer="5">Descanso 5 min</button></div></div></article>' +
        '<article class="ac-panel" id="cuaderno"><div class="ac-panel-heading"><div><p class="ac-eyebrow">ORGANIZACIÓN</p><h3>Preferencias</h3></div><i class="fa-solid fa-sliders"></i></div><div class="ac-settings"><label for="ac-theme-select">Apariencia</label><select id="ac-theme-select"><option value="light">Clara</option><option value="dark">Oscura</option></select><label for="ac-font-select">Tamaño de texto</label><select id="ac-font-select"><option value="90">Pequeño</option><option value="100">Normal</option><option value="110">Grande</option><option value="120">Muy grande</option></select><label class="ac-reminder-setting"><input type="checkbox" id="ac-reminder-toggle"><span><strong>Recordatorio por correo</strong><small>Un aviso si pasan 24 horas sin continuar.</small></span><i class="fa-solid fa-bell"></i></label><label class="ac-reminder-setting"><input type="checkbox" id="ac-progress-email-toggle"><span><strong>Felicitaciones y avances</strong><small>Correos al alcanzar 25%, 50%, 75% y terminar un curso.</small></span><i class="fa-solid fa-award"></i></label><button type="button" id="ac-focus-toggle" class="ac-btn-secondary"><i class="fa-solid fa-eye-slash"></i> Activar concentración</button></div></article>' +
        '<article class="ac-panel" id="ac-backup"><div class="ac-panel-heading"><div><p class="ac-eyebrow">PORTABILIDAD</p><h3>Respaldo de estudio</h3></div><i class="fa-solid fa-cloud-arrow-down"></i></div><p>Exporta o recupera tu perfil local, tus notas, tareas, favoritos y métricas de este navegador.</p><div class="ac-backup-actions"><button class="ac-btn-primary" type="button" id="ac-export">Descargar respaldo</button><label class="ac-btn-secondary" for="ac-import-file">Importar respaldo</label><input id="ac-import-file" type="file" accept="application/json,.json" hidden></div><p class="ac-small-print">El archivo de respaldo contiene información de estudio personal. Guárdalo en un lugar privado.</p></article>' +
      '</section>';
    bindDashboard();
    refreshPromoAndNotifications();
  }
  function refreshPromoAndNotifications() {
    var amount = document.getElementById("ac-promo-amount");
    var cents = Number(localStorage.getItem("ac-promo-balance-cents"));
    if (amount && Number.isFinite(cents)) amount.innerHTML = (cents / 100).toLocaleString("es-MX", { style: "currency", currency: "MXN" }) + ' <small>MXN</small>';
    var tokens = {};
    try { tokens = JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) {}
    var walletPanel = document.querySelector(".ac-wallet-panel");
    var walletBody = walletPanel && walletPanel.querySelector(".ac-wallet-balance");
    if (walletBody) {
      if (!tokens.access_token) {
        walletBody.innerHTML = '<p class="ac-empty">Inicia sesión con Routicket para consultar tu saldo real.</p><a class="ac-btn-secondary" href="/oauth-login">Conectar Routicket</a>';
      } else {
        walletBody.innerHTML = '<p class="ac-wallet-loading"><i class="fa-solid fa-spinner fa-spin"></i> Consultando tu saldo…</p>';
        fetch("/api/aula-conjunta?action=wallet", { headers: { Authorization: "Bearer " + tokens.access_token, Accept: "application/json" }, cache: "no-store" })
          .then(function (response) { return response.json().then(function (data) { return { response: response, data: data }; }); })
          .then(function (result) {
            if (result.response.status === 403 && result.data.error === "wallet_scope_required") {
              walletBody.innerHTML = '<p>Tu sesión necesita autorizar el permiso Wallet.</p><button type="button" class="ac-btn-primary" id="ac-wallet-authorize">Autorizar Wallet</button>';
              var authorize = document.getElementById("ac-wallet-authorize");
              if (authorize) authorize.addEventListener("click", function () {
                if (window.startRouticketLogin) window.startRouticketLogin().catch(function () { showToast("No se pudo iniciar la autorización de Wallet."); });
                else window.location.href = "/oauth-login";
              });
              return;
            }
            if (!result.response.ok || !result.data.ok) throw new Error("wallet_unavailable");
            var balance = new Intl.NumberFormat("es-MX", { style: "currency", currency: result.data.currency || "MXN" }).format(Number(result.data.balance) || 0);
            walletBody.innerHTML = '<strong class="ac-wallet-real-balance">' + balance + '</strong><p class="ac-small-print">Saldo oficial de Routicket · consulta de solo lectura</p><a class="ac-btn-secondary" href="https://routicket.com/plugins/bank2/user/fondos.php" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> Administrar Wallet</a>';
          })
          .catch(function () {
            walletBody.innerHTML = '<p>No pudimos consultar tu Wallet en este momento.</p><button type="button" class="ac-btn-secondary" id="ac-wallet-retry">Reintentar</button>';
            var retry = document.getElementById("ac-wallet-retry");
            if (retry) retry.addEventListener("click", refreshPromoAndNotifications);
          });
      }
    }
    if (!tokens.access_token) return;
    fetch("/api/aula-conjunta?action=notifications", { headers: { Authorization: "Bearer " + tokens.access_token }, cache: "no-store" })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (data) {
        if (!data || !data.ok) return;
        var count = document.getElementById("ac-notification-count");
        var list = document.getElementById("ac-notification-list");
        if (count) count.textContent = String(data.unread || 0);
        if (!list) return;
        list.innerHTML = data.notifications && data.notifications.length ? data.notifications.slice(0, 6).map(function (item) {
          var course = getCourse(item.course);
          return '<a class="ac-notification-row" href="' + escapeHtml(item.course) + '#comentarios"><i class="fa-solid ' + (item.type === "reply" ? "fa-reply" : item.type === "new_course" ? "fa-book-open" : "fa-at") + '"></i><span><strong>' + escapeHtml(item.from || "Aula Conjunta") + '</strong><small>' + escapeHtml(item.text || "Nueva actividad") + ' · ' + escapeHtml(course ? course.titulo : item.course) + '</small></span></a>';
        }).join("") : '<p class="ac-empty">Aún no tienes notificaciones. Te avisaremos cuando respondan o te mencionen.</p>';
      }).catch(function () {});
  }
  window.addEventListener("ac-promo-balance-updated", refreshPromoAndNotifications);
  window.addEventListener("ac-routicket-session-ready", refreshPromoAndNotifications);
  function renderTasks() {
    if (!state.tasks.length) return '<p class="ac-empty">Todavía no tienes tareas. Añade una meta pequeña para comenzar.</p>';
    return state.tasks.slice().sort(function (a, b) {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return (a.due || "9999").localeCompare(b.due || "9999");
    }).slice(0, 8).map(function (task) {
      return '<div class="ac-task ' + (task.done ? "done" : "") + '"><label><input type="checkbox" data-task-done="' + escapeHtml(task.id) + '"' + (task.done ? " checked" : "") + '> <span>' + escapeHtml(task.text) + '</span></label><small>' + (task.due ? "Fecha: " + escapeHtml(task.due) : "Sin fecha") + '</small><button type="button" data-task-remove="' + escapeHtml(task.id) + '" aria-label="Eliminar tarea">×</button></div>';
    }).join("");
  }
  function renderNotes(list) {
    if (!list.length) return '<p class="ac-empty">Tus notas de clase aparecerán aquí. Entra a un curso y pulsa “Nota”.</p>';
    return list.map(function (note) {
      var course = getCourse(note.courseSlug);
      return '<button type="button" class="ac-note-row" data-open-note="' + escapeHtml(note.courseSlug) + '"><span><strong>' + escapeHtml(note.title || "Apuntes") + '</strong><small>' + escapeHtml(course ? course.titulo : note.courseSlug) + '</small></span><i class="fa-solid fa-chevron-right"></i></button>';
    }).join("");
  }
  function renderFavorites() {
    var list = state.favorites.map(getCourse).filter(Boolean);
    if (!list.length) return '<p class="ac-empty">Guarda un curso desde el catálogo para tenerlo a mano.</p>';
    return list.slice(0, 5).map(function (course) {
      return '<a class="ac-favorite-row" href="' + escapeHtml(course.slug) + '"><i class="fa-solid fa-bookmark"></i>' + escapeHtml(course.titulo) + '</a>';
    }).join("");
  }
  function bindDashboard() {
    var goalForm = document.getElementById("ac-goal-form");
    var goalSelect = document.getElementById("ac-goal-select");
    if (goalSelect) goalSelect.value = String(state.weeklyGoal);
    if (goalForm) goalForm.addEventListener("submit", function (e) {
      e.preventDefault();
      state.weeklyGoal = Number(goalSelect.value) || 120;
      persist(); renderDashboard(); showToast("Meta semanal actualizada.");
    });
    var taskForm = document.getElementById("ac-task-form");
    if (taskForm) taskForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var input = document.getElementById("ac-task-text");
      var text = input.value.trim();
      if (!text) return;
      state.tasks.push({ id: "task-" + Date.now(), text: text, due: document.getElementById("ac-task-date").value, courseSlug: document.getElementById("ac-task-course").value, done: false, createdAt: Date.now() });
      markStudyDay(); persist(); renderDashboard(); showToast("Tarea añadida a tu plan.");
    });
    var themeSelect = document.getElementById("ac-theme-select");
    var fontSelect = document.getElementById("ac-font-select");
    if (themeSelect) { themeSelect.value = state.theme; themeSelect.addEventListener("change", function () { state.theme = themeSelect.value; persist(); applyPreferences(); }); }
    if (fontSelect) { fontSelect.value = String(state.fontScale); fontSelect.addEventListener("change", function () { state.fontScale = Number(fontSelect.value); persist(); applyPreferences(); }); }
    var reminder = document.getElementById("ac-reminder-toggle");
    if (reminder) {
      reminder.checked = localStorage.getItem("ac-reminders-enabled") === "true";
      reminder.addEventListener("change", function () {
        localStorage.setItem("ac-reminders-enabled", reminder.checked ? "true" : "false");
        if (window.queueAulaCloudSync) window.queueAulaCloudSync(true);
        showToast(reminder.checked ? "Recordatorio por correo activado." : "Recordatorio por correo desactivado.");
      });
    }
    var progressEmail = document.getElementById("ac-progress-email-toggle");
    if (progressEmail) {
      progressEmail.checked = localStorage.getItem("ac-progress-emails-enabled") !== "false";
      progressEmail.addEventListener("change", function () {
        localStorage.setItem("ac-progress-emails-enabled", progressEmail.checked ? "true" : "false");
        if (window.queueAulaCloudSync) window.queueAulaCloudSync(true);
        showToast(progressEmail.checked ? "Felicitaciones por correo activadas." : "Avisos de avance desactivados.");
      });
    }
    var focus = document.getElementById("ac-focus-toggle");
    if (focus) focus.addEventListener("click", toggleFocusMode);
    var exp = document.getElementById("ac-export");
    if (exp) exp.addEventListener("click", exportBackup);
    var imp = document.getElementById("ac-import-file");
    if (imp) imp.addEventListener("change", importBackup);
    var timerDisplay = document.getElementById("ac-timer-display");
    if (timerDisplay) initTimer();
    document.querySelectorAll("[data-open-note]").forEach(function (b) {
      b.addEventListener("click", function () { openNoteEditor(b.getAttribute("data-open-note")); });
    });
  }
  document.addEventListener("change", function (e) {
    var task = e.target.closest && e.target.closest("[data-task-done]");
    if (task) {
      var id = task.getAttribute("data-task-done");
      var item = state.tasks.find(function (t) { return t.id === id; });
      if (item) { item.done = task.checked; markStudyDay(); persist(); renderDashboard(); }
    }
  });
  document.addEventListener("click", function (e) {
    var remove = e.target.closest && e.target.closest("[data-task-remove]");
    if (remove) {
      state.tasks = state.tasks.filter(function (t) { return t.id !== remove.getAttribute("data-task-remove"); });
      persist(); renderDashboard();
    }
    var jump = e.target.closest && e.target.closest('[data-action="jump-notes"]');
    if (jump) { e.preventDefault(); document.getElementById("cuaderno")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" }); }
  });

  /* Temporizador Pomodoro con control claro y sin notificaciones intrusivas. */
  var timerInterval = null, timerRemaining = 25 * 60, timerMode = "25";
  function paintTimer() {
    var display = document.getElementById("ac-timer-display");
    var label = document.getElementById("ac-timer-label");
    if (display) display.textContent = String(Math.floor(timerRemaining / 60)).padStart(2, "0") + ":" + String(timerRemaining % 60).padStart(2, "0");
    if (label) label.textContent = timerMode === "5" ? "Descanso corto" : "Bloque de estudio";
  }
  function initTimer() {
    paintTimer();
    var start = document.getElementById("ac-timer-start");
    var pause = document.getElementById("ac-timer-pause");
    var reset = document.getElementById("ac-timer-reset");
    if (start) start.addEventListener("click", function () {
      if (timerInterval) return;
      start.disabled = true; pause.disabled = false;
      timerInterval = window.setInterval(function () {
        timerRemaining--;
        paintTimer();
        if (timerRemaining <= 0) {
          window.clearInterval(timerInterval); timerInterval = null;
          start.disabled = false; pause.disabled = true;
          if (timerMode !== "5") { state.pomodoroCompleted = (Number(state.pomodoroCompleted) || 0) + 1; markStudyDay(); persist(); }
          showToast(timerMode === "5" ? "Descanso terminado. ¡Listo para volver!" : "¡Bloque terminado! Toma un descanso.");
        }
      }, 1000);
    });
    if (pause) pause.addEventListener("click", function () { window.clearInterval(timerInterval); timerInterval = null; start.disabled = false; pause.disabled = true; });
    if (reset) reset.addEventListener("click", function () { window.clearInterval(timerInterval); timerInterval = null; timerRemaining = Number(timerMode) * 60; start.disabled = false; pause.disabled = true; paintTimer(); });
    document.querySelectorAll("[data-timer]").forEach(function (b) {
      b.addEventListener("click", function () {
        window.clearInterval(timerInterval); timerInterval = null;
        timerMode = b.getAttribute("data-timer");
        timerRemaining = Number(timerMode) * 60;
        document.querySelectorAll("[data-timer]").forEach(function (x) { x.classList.toggle("active", x === b); });
        start.disabled = false; pause.disabled = true; paintTimer();
      });
    });
  }

  function exportBackup() {
    var backup = {
      app: "Aula Conjunta",
      version: 1,
      exportedAt: new Date().toISOString(),
      profile: readJson("ac-usuario", null),
      progress: legacyProgress(),
      points: legacyPoints(),
      campus: state
    };
    var blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = "aula-conjunta-respaldo-" + localDay() + ".json";
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    showToast("Respaldo descargado.");
  }
  function importBackup(event) {
    var file = event.target.files && event.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        if (!data || data.app !== "Aula Conjunta" || data.version !== 1 || !data.campus) throw new Error("Formato no reconocido");
        if (!window.confirm("Se combinarán los datos del archivo con los datos actuales de este navegador. ¿Continuar?")) return;
        var backup = data.campus;
        state = Object.assign(cloneDefaults(), state, backup);
        if (data.profile) saveJson("ac-usuario", data.profile);
        if (data.progress) {
          var current = legacyProgress();
          Object.keys(data.progress).forEach(function (key) { if (data.progress[key]) current[key] = true; });
          saveJson(LEGACY_PROGRESS, current);
        }
        if (data.points) {
          var points = legacyPoints();
          Object.keys(data.points).forEach(function (key) { points[key] = Math.max(Number(points[key]) || 0, Number(data.points[key]) || 0); });
          saveJson(LEGACY_POINTS, points);
        }
        persist(); showToast("Respaldo importado. Actualizando panel…"); window.location.reload();
      } catch (error) { showToast("No se pudo importar: " + error.message); }
      finally { event.target.value = ""; }
    };
    reader.readAsText(file);
  }

  /* Métricas y lista ampliada en Mi progreso. */
  function enhanceProgressPage() {
    var root = document.getElementById("pagina-progreso");
    if (!root || root.querySelector(".ac-progress-extra")) return;
    var overall = allProgress();
    var stats = document.createElement("div");
    stats.className = "ac-progress-extra ac-stats";
    stats.innerHTML = '<article><strong>' + overall.percent + '%</strong><small>Avance total</small></article><article><strong>' + formatMinutes(weeklySeconds()) + '</strong><small>Estudio en 7 días</small></article><article><strong>' + getStreak() + '</strong><small>Días consecutivos</small></article><article><strong>' + totalPoints() + '</strong><small>Puntos acumulados</small></article>';
    root.insertBefore(stats, root.firstChild);
    var link = document.createElement("p");
    link.innerHTML = '<a class="ac-btn-primary" href="estudio">Abrir mi espacio de estudio</a>';
    root.appendChild(link);
  }

  /* Comentarios y contador de visitas en cada ficha de curso. */
  if (currentCourse && !document.querySelector('script[data-ac-course-community]')) {
    var courseCommunityScript = document.createElement("script");
    courseCommunityScript.src = "/course-community.js?v=20261206-1";
    courseCommunityScript.defer = true;
    courseCommunityScript.setAttribute("data-ac-course-community", "true");
    document.body.appendChild(courseCommunityScript);
  }

  /* Estado de conexión y soporte PWA/offline. */
  function injectStatus() {
    if (!document.getElementById("ac-offline-status")) {
      var status = document.createElement("div");
      status.id = "ac-offline-status";
      status.className = "ac-offline-status";
      status.textContent = navigator.onLine ? "En línea" : "Sin conexión · Algunas imágenes y videos requieren internet";
      document.body.appendChild(status);
      window.addEventListener("online", function () { status.textContent = "En línea"; status.classList.remove("offline"); });
      window.addEventListener("offline", function () { status.textContent = "Sin conexión · Las páginas guardadas siguen disponibles"; status.classList.add("offline"); });
      status.classList.toggle("offline", !navigator.onLine);
    }
    /* Sin service worker (7 dic 2026): el SW se elimino por completo porque el
       viejo trababa las rutas de curso. Si queda un registro viejo, se quita
       aqui; el sw.js kill-switch borra ademas todas las caches. */
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistration().then(function (reg) {
        if (reg) reg.unregister().catch(function () {});
      }).catch(function () {});
    }
  }
  injectStatus();

  /* Oculta el header al bajar y lo recupera al subir. */
  var appHeader = document.querySelector(".app-topbar");
  if (appHeader) {
    var headerScrollY = window.scrollY || 0;
    var headerTicking = false;
    window.addEventListener("scroll", function () {
      if (headerTicking) return;
      headerTicking = true;
      window.requestAnimationFrame(function () {
        var currentY = window.scrollY || 0;
        var delta = currentY - headerScrollY;
        if (currentY < 72 || delta < -5) appHeader.classList.remove("ac-header-hidden");
        else if (delta > 7 && currentY > 110 && !appHeader.contains(document.activeElement)) appHeader.classList.add("ac-header-hidden");
        headerScrollY = currentY;
        headerTicking = false;
      });
    }, { passive: true });
  }

  /* El catálogo lleva a la experiencia de campus antes que a una ficha aislada. */
  if (document.getElementById("campus-dashboard")) renderDashboard();
  enhanceProgressPage();
  if (document.getElementById("catalogo")) {
    var homeHero = document.querySelector("main .hero");
    var homeIntro = homeHero && homeHero.querySelector("p:not(.ac-eyebrow)");
    if (homeIntro) homeIntro.textContent = "Aprende a tu ritmo, retoma cada curso donde lo dejaste y conserva tu avance asociado a tu correo Routicket.";
    if (homeHero && !document.getElementById("ac-capacity-banner")) {
      var capacity = document.createElement("aside");
      capacity.id = "ac-capacity-banner";
      capacity.className = "ac-capacity-banner";
      capacity.innerHTML = '<span class="ac-capacity-icon"><i class="fa-solid fa-users"></i></span><span><strong id="ac-capacity-text">Cupo limitado a 200 alumnos</strong><small>Aula Conjunta Premium · $250 MXN al mes</small></span><a href="#catalogo" aria-label="Explorar cursos" title="Explorar cursos"><i class="fa-solid fa-arrow-right"></i></a>';
      homeHero.appendChild(capacity);
      fetch("/api/aula-conjunta?action=capacity", { cache: "no-store" }).then(function (response) { return response.ok ? response.json() : null; }).then(function (data) {
        var text = document.getElementById("ac-capacity-text");
        if (text && data && data.ok) text.textContent = data.available > 0 ? "Quedan " + data.available + " lugares de 200" : "Cupo completo · lista de espera próximamente";
      }).catch(function () {});
    }
    var summary = document.createElement("div");
    summary.className = "ac-home-summary card";
    var progress = allProgress();
    var last = state.lastCourse ? getCourse(state.lastCourse.slug) : null;
    summary.innerHTML = '<div><p class="ac-eyebrow">TU ESPACIO DE ESTUDIO</p><h2>Aprende a tu ritmo, un paso a la vez.</h2><p>' + progress.done + ' de ' + progress.total + ' pasos completados · ' + progress.percent + '% de avance global</p><div class="ac-meter"><span style="width:' + progress.percent + '%"></span></div></div><div><a class="ac-btn-primary" href="estudio">Abrir Mi estudio</a>' + (last ? '<a class="ac-btn-secondary" href="' + escapeHtml(last.slug) + '">Retomar ' + escapeHtml(last.titulo) + '</a>' : "") + '</div>';
    var catalog = document.getElementById("catalogo");
    catalog.parentNode.insertBefore(summary, catalog);
  }

  /* Mejoras semánticas de la interfaz existente. */
  var localLoginForm = document.querySelector("#form-usuario");
  if (localLoginForm) localLoginForm.hidden = true;
  var routicketNavLink = Array.from(document.querySelectorAll(".sidebar nav a")).find(function (link) {
    return link.getAttribute("href") === "https://routicket.com";
  });
  if (routicketNavLink) routicketNavLink.remove();
  var footer = document.querySelector("footer");
  if (footer) footer.innerHTML = "Aula Conjunta · Routicket — El avance de esta versión se guarda en este navegador. Exporta un respaldo para cambiar de dispositivo. · <a href=\"/panel.html\">Panel</a>";
  /* Instalación PWA: botón persistente en escritorio + acceso flotante al ocultarse el header. */
  (function setupAppInstall() {
    var installed = false;
    var deferredPrompt = null;
    var installStyle = document.createElement("style");
    installStyle.id = "ac-install-styles";
    installStyle.textContent =
      ".ac-install-button,.ac-install-float{display:inline-flex;align-items:center;justify-content:center;gap:9px;background:#97CA3F!important;color:#121F3D!important;border:1px solid #83b52f!important;border-radius:12px;padding:11px 16px;min-height:44px;font:700 14px Roboto,Arial,sans-serif;cursor:pointer;box-shadow:0 5px 16px rgba(18,31,61,.18);transition:transform .18s,box-shadow .18s,opacity .18s;}" +
      ".ac-install-button{width:40px;height:40px;min-height:40px;flex:0 0 40px;padding:0;font-size:0;border-radius:11px;}" +
      ".ac-install-button i{font-size:16px;}" +
      ".ac-install-menu-button{display:flex;align-items:center;justify-content:flex-start;gap:10px;width:calc(100% - 20px);min-height:44px;margin:12px 10px;padding:11px 13px;border:1px solid #83b52f;border-radius:12px;background:#97CA3F;color:#121F3D;font:700 13px Roboto,Arial,sans-serif;cursor:pointer;box-shadow:0 5px 16px rgba(18,31,61,.12);}" +
      ".ac-install-menu-button i{font-size:16px;}" +
      ".ac-install-menu-button[hidden]{display:none!important;}" +
      ".ac-install-menu-button:hover{transform:translateY(-1px);}" +
      ".ac-install-button span,.ac-campus-top-link span{display:none;}" +
      ".ac-campus-top-link{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;min-height:40px;padding:0;border:1px solid rgba(255,255,255,.2);border-radius:11px;background:rgba(255,255,255,.09);color:#fff;text-decoration:none;font-size:0;}" +
      ".ac-campus-top-link i{font-size:16px;}" +
      ".ac-install-button:hover,.ac-install-float:hover{transform:translateY(-2px);box-shadow:0 9px 22px rgba(18,31,61,.22);}" +
      ".ac-install-button[hidden],.ac-install-float[hidden]{display:none!important;}" +
      ".ac-install-float{position:fixed;right:16px;bottom:16px;z-index:1000;width:44px;height:44px;min-height:44px;padding:0;border-radius:50%;font-size:0;}" +
      ".ac-install-float span{display:none;}" +
      ".ac-install-float i{font-size:18px;}" +
      ".ac-install-help{position:fixed;right:16px;bottom:72px;z-index:1001;width:min(330px,calc(100vw - 32px));padding:16px 18px;background:#fff;color:#121F3D;border:1px solid #dfe6d5;border-radius:16px;box-shadow:0 12px 36px rgba(18,31,61,.2);font:14px/1.5 Roboto,Arial,sans-serif;}" +
      ".ac-install-help strong{display:block;margin-bottom:6px;font-size:15px;}" +
      ".ac-install-help button{float:right;border:0;background:transparent;color:#526078;font-size:18px;cursor:pointer;}" +
      "@media(max-width:767px){.ac-install-float{right:14px;bottom:78px;}}";
    if (!document.getElementById("ac-install-styles")) document.head.appendChild(installStyle);

    function isInstalled() {
      return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
        window.matchMedia && window.matchMedia("(display-mode: fullscreen)").matches ||
        window.navigator.standalone === true;
    }
    function createButton(className, parent) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = className;
      button.innerHTML = '<i class="fa-solid fa-download" aria-hidden="true"></i><span>Instalar Aula Conjunta</span>';
      button.setAttribute("aria-label", "Instalar Aula Conjunta en esta computadora");
      button.title = "Instalar Aula Conjunta";
      parent.appendChild(button);
      return button;
    }
    var installParent = document.querySelector(".sidebar nav") || document.querySelector(".sidebar");
    var installButton = installParent ? createButton("ac-install-menu-button", installParent) : null;
    var help = null;

    function hideHelp() {
      if (help) { help.remove(); help = null; }
    }
    function showHelp() {
      hideHelp();
      help = document.createElement("div");
      help.className = "ac-install-help";
      help.setAttribute("role", "dialog");
      help.setAttribute("aria-label", "Cómo instalar Aula Conjunta");
      var browser = /Edg\//.test(navigator.userAgent) ? "Microsoft Edge" :
        /Chrome\//.test(navigator.userAgent) ? "Google Chrome" :
        /Firefox\//.test(navigator.userAgent) ? "Firefox" :
        /Safari\//.test(navigator.userAgent) ? "Safari" : "tu navegador";
      help.innerHTML = '<button type="button" aria-label="Cerrar">×</button><strong>Instala Aula Conjunta</strong><span>En ' + browser + ', abre el menú del navegador y busca “Instalar Aula Conjunta”, “Instalar página como aplicación” o “Añadir al Dock”. Después podrás abrir la escuela desde tu computadora como una app independiente.</span>';
      document.body.appendChild(help);
      help.querySelector("button").addEventListener("click", hideHelp);
    }
    function syncInstallUI() {
      installed = isInstalled();
      if (installButton) installButton.hidden = installed;
      if (installed) hideHelp();
    }
    async function install() {
      if (installed || isInstalled()) { syncInstallUI(); return; }
      if (!deferredPrompt) { showHelp(); return; }
      var promptEvent = deferredPrompt;
      deferredPrompt = null;
      try {
        await promptEvent.prompt();
        var choice = await promptEvent.userChoice;
        if (choice && choice.outcome === "accepted") hideHelp();
      } catch (error) {
        showHelp();
      }
      syncInstallUI();
    }
    if (installButton) installButton.addEventListener("click", install);
    window.addEventListener("beforeinstallprompt", function (event) {
      event.preventDefault();
      deferredPrompt = event;
      syncInstallUI();
    });
    window.addEventListener("appinstalled", function () {
      installed = true;
      deferredPrompt = null;
      syncInstallUI();
    });
    if (window.matchMedia) {
      var standaloneQuery = window.matchMedia("(display-mode: standalone)");
      if (standaloneQuery.addEventListener) standaloneQuery.addEventListener("change", syncInstallUI);
      else if (standaloneQuery.addListener) standaloneQuery.addListener(syncInstallUI);
    }
    syncInstallUI();
  })();

  } catch (error) {
    console.error("[Aula Conjunta] No se pudo iniciar el espacio de estudio:", error);
    var dashboard = document.getElementById("campus-dashboard");
    if (dashboard) {
      dashboard.innerHTML = '<section class="ac-panel ac-campus-error" role="alert"><h2>No pudimos cargar tu espacio de estudio</h2><p>Tus avances guardados no se han eliminado. Intenta volver a cargar el panel.</p><button type="button" class="ac-btn-primary" id="ac-campus-retry">Reintentar</button></section>';
      var retry = document.getElementById("ac-campus-retry");
      if (retry) retry.addEventListener("click", function () { window.location.reload(); });
    }
    window.__AC_CAMPUS_LOADED__ = false;
  }
})();
