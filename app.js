
"use strict";
/* Funciones puras: se pueden probar en Node (module.exports al final). */
function mezclar(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
/* Mezcla las opciones de una actividad y marca cuál es la correcta.
   La correcta cambia de posición en cada carga: no hay patrón fijo
   (antes casi siempre caía en la primera opción). No modifica el
   arreglo original. Devuelve [{texto, correcta}]. */
function ordenOpciones(opciones, correcta) {
  var idx = mezclar(opciones.map(function (_, i) { return i; }));
  return idx.map(function (i) {
    return { texto: opciones[i], correcta: i === correcta };
  });
}
function verificarOrden(sel, correcta) {
  if (!sel || sel.length !== correcta.length) return false;
  for (var i = 0; i < sel.length; i++) { if (sel[i] !== correcta[i]) return false; }
  return true;
}
function calcularPorcentaje(hechas, total) {
  return total > 0 ? Math.round((hechas / total) * 100) : 0;
}
var PUNTOS_POR_ACTIVIDAD = 10;
var PUNTOS_POR_LECCION = 5;

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    mezclar: mezclar,
    ordenOpciones: ordenOpciones,
    verificarOrden: verificarOrden,
    calcularPorcentaje: calcularPorcentaje,
    PUNTOS_POR_ACTIVIDAD: PUNTOS_POR_ACTIVIDAD,
    PUNTOS_POR_LECCION: PUNTOS_POR_LECCION
  };
}

if (typeof document !== "undefined") {
(function () {
  var LS_USUARIO = "ac-usuario";
  var LS_PROGRESO = "ac-progreso";
  var LS_PUNTOS = "ac-puntos";
  var LS_EXAMS = "ac-exams";
  var LS_LAST_STEP = "ac-last-step";
  var LS_PROGRESS_EVENTS = "ac-progreso-eventos";
  var LS_LECCION_RECOMPENSAS = "ac-recompensas-lecciones";
  /* C4 (anti-parpadeo): último estado conocido de Wallet y Pro, guardado en
     localStorage para pintar desde el inicio un texto final estable en vez de
     "consultando"/"verificando". Solo se repinta si el texto realmente cambió. */
  var LS_WALLET_CACHE = "ac-wallet-cache";
  var LS_PRO_CACHE = "ac-pro-cache";
  function leerCacheJSON(clave) {
    try { var v = window.localStorage.getItem(clave); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
  function guardarCacheJSONSiCambia(clave, valor) {
    try {
      var nuevo = JSON.stringify(valor);
      if (window.localStorage.getItem(clave) !== nuevo) window.localStorage.setItem(clave, nuevo);
    } catch (e) {}
  }
  function escribirLocalSiCambia(clave, valorJson) {
    try { if (window.localStorage.getItem(clave) !== valorJson) window.localStorage.setItem(clave, valorJson); } catch (e) {}
  }
  function pintarNodoSiCambia(node, html, ariaLabel, title) {
    if (!node) return;
    if (node._acUltimoHtml !== html) { node.innerHTML = html; node._acUltimoHtml = html; }
    if (ariaLabel !== undefined && node.getAttribute("aria-label") !== ariaLabel) node.setAttribute("aria-label", ariaLabel);
    if (title !== undefined && node.title !== title) node.title = title;
  }
  /* Estilos de los controles de progreso: aviso de bloqueo y desmarcar. */
  if (!document.getElementById("ac-progreso-estilos")) {
    var progresoStyle = document.createElement("style");
    progresoStyle.id = "ac-progreso-estilos";
    progresoStyle.textContent =
      ".ac-aviso-bloqueo{margin:10px 0;padding:10px 12px;background:#fff8e1;border:1px solid #f0d48a;border-radius:10px;color:#7a5b00;font-size:14px;}" +
      ".btn-desmarcar{margin:12px 0 0 8px;background:transparent;border:0;color:#526078;font-size:13px;text-decoration:underline;cursor:pointer;padding:6px 4px;}" +
      ".btn-leccion.hecha{cursor:default;}" +
      ".camino details.bloqueada summary{cursor:not-allowed;}" +
      ".ac-points-earned{position:fixed;z-index:1400;left:50%;bottom:calc(116px + env(safe-area-inset-bottom,0px));transform:translate(-50%,14px) scale(.96);opacity:0;pointer-events:none;padding:11px 16px;border:1px solid rgba(255,255,255,.18);border-radius:999px;background:#14233f;color:#fff;font:700 13px/1.2 Roboto,Arial,sans-serif;box-shadow:0 12px 30px rgba(12,24,44,.22);transition:opacity .2s,transform .2s;white-space:nowrap;}" +
      ".ac-points-earned.visible{opacity:1;transform:translate(-50%,0) scale(1);}" +
      "@media(prefers-reduced-motion:reduce){.ac-points-earned{transition:none;}}"
    document.head.appendChild(progresoStyle);
  }

  /* Cabecera compacta: controles por icono, conservando accesibilidad. */
  if (!document.getElementById("ac-header-compact-style")) {
    var headerStyle = document.createElement("style");
    headerStyle.id = "ac-header-compact-style";
    headerStyle.textContent = ".app-topbar{gap:8px;min-height:58px}.app-topbar .area-usuario{gap:6px;flex-wrap:nowrap;min-width:0}.app-topbar #saludo-usuario{display:inline-flex;align-items:center;gap:7px;max-width:min(34vw,220px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:700;color:#fff}.app-topbar #saludo-usuario[hidden]{display:none!important}.app-topbar #saludo-usuario i{color:#97CA3F}.app-topbar #boton-salir,.app-topbar #ac-wallet-chip,.app-topbar #ac-pro-chip,.app-topbar .link-routicket,.app-topbar .ac-header-study-link{display:inline-flex;align-items:center;justify-content:center;flex:0 0 40px;width:40px;height:40px;min-height:40px;padding:0;border:1px solid rgba(255,255,255,.18);border-radius:11px;background:rgba(255,255,255,.09);color:#fff;text-decoration:none;font-size:0;cursor:pointer;box-shadow:none}.app-topbar #boton-salir i,.app-topbar #ac-wallet-chip i,.app-topbar #ac-pro-chip i,.app-topbar .link-routicket i,.app-topbar .ac-header-study-link i{font-size:16px}.app-topbar #ac-wallet-chip span,.app-topbar #ac-pro-chip span,.app-topbar .link-routicket span,.app-topbar .ac-header-study-link span{display:none}.app-topbar #boton-salir:hover,.app-topbar #ac-wallet-chip:hover,.app-topbar #ac-pro-chip:hover,.app-topbar .link-routicket:hover,.app-topbar .ac-header-study-link:hover{background:rgba(151,202,63,.2);border-color:#97CA3F}.app-topbar .link-routicket{color:#fff}.app-topbar .link-routicket[hidden]{display:none!important}.app-topbar .brand{flex:0 0 auto}.app-topbar #ac-cloud-status{max-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px}@media(max-width:560px){.app-topbar{padding:8px 10px;gap:6px}.app-topbar .brand{font-size:16px;gap:5px}.app-topbar .brand small{display:none}.app-topbar .area-usuario{gap:5px}.app-topbar #saludo-usuario{max-width:110px;font-size:12px}.app-topbar #boton-salir,.app-topbar #ac-wallet-chip,.app-topbar #ac-pro-chip,.app-topbar .link-routicket,.app-topbar .ac-header-study-link{width:36px;height:36px;flex-basis:36px;min-height:36px}}";
    document.head.appendChild(headerStyle);
  }


  function leer(clave) {
    try {
      var v = window.localStorage.getItem(clave);
      return v ? JSON.parse(v) : null;
    } catch (e) { return null; }
  }
  function guardar(clave, valor) {
    if (clave === LS_PROGRESO) {
      var before = leer(LS_PROGRESO) || {};
      var events = leer(LS_PROGRESS_EVENTS) || {};
      var ids = Object.create(null);
      Object.keys(before).forEach(function (id) { ids[id] = true; });
      Object.keys(valor || {}).forEach(function (id) { ids[id] = true; });
      Object.keys(ids).forEach(function (id) {
        var wasDone = before[id] === true;
        var isDone = valor && valor[id] === true;
        if (wasDone !== isDone) {
          var previousAt = Number(events[id] && events[id].updatedAt) || 0;
          events[id] = { done: isDone, updatedAt: Math.max(Date.now(), previousAt + 1) };
        }
      });
      try { window.localStorage.setItem(LS_PROGRESS_EVENTS, JSON.stringify(events)); } catch (e) {}
    }
    try { window.localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) {}
    if ([LS_PROGRESO, LS_PUNTOS, LS_EXAMS, LS_LAST_STEP, LS_LECCION_RECOMPENSAS, "ac-reminders-enabled"].indexOf(clave) !== -1) queueCloudSync(false);
  }
  function borrar(clave) {
    try { window.localStorage.removeItem(clave); } catch (e) {}
  }
  function goToSavedReturnPath() {
    var returnPath = sessionStorage.getItem("ac-oauth-return-path") || "";
    sessionStorage.removeItem("ac-oauth-return-path");
    if (!returnPath) return false;
    try {
      var target = new URL(returnPath, window.location.origin);
      if (target.origin !== window.location.origin) return false;
      window.location.replace(target.pathname + target.search + target.hash);
      return true;
    } catch (_) { return false; }
  }

  /* OAuth PKCE: la sesión del proveedor vive solo en la pestaña actual. */
  var form = document.getElementById("form-usuario");
  var saludo = document.getElementById("saludo-usuario");
  var salir = document.getElementById("boton-salir");
  var ACCOUNT_KEYS = [LS_PROGRESO, LS_PROGRESS_EVENTS, LS_PUNTOS, LS_EXAMS, LS_LAST_STEP, LS_LECCION_RECOMPENSAS, "ac-reminders-enabled"];
  function activarCuentaPorCorreo(email) {
    email = String(email || "").trim().toLowerCase();
    if (!email) return false;
    var current = localStorage.getItem("ac-active-email") || "";
    if (current === email) return false;
    sessionStorage.removeItem("ac-cloud-refresh");
    if (current) ACCOUNT_KEYS.forEach(function (key) {
      var value = localStorage.getItem(key);
      if (value !== null) localStorage.setItem("ac-user:" + current + ":" + key, value);
    });
    if (current) ACCOUNT_KEYS.forEach(function (key) {
      var saved = localStorage.getItem("ac-user:" + email + ":" + key);
      if (saved === null) localStorage.removeItem(key); else localStorage.setItem(key, saved);
    });
    /* El primer correo inicia la vinculación de los datos legados de este navegador. */
    localStorage.setItem("ac-active-email", email);
    return Boolean(current);
  }
  function pintarUsuario() {
    var u = leer(LS_USUARIO);
    var tokens = null;
    try { tokens = JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) {}
    var autenticado = Boolean(tokens && tokens.access_token && u && u.nombre && u.proveedor === "routicket");
    var link = document.querySelector(".link-routicket");
    if (link) {
      link.hidden = autenticado;
      link.removeAttribute("aria-busy");
    }
    if (form) form.hidden = true;
    if (saludo) {
      saludo.hidden = !autenticado;
      if (autenticado) {
        saludo.replaceChildren();
        var greetingPhoto = String(u.foto || u.photo || "");
        if (/^https:\/\//i.test(greetingPhoto)) {
          var greetingImage = document.createElement("img");
          greetingImage.src = greetingPhoto;
          greetingImage.alt = "";
          greetingImage.referrerPolicy = "no-referrer";
          greetingImage.className = "ac-sidebar-user-photo";
          saludo.appendChild(greetingImage);
        } else {
          var greetingIcon = document.createElement("i");
          greetingIcon.className = "fa-solid fa-circle-user";
          greetingIcon.setAttribute("aria-hidden", "true");
          saludo.appendChild(greetingIcon);
        }
        var greetingText = document.createElement("span");
        greetingText.textContent = "Hola, " + u.nombre;
        saludo.appendChild(greetingText);
        saludo.setAttribute("title", "Sesión iniciada: " + u.nombre);
      }
    }
    if (salir) { salir.hidden = !autenticado; salir.innerHTML = '<i class="fa-solid fa-arrow-right-from-bracket" aria-hidden="true"></i>'; salir.setAttribute("aria-label", "Cerrar sesión"); salir.title = "Cerrar sesión"; }
    if (typeof renderFloatingActions === "function") renderFloatingActions();
  }
  if (salir) {
    salir.addEventListener("click", function () {
      fetch("/api/aula-conjunta?action=premium-logout", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: "{}", keepalive: true }).catch(function () {});
      sessionStorage.removeItem("ac-oauth-tokens");
      sessionStorage.removeItem("ac-cloud-refresh");
      var walletChip = document.getElementById("ac-wallet-chip");
      var proChip = document.getElementById("ac-pro-chip");
      if (walletChip) walletChip.remove();
      if (proChip) proChip.remove();
      borrar(LS_USUARIO);
      pintarUsuario();
      var link = document.querySelector(".link-routicket");
      if (link) link.hidden = false;
    });
  }
  pintarUsuario();
  document.querySelectorAll(".brand").forEach(function (brand) {
    if (brand.querySelector(".brand-logo")) return;
    var logo = document.createElement("img");
    logo.className = "brand-logo";
    logo.src = "/img/aula-conjunta-brand-mark.png";
    logo.alt = "";
    logo.width = 34;
    logo.height = 34;
    var oldIcon = brand.querySelector("i");
    if (oldIcon) oldIcon.replaceWith(logo); else brand.prepend(logo);
  });
  var loginLink = document.querySelector(".link-routicket");
  if (loginLink) {
    loginLink.innerHTML = '<i class="fa-solid fa-right-to-bracket" aria-hidden="true"></i><span>Entrar con Routicket</span>';
    loginLink.setAttribute("aria-label", "Iniciar sesión con Routicket");
    loginLink.title = "Iniciar sesión con Routicket";
    loginLink.addEventListener("click", function () {
      sessionStorage.setItem("ac-oauth-return-path", window.location.pathname + window.location.search + window.location.hash);
      loginLink.setAttribute("aria-busy", "true");
      loginLink.innerHTML = '<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i><span>Conectando con Routicket…</span>';
    });
  }
  var headerArea = document.getElementById("area-usuario");
  if (headerArea && !document.querySelector(".ac-header-study-link")) {
    var studyHeaderLink = document.createElement("a");
    studyHeaderLink.className = "ac-header-study-link";
    studyHeaderLink.href = "/estudio";
    studyHeaderLink.innerHTML = '<i class="fa-solid fa-graduation-cap" aria-hidden="true"></i><span>Mi estudio</span>';
    studyHeaderLink.setAttribute("aria-label", "Abrir Mi estudio");
    studyHeaderLink.title = "Mi estudio";
    headerArea.parentNode.insertBefore(studyHeaderLink, headerArea);
  }
  window.startRouticketLogin = async function () {
    var bytes = new Uint8Array(64);
    crypto.getRandomValues(bytes);
    var verifier = Array.from(bytes, function (value) { return value.toString(16).padStart(2, "0"); }).join("");
    var stateBytes = new Uint8Array(32);
    crypto.getRandomValues(stateBytes);
    var stateValue = Array.from(stateBytes, function (value) { return value.toString(16).padStart(2, "0"); }).join("");
    var digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    var challenge = btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(digest))))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    sessionStorage.setItem("ac-oauth-verifier", verifier);
    sessionStorage.setItem("ac-oauth-state", stateValue);
    sessionStorage.setItem("ac-oauth-created", String(Date.now()));
    sessionStorage.setItem("ac-oauth-return-path", window.location.pathname + window.location.search + window.location.hash);
    var params = new URLSearchParams({
      client_id: "rtk_60a42bedb5fd0081c46bdafb8cbd6bdf",
      redirect_uri: "https://aulaconjunta.vercel.app/",
      response_type: "code", scope: "profile email wallet",
      code_challenge: challenge, code_challenge_method: "S256", state: stateValue
    });
    window.location.assign("https://routicket.com/oauth/authorize.php?" + params.toString());
  };
  function renderFloatingActions() {
    var u = leer(LS_USUARIO) || {};
    var tokens = null;
    try { tokens = JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) {}
    var authenticated = Boolean(tokens && tokens.access_token && u && u.nombre && u.proveedor === "routicket");
    var dock = document.getElementById("ac-native-actions");
    if (!dock) {
      dock = document.createElement("div");
      dock.id = "ac-native-actions";
      dock.className = "ac-native-actions";
      dock.innerHTML = '<button class="ac-native-profile" id="ac-native-profile" type="button" aria-label="Iniciar sesión con Routicket mediante Facebook" title="Entrar con Facebook"><i class="fa-brands fa-facebook-f" aria-hidden="true"></i><span class="ac-native-action-label">Entrar</span></button><a class="ac-native-chat" id="ac-native-chat" href="/comunidad" aria-label="Abrir chat de Aula Conjunta" title="Abrir chat"><i class="fa-solid fa-comments" aria-hidden="true"></i></a>';
      document.body.appendChild(dock);
      dock.querySelector("#ac-native-profile").addEventListener("click", function () {
        if (this.dataset.authenticated === "true") openStudentProfile();
        else if (window.startRouticketLogin) window.startRouticketLogin().catch(function () { window.alert("No se pudo iniciar sesión con Routicket."); });
      });
    }
    var profileButton = dock.querySelector("#ac-native-profile");
    profileButton.dataset.authenticated = authenticated ? "true" : "false";
    profileButton.setAttribute("aria-label", authenticated ? "Ver mi perfil de Aula Conjunta" : "Iniciar sesión con Routicket mediante Facebook");
    profileButton.title = authenticated ? "Mi perfil" : "Entrar con Facebook · Routicket";
    profileButton.replaceChildren();
    var photo = String(u.foto || u.photo || "");
    if (authenticated && /^https:\/\//i.test(photo)) {
      var img = document.createElement("img");
      img.src = photo;
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      profileButton.appendChild(img);
    } else {
      var icon = document.createElement("i");
      icon.className = authenticated ? "fa-solid fa-user" : "fa-brands fa-facebook-f";
      icon.setAttribute("aria-hidden", "true");
      profileButton.appendChild(icon);
    }
    if (!authenticated) {
      var label = document.createElement("span");
      label.className = "ac-native-action-label";
      label.textContent = "Entrar";
      profileButton.appendChild(label);
    }
    var chatButton = dock.querySelector("#ac-native-chat");
    chatButton.hidden = /^\/comunidad(?:\.html)?\/?$/i.test(window.location.pathname);
    if (!document.getElementById("ac-native-actions-style")) {
      var style = document.createElement("style");
      style.id = "ac-native-actions-style";
      style.textContent =
        ".ac-native-actions{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:1200;display:flex;flex-direction:column;align-items:center;gap:10px;pointer-events:none}.ac-native-actions button,.ac-native-actions a{pointer-events:auto;width:54px;height:54px;border:1px solid rgba(255,255,255,.72);border-radius:18px;display:grid;place-items:center;text-decoration:none;box-shadow:0 10px 28px rgba(15,31,58,.22);transition:transform .22s cubic-bezier(.2,.8,.2,1),box-shadow .22s,opacity .22s;cursor:pointer}.ac-native-actions button:hover,.ac-native-actions a:hover{transform:translateY(-3px) scale(1.035);box-shadow:0 14px 32px rgba(15,31,58,.28)}.ac-native-profile{position:relative;background:#1877f2;color:#fff;font-size:22px;padding:0;overflow:hidden}.ac-native-chat{background:#97ca3f;color:#12203c;font-size:20px}.ac-native-actions img{display:block;width:100%;height:100%;object-fit:cover}.ac-native-action-label{position:absolute;right:62px;top:50%;transform:translateY(-50%);border-radius:9px;padding:5px 8px;background:#12203c;color:#fff;font:700 11px/1.2 system-ui,sans-serif;white-space:nowrap;box-shadow:0 5px 14px rgba(0,0,0,.14)}.ac-native-actions button[hidden],.ac-native-actions a[hidden]{display:none!important}.ac-sidebar-user-photo{width:26px;height:26px;border-radius:50%;object-fit:cover;flex:0 0 26px}@media(max-width:700px){.ac-native-actions{right:13px;bottom:calc(18px + env(safe-area-inset-bottom,0px));gap:9px}.ac-native-actions button,.ac-native-actions a{width:50px;height:50px;border-radius:17px}}@media(prefers-reduced-motion:reduce){.ac-native-actions button,.ac-native-actions a{transition:none}}";
      document.head.appendChild(style);
    }
    addLearningRewardsBanner();
  }

  function safePhotoUrl(value) {
    try { var parsed = new URL(String(value || ""), window.location.href); return parsed.protocol === "https:" ? parsed.href : ""; }
    catch (_) { return ""; }
  }

  function studentStudyStats() {
    var courses = [];
    var catalog = document.getElementById("datos-cursos");
    try { courses = catalog ? JSON.parse(catalog.textContent || "[]") : []; } catch (_) { courses = []; }
    if (Array.isArray(courses) && courses.length) {
      var totals = {};
      courses.forEach(function (course) { if (course && course.slug) totals[course.slug] = Number(course.total) || 0; });
      try { localStorage.setItem("ac-course-totals", JSON.stringify(totals)); } catch (_) {}
    } else {
      var savedTotals = leer("ac-course-totals") || {};
      courses = Object.keys(savedTotals).map(function (slug) { return { slug: slug, total: Number(savedTotals[slug]) || 0 }; });
    }
    var progress = leer(LS_PROGRESO) || {};
    var total = courses.reduce(function (sum, course) { return sum + (Number(course.total) || 0); }, 0);
    var done = 0;
    Object.keys(progress).forEach(function (key) {
      if (progress[key] === true && courses.some(function (course) { return key.indexOf(course.slug + "-") === 0; })) done++;
    });
    var percent = total ? Math.min(100, Math.round(done / total * 100)) : 0;
    var pointsByCourse = leer(LS_PUNTOS) || {};
    var points = Object.keys(pointsByCourse).reduce(function (sum, slug) { return sum + Math.max(0, Number(pointsByCourse[slug]) || 0); }, 0);
    var promoCents = Number(localStorage.getItem("ac-promo-balance-cents"));
    if (!Number.isFinite(promoCents)) promoCents = 20000;
    var level = points >= 600 ? "Mentor" : points >= 300 ? "Avanzado" : points >= 150 ? "Constante" : points >= 50 ? "Explorador" : "Principiante";
    return { percent: percent, done: done, total: total, points: points, level: level, promoCents: Math.max(0, promoCents) };
  }

  function openStudentProfile() {
    var user = leer(LS_USUARIO) || {};
    if (user.proveedor !== "routicket") {
      if (window.startRouticketLogin) window.startRouticketLogin().catch(function () {});
      return;
    }
    var stats = studentStudyStats();
    var emailKey = String(user.correo || "").trim().toLowerCase();
    var onlineKey = "ac-chat-online:" + emailKey;
    var online = emailKey && localStorage.getItem(onlineKey) === "true";
    var photo = safePhotoUrl(user.foto || user.photo);
    var overlay = document.getElementById("ac-profile-sheet");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "ac-profile-sheet";
      overlay.className = "ac-native-overlay";
      document.body.appendChild(overlay);
    }
    overlay.innerHTML =
      '<section class="ac-native-sheet-card" role="dialog" aria-modal="true" aria-labelledby="ac-profile-title">' +
        '<button type="button" class="ac-sheet-close" data-sheet-close aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button>' +
        '<div class="ac-profile-heading">' + (photo ? '<img src="' + photo.replace(/&/g, "&amp;").replace(/"/g, "&quot;") + '" alt="">' : '<span class="ac-profile-placeholder"><i class="fa-solid fa-user"></i></span>') +
          '<div><p class="ac-sheet-eyebrow">AULA CONJUNTA · TU CUENTA</p><h2 id="ac-profile-title">' + escapeFloat(user.nombre) + '</h2><p>' + escapeFloat(user.correo) + '</p></div></div>' +
        '<div class="ac-profile-stats"><div><strong>' + stats.percent + '%</strong><span>Avance</span></div><div><strong>' + stats.points + '</strong><span>Puntos de estudio</span></div><div><strong>' + stats.level + '</strong><span>Nivel estimado</span></div><div><strong>
        '<label class="ac-presence-setting"><input id="ac-profile-online" type="checkbox" ' + (online ? "checked" : "") + '><span><strong>Aparecer en línea en el chat</strong><small>Desactivado por defecto. Puedes cambiarlo cuando quieras.</small></span></label>' +
        '<p class="ac-profile-points-note">Cada lección terminada suma 5 puntos y cada actividad 10. Son puntos educativos de Aula Conjunta; no son efectivo ni saldo retirable de Wallet.</p>' +
        '<div class="ac-sheet-actions"><a href="/estudio" class="ac-sheet-primary"><i class="fa-solid fa-graduation-cap"></i> Mi estudio</a><button type="button" class="ac-sheet-secondary" id="ac-profile-feedback"><i class="fa-regular fa-comment-dots"></i> Sugerencias o comentarios</button><button type="button" class="ac-sheet-logout" id="ac-profile-logout">Cerrar sesión</button></div>' +
      '</section>';
    overlay.classList.add("is-open");
    document.body.classList.add("ac-native-modal-open");
    overlay.querySelector("[data-sheet-close]").addEventListener("click", closeNativeSheet);
    overlay.addEventListener("click", function (event) { if (event.target === overlay) closeNativeSheet(); }, { once: true });
    overlay.querySelector("#ac-profile-online").addEventListener("change", function () {
      try { if (emailKey) localStorage.setItem(onlineKey, this.checked ? "true" : "false"); } catch (_) {}
      this.closest("label").classList.toggle("is-enabled", this.checked);
      window.dispatchEvent(new CustomEvent("ac-chat-presence-changed", { detail: { online: this.checked } }));
    });
    overlay.querySelector("#ac-profile-feedback").addEventListener("click", openFeedbackSheet);
    overlay.querySelector("#ac-profile-logout").addEventListener("click", function () { closeNativeSheet(); if (salir) salir.click(); });
  }

  function escapeFloat(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function closeNativeSheet() {
    var overlay = document.getElementById("ac-profile-sheet");
    if (overlay) overlay.classList.remove("is-open");
    var feedback = document.getElementById("ac-feedback-sheet");
    if (feedback) feedback.classList.remove("is-open");
    document.body.classList.remove("ac-native-modal-open");
  }

  function openFeedbackSheet() {
    closeNativeSheet();
    var user = leer(LS_USUARIO) || {};
    var overlay = document.getElementById("ac-feedback-sheet");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "ac-feedback-sheet";
      overlay.className = "ac-native-overlay";
      document.body.appendChild(overlay);
    }
    overlay.innerHTML =
      '<section class="ac-native-sheet-card ac-feedback-card" role="dialog" aria-modal="true" aria-labelledby="ac-feedback-title">' +
        '<button type="button" class="ac-sheet-close" data-feedback-close aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button>' +
        '<p class="ac-sheet-eyebrow">RTK HELP CENTER</p><h2 id="ac-feedback-title">Cuéntanos qué podemos mejorar</h2><p class="ac-feedback-lead">Tus sugerencias y comentarios llegan al equipo de soporte de Aula Conjunta.</p>' +
        '<form id="ac-feedback-form" class="ac-feedback-form">' +
          '<label>Nombre<input name="name" maxlength="100" required value="' + escapeFloat(user.nombre || "") + '"></label>' +
          '<label>Correo<input name="email" type="email" maxlength="180" required value="' + escapeFloat(user.correo || "") + '"></label>' +
          '<label>Tipo de comentario<select name="category"><option>Sugerencia</option><option>Problema o error</option><option>Contenido de un curso</option><option>Diseño y navegación</option><option>Otro comentario</option></select></label>' +
          '<label>Asunto<input name="subject" maxlength="160" required placeholder="¿Qué te gustaría compartir?"></label>' +
          '<label>Mensaje<textarea name="message" rows="5" minlength="15" maxlength="5000" required placeholder="Cuéntanos con detalle qué funciona o qué podemos mejorar…"></textarea></label>' +
          '<p class="ac-feedback-status" id="ac-feedback-status" role="status" aria-live="polite"></p>' +
          '<button class="ac-sheet-primary" type="submit"><i class="fa-regular fa-paper-plane"></i> Enviar al Help Center</button>' +
        '</form></section>';
    overlay.classList.add("is-open");
    document.body.classList.add("ac-native-modal-open");
    overlay.querySelector("[data-feedback-close]").addEventListener("click", closeNativeSheet);
    overlay.addEventListener("click", function (event) { if (event.target === overlay) closeNativeSheet(); }, { once: true });
    overlay.querySelector("#ac-feedback-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var feedbackForm = event.currentTarget;
      var formData = new FormData(feedbackForm);
      var status = overlay.querySelector("#ac-feedback-status");
      var submit = feedbackForm.querySelector('button[type="submit"]');
      submit.disabled = true;
      status.textContent = "Enviando tu comentario…";
      fetch("https://rtk-help-center.vercel.app/api/tickets", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          project_slug: "aulaconjunta", name: formData.get("name"), email: formData.get("email"),
          phone: "No proporcionado", category: formData.get("category"), subject: formData.get("subject"),
          message: formData.get("message"), source_url: window.location.href,
          source_title: document.title, priority: "normal"
        })
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok || !data.ticket || !data.ticket.ticket_code) throw new Error(data.error || "No se pudo registrar el comentario.");
          status.textContent = "¡Gracias! Tu comentario quedó registrado como " + data.ticket.ticket_code + ".";
          feedbackForm.reset();
          submit.disabled = false;
        });
      }).catch(function (error) {
        status.textContent = error.message || "No se pudo enviar. Inténtalo de nuevo.";
        submit.disabled = false;
      });
    });
  }

  function setupFloatingActions() {
    if (!document.getElementById("ac-native-sheet-style")) {
      var style = document.createElement("style");
      style.id = "ac-native-sheet-style";
      style.textContent =
        ".ac-native-overlay{position:fixed;inset:0;z-index:1300;display:flex;align-items:flex-end;justify-content:center;padding:18px;background:rgba(9,17,32,.52);backdrop-filter:blur(7px);opacity:0;visibility:hidden;transition:opacity .24s,visibility .24s}.ac-native-overlay.is-open{opacity:1;visibility:visible}.ac-native-sheet-card{position:relative;width:min(100%,520px);max-height:min(88vh,780px);overflow:auto;padding:26px;border:1px solid rgba(255,255,255,.55);border-radius:26px 26px 20px 20px;background:#fff;color:#15213a;box-shadow:0 25px 80px rgba(0,0,0,.28);transform:translateY(28px) scale(.985);transition:transform .28s cubic-bezier(.2,.8,.2,1)}.ac-native-overlay.is-open .ac-native-sheet-card{transform:translateY(0) scale(1)}.ac-sheet-close{position:absolute;right:15px;top:14px;width:38px;height:38px;border:0;border-radius:12px;background:#f0f3f7;color:#33415b;font-size:18px;cursor:pointer}.ac-sheet-eyebrow{margin:0 0 5px;color:#6d8d32;font-size:10px;font-weight:800;letter-spacing:.11em}.ac-profile-heading{display:flex;align-items:center;gap:14px;padding:10px 42px 20px 0}.ac-profile-heading>img,.ac-profile-placeholder{width:66px;height:66px;flex:0 0 66px;border-radius:22px;object-fit:cover;background:#eaf3dc}.ac-profile-placeholder{display:grid;place-items:center;color:#5b7a25;font-size:25px}.ac-profile-heading h2{margin:0 0 4px;font-size:21px;line-height:1.2}.ac-profile-heading p:last-child{margin:0;color:#68758a;font-size:13px;overflow-wrap:anywhere}.ac-profile-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.ac-profile-stats>div{display:grid;gap:4px;min-width:0;padding:13px 10px;border:1px solid #e6ebdf;border-radius:15px;background:#f8faf5}.ac-profile-stats strong{font-size:18px;line-height:1.15;color:#243753;overflow-wrap:anywhere}.ac-profile-stats span{font-size:10px;color:#67758a}.ac-profile-progress{height:8px;margin:13px 0 18px;overflow:hidden;border-radius:9px;background:#e8edf1}.ac-profile-progress span{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#97ca3f,#00a9af);transition:width .4s}.ac-presence-setting{display:flex;align-items:center;gap:11px;padding:14px;border:1px solid #e1e8d9;border-radius:15px;background:#f7faef;cursor:pointer}.ac-presence-setting input{width:20px;height:20px;accent-color:#6d9628;flex:0 0 20px}.ac-presence-setting span{display:grid;gap:3px}.ac-presence-setting strong{font-size:13px}.ac-presence-setting small{font-size:11px;color:#6a768a}.ac-profile-points-note{font-size:11px;line-height:1.45;color:#68758a}.ac-sheet-actions{display:grid;gap:9px;margin-top:15px}.ac-sheet-primary,.ac-sheet-secondary,.ac-sheet-logout{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:46px;padding:11px 14px;border-radius:13px;font:700 13px/1.2 system-ui,sans-serif;text-decoration:none;cursor:pointer}.ac-sheet-primary{border:0;background:#172542;color:#fff}.ac-sheet-secondary{border:1px solid #dce5d4;background:#edf5e3;color:#36531a}.ac-sheet-logout{border:1px solid #e7e9ee;background:#fff;color:#677286}.ac-feedback-lead{margin:0 0 16px;color:#647187;font-size:13px;line-height:1.45}.ac-feedback-form{display:grid;gap:11px}.ac-feedback-form label{display:grid;gap:5px;color:#38465e;font-size:12px;font-weight:700}.ac-feedback-form input,.ac-feedback-form select,.ac-feedback-form textarea{width:100%;min-width:0;padding:11px 12px;border:1px solid #dce3ec;border-radius:11px;background:#fff;color:#1c2940;font:13px system-ui,sans-serif;outline:0}.ac-feedback-form input:focus,.ac-feedback-form select:focus,.ac-feedback-form textarea:focus{border-color:#80a83f;box-shadow:0 0 0 3px #97ca3f25}.ac-feedback-form textarea{resize:vertical}.ac-feedback-status{min-height:18px;margin:0;color:#4b6827;font-size:12px;line-height:1.4}body.ac-native-modal-open{overflow:hidden}@media(min-width:680px){.ac-native-overlay{align-items:center}.ac-native-sheet-card{border-radius:24px}}@media(max-width:430px){.ac-native-sheet-card{padding:22px 18px 18px;border-radius:22px 22px 16px 16px}.ac-profile-stats>div{padding:11px 7px}.ac-profile-stats strong{font-size:16px}}@media(prefers-reduced-motion:reduce){.ac-native-overlay,.ac-native-sheet-card,.ac-profile-progress span{transition:none}}";
      document.head.appendChild(style);
    }
    renderFloatingActions();
    document.addEventListener("keydown", function (event) { if (event.key === "Escape") closeNativeSheet(); });
    document.addEventListener("ac-promo-balance-updated", function () { addLearningRewardsBanner(); });
  }

  setupFloatingActions();
  pintarUsuario();


  function mostrarSesion(user) {
    if (!user || !user.id) return;
    var name = user.nombre || user.usuario || user.email || "usuario";
    var cuentaCambio = activarCuentaPorCorreo(user.email);
    var photo = String(user.foto || user.photo || user.avatar || "");
    if (!/^https:\/\//i.test(photo)) photo = "";
    guardar(LS_USUARIO, { nombre: name, correo: user.email || "", foto: photo, proveedor: "routicket" });
    pintarUsuario();
    /* C4: wallet + pro + sync en paralelo, un solo repintado al final. Los
       cargadores pintan de inicio el estado en caché (o neutro) y devuelven
       su estado final sin pintarlo; aquí se pinta todo junto una sola vez. */
    var walletP = cargarWalletRouticket({ pintarAlFinal: false });
    var proP = cargarProRouticket({ pintarAlFinal: false });
    window.dispatchEvent(new CustomEvent("ac-routicket-session-ready"));
    if (loginLink) { loginLink.hidden = true; loginLink.removeAttribute("aria-busy"); }
    var cloudStatus = document.getElementById("ac-cloud-status");
    if (!cloudStatus && document.getElementById("area-usuario")) {
      cloudStatus = document.createElement("span");
      cloudStatus.id = "ac-cloud-status";
      cloudStatus.className = "ac-cloud-status";
      cloudStatus.setAttribute("role", "status");
      document.getElementById("area-usuario").appendChild(cloudStatus);
    }
    if (cloudStatus) cloudStatus.textContent = "Sincronizando…";
    if (cuentaCambio) {
      if (!goToSavedReturnPath()) window.location.reload();
      return;
    }
    var syncP = queueCloudSync(true);
    Promise.all([walletP, proP, syncP]).then(function (resultados) {
      pintarWalletEstado(resultados[0]);
      pintarProEstado(resultados[1]);
    }).catch(function () {});
  }
  function actualizarNodoWallet(node, label, ariaLabel, title, needsScope, needsLogin) {
    if (!node) return;
    var text = node.querySelector("span");
    if (text && text.textContent !== label) text.textContent = label;
    node.setAttribute("aria-label", ariaLabel);
    node.title = title;
    node.dataset.needsScope = needsScope ? "true" : "false";
    node.dataset.needsLogin = needsLogin ? "true" : "false";
  }
  var WALLET_HIDE_KEY = "ac-wallet-hide-balance";
  function walletBalanceHidden() {
    try { return localStorage.getItem(WALLET_HIDE_KEY) === "true"; } catch (_) { return false; }
  }
  function actualizarWalletVisibilityToggle(toggle) {
    if (!toggle) return;
    var hidden = walletBalanceHidden();
    toggle.innerHTML = '<i class="fa-solid ' + (hidden ? "fa-eye" : "fa-eye-slash") + '" aria-hidden="true"></i>';
    toggle.setAttribute("aria-label", hidden ? "Mostrar saldo de Wallet" : "Ocultar saldo de Wallet");
    toggle.title = hidden ? "Mostrar saldo" : "Ocultar saldo";
    toggle.setAttribute("aria-pressed", hidden ? "true" : "false");
  }
  function mostrarSaldoWalletSidebar(balance) {
    var button = document.getElementById("ac-wallet-sidebar");
    if (!button) return;
    var text = button.querySelector("span");
    var labelSidebar = walletBalanceHidden() ? "Wallet · ••••••" : "Wallet · " + balance;
    if (text && text.textContent !== labelSidebar) text.textContent = labelSidebar;
    button.setAttribute("aria-label", walletBalanceHidden() ? "Saldo de Routicket oculto. Mostrarlo con el botón junto a Wallet." : "Saldo de Routicket: " + balance + ". Solo lectura.");
    button.title = walletBalanceHidden() ? "Saldo oculto" : "Saldo Routicket · solo lectura";
    button.dataset.balance = balance;
    var topbarChip = document.getElementById("ac-wallet-chip");
    if (topbarChip) {
      topbarChip.setAttribute("aria-label", walletBalanceHidden() ? "Saldo de Routicket oculto" : "Saldo de Routicket: " + balance + ". Solo lectura.");
      topbarChip.title = walletBalanceHidden() ? "Saldo oculto" : "Saldo Routicket · solo lectura";
    }
  }
  function crearWalletSidebar() {
    var nav = document.querySelector(".sidebar nav");
    if (!nav) return null;
    var button = document.getElementById("ac-wallet-sidebar");
    if (!button) {
      var wallet = document.createElement("div");
      wallet.className = "ac-wallet-sidebar-wrap";
      button = document.createElement("button");
      button.id = "ac-wallet-sidebar";
      button.className = "ac-wallet-sidebar";
      button.type = "button";
      button.innerHTML = '<i class="fa-solid fa-wallet" aria-hidden="true"></i><span>Wallet Routicket</span>';
      button.addEventListener("click", function () {
        if (button.dataset.needsScope === "true" || button.dataset.needsLogin === "true") {
          window.startRouticketLogin().catch(function () { window.alert("No se pudo conectar con Routicket. Inténtalo otra vez."); });
        } else {
          window.location.assign("https://routicket.com/plugins/bank2/user/fondos.php");
        }
      });
      var toggle = document.createElement("button");
      toggle.id = "ac-wallet-visibility";
      toggle.className = "ac-wallet-visibility";
      toggle.type = "button";
      toggle.addEventListener("click", function () {
        try { localStorage.setItem(WALLET_HIDE_KEY, walletBalanceHidden() ? "false" : "true"); } catch (_) {}
        actualizarWalletVisibilityToggle(toggle);
        if (button.dataset.balance) mostrarSaldoWalletSidebar(button.dataset.balance);
      });
      actualizarWalletVisibilityToggle(toggle);
      wallet.append(button, toggle);
      var brand = document.querySelector(".sidebar > .brand");
      if (brand && brand.nextSibling) brand.parentNode.insertBefore(wallet, brand.nextSibling);
      else nav.parentNode.insertBefore(wallet, nav);
    }
    return button;
  }
  /* C4: pinta el chip de Wallet (topbar + sidebar) desde un estado. Solo
     escribe en el DOM si el texto cambió, para no repintar por oleadas. */
  function pintarWalletEstado(estado) {
    if (!estado) return;
    var chip = document.getElementById("ac-wallet-chip");
    var sidebarChip = document.getElementById("ac-wallet-sidebar");
    var html = '<i class="fa-solid ' + estado.icon + '" aria-hidden="true"></i><span>' + estado.label + "</span>";
    [chip, sidebarChip].forEach(function (node) {
      pintarNodoSiCambia(node, html, estado.aria, estado.title);
      actualizarNodoWallet(node, estado.label, estado.aria, estado.title, estado.needsScope, estado.needsLogin);
    });
    if (estado.balance) mostrarSaldoWalletSidebar(estado.balance);
  }
  function cargarWalletRouticket(opciones) {
    var pintarAlFinal = !(opciones && opciones.pintarAlFinal === false);
    var area = document.getElementById("area-usuario");
    var sidebarChip = crearWalletSidebar();
    if (!area && !sidebarChip) return Promise.resolve(null);
    var chip = document.getElementById("ac-wallet-chip");
    if (area && !chip) {
      chip = document.createElement("button");
      chip.id = "ac-wallet-chip";
      chip.className = "ac-wallet-chip";
      chip.type = "button";
      chip.setAttribute("aria-live", "polite");
      chip.addEventListener("click", function () {
        if (chip.dataset.needsScope === "true" || chip.dataset.needsLogin === "true") window.startRouticketLogin().catch(function () {
          window.alert("No se pudo actualizar el permiso de Wallet. Inténtalo otra vez.");
        });
        else window.location.assign("https://routicket.com/plugins/bank2/user/fondos.php");
      });
      area.appendChild(chip);
    }
    /* Estado inicial: el último conocido en caché, o neutro estable ("Wallet",
       sin "consultando"). El texto final solo cambia si el fetch responde
       con un valor distinto al guardado. */
    var walletCache = leerCacheJSON(LS_WALLET_CACHE);
    var estadoInicialWallet = walletCache || { icon: "fa-wallet", label: "Wallet", aria: "Wallet de Routicket", title: "Wallet de Routicket", needsScope: false, needsLogin: false, balance: null };
    pintarWalletEstado(estadoInicialWallet);
    var tokens;
    try { tokens = JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { tokens = {}; }
    if (!tokens.access_token) {
      var estadoSinSesion = { icon: "fa-link", label: "Conectar Wallet", aria: "Conectar Routicket para consultar tu Wallet", title: "Conectar Routicket para consultar tu Wallet", needsScope: false, needsLogin: true, balance: null };
      guardarCacheJSONSiCambia(LS_WALLET_CACHE, estadoSinSesion);
      if (pintarAlFinal) pintarWalletEstado(estadoSinSesion);
      return Promise.resolve(estadoSinSesion);
    }
    return fetch("/api/aula-conjunta?action=wallet", {
      headers: { Authorization: "Bearer " + tokens.access_token, Accept: "application/json" }, cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        var estado;
        if (response.status === 403 && data.error === "wallet_scope_required") {
          estado = { icon: "fa-link", label: "Autorizar Wallet", aria: "Autorizar consulta de Wallet", title: "Autorizar Wallet", needsScope: true, needsLogin: false, balance: null };
        } else if (response.status === 401) {
          estado = { icon: "fa-link", label: "Conectar Wallet", aria: "Conectar Routicket para consultar tu Wallet", title: "La sesión venció. Vuelve a conectar Wallet.", needsScope: false, needsLogin: true, balance: null };
        } else if (!response.ok || !data.ok) {
          throw new Error("wallet_unavailable");
        } else {
          var balance = new Intl.NumberFormat("es-MX", { style: "currency", currency: data.currency || "MXN" }).format(data.balance);
          estado = { icon: "fa-wallet", label: "Wallet · " + balance, aria: "Saldo de Routicket: " + balance + ". Solo lectura.", title: "Saldo Routicket · solo lectura", needsScope: false, needsLogin: false, balance: balance };
        }
        guardarCacheJSONSiCambia(LS_WALLET_CACHE, estado);
        if (pintarAlFinal) pintarWalletEstado(estado);
        return estado;
      });
    }).catch(function () {
      var estadoError = { icon: "fa-wallet", label: "Wallet Routicket", aria: "Wallet Routicket no disponible", title: "No se pudo consultar el saldo. Intenta de nuevo más tarde.", needsScope: false, needsLogin: false, balance: null };
      if (pintarAlFinal) pintarWalletEstado(estadoError);
      return estadoError;
    });
  }
  cargarWalletRouticket();
  var PILOT_COURSES = {
    "de-cero-a-vender": "De cero a vender con tu negocio",
    "muse-de-0-a-100": "Tu asistente de IA de 0 a 100",
    "automatizacion-con-muse": "Automatización con tu asistente de IA",
    "marketing-redes-sociales": "Marketing en redes sociales",
    "campanas-publicitarias": "Campañas publicitarias",
    "ventas-whatsapp-marketplace": "Ventas por WhatsApp y compraventa",
    "routicket-para-negocios": "Negocios locales: menús, reservas y mapa",
    "contabilidad-basica": "Contabilidad básica para empezar un negocio",
    "excel-desde-cero": "Excel desde cero",
    "integraciones-mercado-pago-libre": "Integraciones con Mercado Pago y Mercado Libre"
  };
  function currentTokens() {
    try { return JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { return {}; }
  }
  function purchaseRequestKey(slug) {
    var keyName = "ac-course-purchase-key-" + slug;
    var value = sessionStorage.getItem(keyName);
    if (!value) {
      value = window.crypto && crypto.randomUUID ? crypto.randomUUID() : (String(Date.now()) + Math.random().toString(36).slice(2));
      value = value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 80);
      sessionStorage.setItem(keyName, value);
    }
    return value;
  }
  function purchaseNote(button, message, kind) {
    var parent = button && button.parentElement;
    if (!parent) return;
    var note = parent.querySelector(".ac-buy-note");
    if (!note) {
      note = document.createElement("small");
      note.className = "ac-buy-note";
      parent.appendChild(note);
    }
    note.textContent = message;
    note.dataset.state = kind || "";
  }
  function setPurchaseButton(button, label, state, disabled) {
    button.textContent = label;
    button.dataset.accessState = state;
    button.disabled = Boolean(disabled);
    button.setAttribute("aria-label", label + " · " + (PILOT_COURSES[button.dataset.courseSlug] || "curso"));
  }
  function ensurePurchaseButton(slug) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "btn ac-buy-button";
    button.dataset.courseSlug = slug;
    setPurchaseButton(button, "Comprar · $10 MXN", "unverified", false);
    button.addEventListener("click", function () { iniciarCompraCurso(button); });
    return button;
  }
  function ensurePurchaseHistory() {
    var panel = document.getElementById("ac-purchase-history");
    if (panel) return panel;
    var catalog = document.getElementById("catalogo");
    if (!catalog || !catalog.hasAttribute("data-historial-compras")) return null;
    panel = document.createElement("section");
    panel.id = "ac-purchase-history";
    panel.className = "ac-purchase-history";
    panel.setAttribute("aria-labelledby", "ac-purchase-history-title");
    var heading = document.createElement("h2");
    heading.id = "ac-purchase-history-title";
    heading.textContent = "Mis compras";
    var content = document.createElement("div");
    content.className = "ac-purchase-history-list";
    content.setAttribute("aria-live", "polite");
    var message = document.createElement("p");
    message.className = "ac-purchase-history-message";
    message.textContent = "Conecta tu cuenta Routicket para consultar tus cursos comprados.";
    panel.append(heading, content, message);
    var priceNote = catalog.querySelector(".ac-price-note");
    if (priceNote && priceNote.nextSibling) catalog.insertBefore(panel, priceNote.nextSibling);
    else catalog.insertBefore(panel, catalog.firstChild);
    return panel;
  }
  function renderPurchaseHistory(history) {
    var panel = ensurePurchaseHistory();
    if (!panel) return;
    var list = panel.querySelector(".ac-purchase-history-list");
    var message = panel.querySelector(".ac-purchase-history-message");
    list.replaceChildren();
    if (!Array.isArray(history) || !history.length) {
      message.textContent = "Aún no hay cursos comprados en esta cuenta.";
      return;
    }
    message.textContent = "Acceso permanente · pagos verificados en Wallet Routicket.";
    history.forEach(function (purchase) {
      if (!purchase || !PILOT_COURSES[purchase.courseSlug]) return;
      var row = document.createElement("article");
      row.className = "ac-purchase-history-item";
      var details = document.createElement("div");
      var title = document.createElement("strong");
      title.textContent = purchase.title || PILOT_COURSES[purchase.courseSlug];
      details.appendChild(title);
      var meta = document.createElement("small");
      var purchasedDate = purchase.purchasedAt ? new Date(purchase.purchasedAt) : null;
      var dateLabel = purchasedDate && !Number.isNaN(purchasedDate.getTime())
        ? new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" }).format(purchasedDate)
        : "Fecha registrada";
      meta.textContent = dateLabel + " · $" + (Number(purchase.price) || 10).toFixed(2) + " MXN · " + (purchase.purchaseId || "Compra confirmada");
      details.appendChild(meta);
      var open = document.createElement("button");
      open.type = "button";
      open.className = "btn ac-history-open";
      open.textContent = "Abrir curso";
      open.addEventListener("click", function () {
        var auth = currentTokens();
        if (!auth.access_token) { window.location.assign("/oauth-login"); return; }
        open.disabled = true;
        open.textContent = "Verificando acceso…";
        verificarVistaCurso(purchase.courseSlug, auth.access_token).then(function () {
          window.location.assign("/" + purchase.courseSlug);
        }).catch(function () {
          open.disabled = false;
          open.textContent = "Reintentar apertura";
          message.textContent = "No pudimos cargar el curso. Tu compra sigue guardada; vuelve a intentar en unos segundos.";
        });
      });
      row.append(details, open);
      list.appendChild(row);
    });
  }
  function verificarVistaCurso(slug, accessToken) {
    return fetch("/api/aula-conjunta?action=course-access", {
      headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
      credentials: "same-origin", cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error(data.error || "course_access_unavailable");
        var owned = Array.isArray(data.purchasedCourses) && data.purchasedCourses.indexOf(slug) !== -1;
        if (!data.active && !owned) throw new Error("course_access_not_saved");
        return fetch("/api/aula-conjunta?action=course-content&page=" + encodeURIComponent(slug + ".html"), {
          credentials: "same-origin", cache: "no-store", headers: { Accept: "text/html" }
        });
      });
    }).then(function (response) {
      if (!response.ok || !(response.headers.get("content-type") || "").toLowerCase().includes("text/html")) {
        throw new Error("course_content_unavailable");
      }
      return response.text();
    }).then(function (html) {
      if (html.length < 1000 || !/<body\b/i.test(html) || !/<\/html>/i.test(html)) throw new Error("course_content_invalid");
      return true;
    });
  }
  function actualizarEstadoCompras() {
    var buttons = Array.from(document.querySelectorAll(".ac-buy-button[data-course-slug]"));
    var auth = currentTokens();
    if (!auth.access_token) {
      buttons.forEach(function (button) { setPurchaseButton(button, "Comprar · $10 MXN", "unverified", false); });
      return;
    }
    fetch("/api/aula-conjunta?action=course-access", {
      headers: { Authorization: "Bearer " + auth.access_token, Accept: "application/json" }, cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error(data.error || "course_access_unavailable");
        var owned = new Set(Array.isArray(data.purchasedCourses) ? data.purchasedCourses : []);
        if (Number.isInteger(data.promoBalanceCents)) {
          var previousPromo = localStorage.getItem("ac-promo-balance-cents");
          localStorage.setItem("ac-promo-balance-cents", String(data.promoBalanceCents));
          if (previousPromo !== String(data.promoBalanceCents)) window.dispatchEvent(new CustomEvent("ac-promo-balance-updated", { detail: { balanceCents: data.promoBalanceCents } }));
        }
        renderPurchaseHistory(data.purchaseHistory || []);
        buttons.forEach(function (button) {
          var slug = button.dataset.courseSlug;
          if (data.active || owned.has(slug)) {
            setPurchaseButton(button, data.active ? "Abrir con acceso Premium" : "Comprado · Abrir curso", "owned", false);
            purchaseNote(button, data.active ? "Tu acceso activo incluye este curso." : "Acceso permanente confirmado. Revisa el método de pago en tu historial.", "success");
          } else {
            setPurchaseButton(button, "Comprar · $10 MXN", "unowned", false);
            purchaseNote(button, "Crédito promocional primero; si no alcanza, se usa Wallet Routicket. Acceso permanente.", "");
          }
        });
      });
    }).catch(function () {
      renderPurchaseHistory([]);
      var panel = ensurePurchaseHistory();
      if (panel) {
        var historyMessage = panel.querySelector(".ac-purchase-history-message");
        if (historyMessage) historyMessage.textContent = "No se pudo consultar el historial. Pulsa un botón para reintentar la verificación; no se realizará ningún cobro.";
      }
      buttons.forEach(function (button) {
        setPurchaseButton(button, "Reintentar verificación", "verify", false);
        purchaseNote(button, "Estamos comprobando el acceso con Routicket. Este botón no cobrará.", "error");
      });
    });
  }
  function iniciarCompraCurso(button) {
    var slug = button.dataset.courseSlug;
    if (!PILOT_COURSES[slug] || button.disabled) return;
    if (button.dataset.accessState === "owned") {
      var ownedAuth = currentTokens();
      if (!ownedAuth.access_token) { window.location.assign("/oauth-login"); return; }
      setPurchaseButton(button, "Verificando acceso…", "owned", true);
      verificarVistaCurso(slug, ownedAuth.access_token).then(function () {
        window.location.assign("/" + slug);
      }).catch(function () {
        setPurchaseButton(button, "Reintentar apertura", "owned", false);
        purchaseNote(button, "Tu compra está confirmada, pero el contenido no respondió. Intenta abrirlo de nuevo; no se hará otro cobro.", "error");
      });
      return;
    }
    if (button.dataset.accessState === "verify") {
      actualizarEstadoCompras();
      return;
    }
    var auth = currentTokens();
    if (!auth.access_token) {
      if (window.startRouticketLogin) window.startRouticketLogin().catch(function () { window.alert("No se pudo iniciar sesión con Routicket."); });
      else window.location.assign("/oauth-login");
      return;
    }
    if (!window.confirm("Comprar “" + PILOT_COURSES[slug] + "” por $10 MXN. Se usará primero tu crédito promocional de Aula Conjunta si alcanza; si no, se cobrará desde tu Wallet Routicket. El acceso será permanente.")) return;

    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    purchaseNote(button, "Verificando tu crédito promocional y preparando el pago seguro de $10 MXN…", "pending");
    fetch("/api/aula-conjunta?action=course-purchase", {
      method: "POST", headers: {
        Authorization: "Bearer " + auth.access_token,
        "Content-Type": "application/json", Accept: "application/json"
      },
      body: JSON.stringify({ courseSlug: slug, idempotencyKey: purchaseRequestKey(slug) }),
      credentials: "same-origin", cache: "no-store"
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) { return { response: response, data: data }; });
    }).then(function (result) {
      var data = result.data;
      if (result.response.ok && data.ok && (data.purchaseId || data.alreadyAccessible || data.alreadyPurchased)) {
        sessionStorage.removeItem("ac-course-purchase-key-" + slug);
        if (Number.isInteger(data.promoBalanceCents)) {
          localStorage.setItem("ac-promo-balance-cents", String(data.promoBalanceCents));
          window.dispatchEvent(new CustomEvent("ac-promo-balance-updated", { detail: { balanceCents: data.promoBalanceCents } }));
        }
        if (data.paymentMethod === "routicket-wallet") cargarWalletRouticket();
        if (window.queueAulaCloudSync) window.queueAulaCloudSync(true);
        setPurchaseButton(button, "Pago confirmado · verificando curso…", "owned", true);
        var paymentMessage = data.paymentMethod === "aula-promo-credit"
          ? "Curso pagado con crédito promocional. Tu Wallet Routicket no fue descontada."
          : data.alreadyAccessible ? "Tu plan ya incluye este curso." : "Pago confirmado con Wallet Routicket.";
        purchaseNote(button, paymentMessage + " Verificando el contenido…", "pending");
        verificarVistaCurso(slug, auth.access_token).then(function () {
          sessionStorage.removeItem("ac-course-purchase-key-" + slug);
          purchaseNote(button, paymentMessage + " Acceso permanente verificado. Abriendo curso…", "success");
          window.location.assign("/" + slug);
        }).catch(function () {
          setPurchaseButton(button, "Abrir curso · compra confirmada", "owned", false);
          purchaseNote(button, "El pago quedó registrado, pero la vista aún no respondió. No vuelvas a pagar; pulsa aquí para intentar abrirla de nuevo.", "error");
        });
        return;
      }
      if (data.error === "insufficient_funds") {
        var balance = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(Number(data.balance) || 0);
        purchaseNote(button, "Saldo disponible " + balance + ". Agrega fondos en Routicket y vuelve a intentar.", "error");
        return;
      }
      if (data.error === "wallet_scope_required" || data.error === "oauth_session_expired") {
        purchaseNote(button, "Vuelve a conectar Routicket y autoriza Wallet para comprar.", "error");
        return;
      }
      purchaseNote(button, "No se pudo confirmar. Puedes reintentar; la misma solicitud no duplicará el cargo.", "error");
    }).catch(function () {
      purchaseNote(button, "No hubo confirmación del servidor. Reintenta con seguridad; se consultará la misma compra.", "error");
    }).finally(function () {
      button.removeAttribute("aria-busy");
      if (button.dataset.accessState !== "owned") button.disabled = false;
    });
  }
  function mostrarCursoRequerido() {
    var params = new URLSearchParams(window.location.search);
    var slug = params.get("curso-requerido");
    var catalog = document.getElementById("catalogo");
    if (!slug || !PILOT_COURSES[slug] || !catalog || catalog.querySelector(".ac-course-required")) return;
    var note = document.createElement("p");
    note.className = "ac-course-required";
    note.setAttribute("role", "status");
    note.textContent = "“" + PILOT_COURSES[slug] + "” requiere compra individual por $10 MXN o acceso Aula Premium. Puedes comprarlo aquí.";
    catalog.insertBefore(note, catalog.firstChild);
  }
  function agregarComprasPiloto() {
    document.querySelectorAll("#catalogo .mini-progreso[data-curso]").forEach(function (progress) {
      var slug = progress.getAttribute("data-curso");
      if (!PILOT_COURSES[slug]) return;
      var card = progress.closest(".card");
      if (!card) return;
      var actions = card.querySelector(".btn") && card.querySelector(".btn").parentElement;
      if (!actions) return;
      actions.classList.add("ac-card-actions");
      if (!card.querySelector(".ac-buy-button")) actions.appendChild(ensurePurchaseButton(slug));
    });
    var courseContent = document.querySelector("#actividades[data-curso], #examen[data-curso]");
    var slug = courseContent && courseContent.getAttribute("data-curso");
    if (!PILOT_COURSES[slug] || document.querySelector(".ac-buy-detail")) return;
    var main = document.querySelector("main");
    if (!main) return;
    var panel = document.createElement("section");
    panel.className = "ac-buy-detail";
    panel.setAttribute("aria-label", "Compra del curso");
    var heading = document.createElement("strong");
    heading.textContent = "Compra individual · $10 MXN · acceso permanente";
    panel.append(heading, ensurePurchaseButton(slug));
    var progress = main.querySelector(".progreso");
    if (progress) main.insertBefore(panel, progress);
    else main.insertBefore(panel, main.firstChild);
  }
  agregarComprasPiloto();
  ensurePurchaseHistory();
  mostrarCursoRequerido();
  actualizarEstadoCompras();
  window.addEventListener("ac-routicket-session-ready", actualizarEstadoCompras);
  /* C4: pinta el chip de Pro desde un estado. Solo escribe si el texto cambió. */
  function pintarProEstado(estado) {
    if (!estado) return;
    var chip = document.getElementById("ac-pro-chip");
    pintarNodoSiCambia(chip, '<i class="' + estado.iconClass + '" aria-hidden="true"></i><span>' + estado.label + "</span>", estado.aria, estado.title);
  }
  function cargarProRouticket(opciones) {
    var pintarAlFinal = !(opciones && opciones.pintarAlFinal === false);
    var area = document.getElementById("area-usuario");
    if (!area) return Promise.resolve(null);
    var chip = document.getElementById("ac-pro-chip");
    if (!chip) {
      chip = document.createElement("button");
      chip.id = "ac-pro-chip";
      chip.className = "ac-pro-chip";
      chip.type = "button";
      chip.setAttribute("aria-live", "polite");
      chip.addEventListener("click", function () { window.location.assign("https://routicket.com/pro"); });
      area.appendChild(chip);
    }
    /* Estado inicial: el último conocido en caché, o neutro estable
       ("Routicket Pro", sin "verificando"). */
    var proCache = leerCacheJSON(LS_PRO_CACHE);
    var estadoInicialPro = proCache || { iconClass: "fa-solid fa-star", label: "Routicket Pro", aria: "Routicket Pro", title: "Routicket Pro", active: null, expiresAt: null };
    pintarProEstado(estadoInicialPro);
    var tokens;
    try { tokens = JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { tokens = {}; }
    if (!tokens.access_token) return Promise.resolve(estadoInicialPro);
    return fetch("/api/aula-conjunta?action=pro-status", {
      headers: { Authorization: "Bearer " + tokens.access_token, Accept: "application/json" }, cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error("pro_status_unavailable");
        var estado;
        if (data.active) {
          estado = { iconClass: "fa-solid fa-star", label: "Routicket Pro activo", aria: "Suscripción Routicket Pro activa", title: data.expiresAt ? "Vigente hasta " + new Date(data.expiresAt).toLocaleDateString("es-MX") : "Suscripción Routicket Pro activa", active: true, expiresAt: data.expiresAt || null };
        } else {
          estado = { iconClass: "fa-regular fa-star", label: "Activar Routicket Pro", aria: "Ver planes Routicket Pro", title: "Una suscripción Routicket Pro vigente habilita los cursos y sus salas.", active: false, expiresAt: null };
        }
        guardarCacheJSONSiCambia(LS_PRO_CACHE, estado);
        if (pintarAlFinal) pintarProEstado(estado);
        return estado;
      });
    }).catch(function () {
      var estadoError = { iconClass: "fa-solid fa-star", label: "Pro · estado no disponible", aria: "Routicket Pro", title: "No se pudo verificar la suscripción con Routicket.", active: null, expiresAt: null };
      if (pintarAlFinal) pintarProEstado(estadoError);
      return estadoError;
    });
  }
  var cloudSyncTimer = null;
  var cloudSyncBusy = false;
  var cloudSyncAgain = false;
  function queueCloudSync(immediate) {
    if (!sessionStorage.getItem("ac-oauth-tokens")) return Promise.resolve(false);
    if (!immediate) {
      window.clearTimeout(cloudSyncTimer);
      cloudSyncTimer = window.setTimeout(function () { queueCloudSync(true); }, 900);
      return Promise.resolve(false);
    }
    if (cloudSyncBusy) { cloudSyncAgain = true; return Promise.resolve(false); }
    var tokens;
    try { tokens = JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { return Promise.resolve(false); }
    if (!tokens.access_token) return Promise.resolve(false);
    cloudSyncBusy = true;
    var localProgress = leer(LS_PROGRESO) || {};
    var localProgressEvents = leer(LS_PROGRESS_EVENTS) || {};
    Object.keys(localProgress).forEach(function (key) {
      if (localProgress[key] === true && !localProgressEvents[key]) {
        localProgressEvents[key] = { done: true, updatedAt: 1 };
      }
    });
    escribirLocalSiCambia(LS_PROGRESS_EVENTS, JSON.stringify(localProgressEvents));
    var localPoints = leer(LS_PUNTOS) || {};
    var localExams = leer(LS_EXAMS) || [];
    var beforeSnapshot = JSON.stringify({ p: localProgress, pts: localPoints, exams: localExams });
    var lastStep = leer(LS_LAST_STEP);
    var courseData = [];
    try { courseData = JSON.parse((document.getElementById("datos-cursos") || {}).textContent || "[]"); } catch (_) { courseData = []; }
    var totals = {};
    var courseTitles = {};
    courseData.forEach(function (course) {
      if (course && course.slug) {
        totals[course.slug] = Number(course.total) || 0;
        courseTitles[course.slug] = course.titulo || course.title || course.slug;
      }
    });
    var currentProgressBar = document.getElementById("progreso-curso");
    if (currentProgressBar) {
      var currentCourseSlug = currentProgressBar.getAttribute("data-curso") || "";
      var currentCourseTotal = Number(currentProgressBar.getAttribute("data-total")) || 0;
      var currentHeading = document.querySelector("main h1") || document.querySelector("h1");
      if (currentCourseSlug && currentCourseTotal) totals[currentCourseSlug] = currentCourseTotal;
      if (currentCourseSlug && currentHeading) courseTitles[currentCourseSlug] = currentHeading.textContent.trim();
    }
    return fetch("/api/aula-conjunta?action=sync", {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + tokens.access_token },
      body: JSON.stringify({
        progress: localProgress, progressEvents: localProgressEvents, points: localPoints,
        exams: localExams, lastStep: lastStep,
        remindersEnabled: localStorage.getItem("ac-reminders-enabled") === "true", progressEmailsEnabled: localStorage.getItem("ac-progress-emails-enabled") !== "false", courseTitles: courseTitles, totals: totals
      })
    }).then(function (response) {
      return response.json().then(function (data) {
        if (response.status === 409 && data.error === "capacity_reached") {
          throw new Error("Se completaron los 200 lugares de Aula Conjunta Premium.");
        }
        if (!response.ok || !data.ok) throw new Error(data.error || "No se pudo sincronizar.");
        var remote = data.student || {};
        if (Number.isInteger(remote.promoBalanceCents)) {
          /* C4: solo escribir y avisar si el saldo promocional cambió. */
          var promoCambio = false;
          try {
            if (localStorage.getItem("ac-promo-balance-cents") !== String(remote.promoBalanceCents)) promoCambio = true;
            if (localStorage.getItem("ac-promo-granted-at") !== String(remote.promoGrantedAt || "")) promoCambio = true;
          } catch (_) { promoCambio = true; }
          escribirLocalSiCambia("ac-promo-balance-cents", String(remote.promoBalanceCents));
          escribirLocalSiCambia("ac-promo-granted-at", String(remote.promoGrantedAt || ""));
          if (promoCambio) window.dispatchEvent(new CustomEvent("ac-promo-balance-updated", { detail: { balanceCents: remote.promoBalanceCents } }));
        }
        var mergedPoints = Object.assign({}, remote.points || {});
        Object.keys(localPoints).forEach(function (key) {
          mergedPoints[key] = Math.max(Number(mergedPoints[key]) || 0, Number(localPoints[key]) || 0);
        });
        var remoteExams = Array.isArray(remote.exams) ? remote.exams : [];
        var mergedProgress = remote.progress || {};
        /* C4: escribir en localStorage solo si el valor cambió, para no
           repintar el progreso si nada cambió. */
        escribirLocalSiCambia(LS_PROGRESO, JSON.stringify(mergedProgress));
        escribirLocalSiCambia(LS_PROGRESS_EVENTS, JSON.stringify(remote.progressEvents || localProgressEvents));
        escribirLocalSiCambia(LS_PUNTOS, JSON.stringify(mergedPoints));
        escribirLocalSiCambia(LS_EXAMS, JSON.stringify(remoteExams));
        var status = document.getElementById("ac-cloud-status");
        if (status && status.textContent !== "Sincronizado") status.textContent = "Sincronizado";
        var snapshot = JSON.stringify({ p: mergedProgress, pts: mergedPoints, exams: remoteExams });
        sessionStorage.setItem("ac-cloud-snapshot", snapshot);
        if (beforeSnapshot !== snapshot && sessionStorage.getItem("ac-cloud-refresh") !== "done") {
          sessionStorage.setItem("ac-cloud-refresh", "done");
          window.location.reload();
        }
      });
    }).catch(function (error) {
      var status = document.getElementById("ac-cloud-status");
      if (status) status.textContent = error.message.indexOf("200 lugares") !== -1 ? error.message : "Sin conexión · avance guardado en este dispositivo";
    }).finally(function () {
      cloudSyncBusy = false;
      if (cloudSyncAgain) { cloudSyncAgain = false; queueCloudSync(true); }
    });
  }
  window.queueAulaCloudSync = queueCloudSync;
  function pedirUsuario(accessToken, refreshToken, refreshTokenExpiresIn) {
    return fetch("/oauth/userinfo.php", {
      headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
      cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error("La sesión de Routicket venció.");
        return fetch("/api/aula-conjunta?action=login-session", {
          method: "POST", credentials: "same-origin",
          headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            refresh_token: refreshToken || "",
            refresh_token_expires_in: Number(refreshTokenExpiresIn) || undefined
          }), cache: "no-store"
        }).then(function (sessionResponse) {
          if (!sessionResponse.ok) throw new Error("No se pudo asegurar la sesión para tus cursos.");
          return sessionResponse.json().catch(function () { return {}; }).then(function (sessionData) {
            if (Number.isInteger(sessionData.student && sessionData.student.promoBalanceCents)) {
              try { localStorage.setItem("ac-promo-balance-cents", String(sessionData.student.promoBalanceCents)); } catch (_) {}
              window.dispatchEvent(new CustomEvent("ac-promo-balance-updated", { detail: { balanceCents: sessionData.student.promoBalanceCents } }));
            }
            mostrarSesion(data.user);
            return data.user;
          });
        });
      });
    });
  }

  function guardarTokens(tokens) {
    var saved = Object.assign({}, tokens, { expires_at: Date.now() + Number(tokens.expires_in || 0) * 1000 });
    sessionStorage.setItem("ac-oauth-tokens", JSON.stringify(saved));
    return saved;
  }

  function renovarSesionEnServidor(previousTokens) {
    return fetch("/api/aula-conjunta?action=session-refresh", {
      method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: "{}", cache: "no-store"
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        if (response.ok && data.access_token) {
          var nextTokens = guardarTokens(data);
          return pedirUsuario(nextTokens.access_token, nextTokens.refresh_token, nextTokens.refresh_token_expires_in);
        }
        if (response.status === 401 && data.error === "persistent_session_missing" && previousTokens && previousTokens.refresh_token) {
          return fetch("/oauth/token.php", {
            method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
              grant_type: "refresh_token", client_id: "rtk_60a42bedb5fd0081c46bdafb8cbd6bdf",
              refresh_token: previousTokens.refresh_token
            }), cache: "no-store"
          }).then(function (legacyResponse) {
            return legacyResponse.json().then(function (legacyData) {
              if (!legacyResponse.ok || !legacyData.access_token) throw new Error("La sesión de Routicket venció.");
              var nextTokens = guardarTokens(Object.assign({}, previousTokens, legacyData));
              return pedirUsuario(nextTokens.access_token, nextTokens.refresh_token, nextTokens.refresh_token_expires_in);
            });
          });
        }
        if (response.status === 401 && data.error !== "persistent_session_missing") {
          sessionStorage.removeItem("ac-oauth-tokens");
          sessionStorage.removeItem("ac-cloud-refresh");
          borrar(LS_USUARIO);
          pintarUsuario();
          return null;
        }
        if (response.status === 401 && data.error === "persistent_session_missing") return null;
        throw new Error(data.error || "No se pudo recuperar la sesión.");
      });
    });
  }

  function cargarSesion() {
    var raw = sessionStorage.getItem("ac-oauth-tokens");
    var tokens = null;
    try { tokens = raw ? JSON.parse(raw) : null; } catch (_) { sessionStorage.removeItem("ac-oauth-tokens"); }
    if (!tokens || !tokens.access_token) return renovarSesionEnServidor(null).catch(function () { return null; });
    var pendingLoginLink = document.querySelector(".link-routicket");
    if (pendingLoginLink) {
      pendingLoginLink.hidden = true;
      pendingLoginLink.setAttribute("aria-busy", "true");
    }
    var tokenStillFresh = Number(tokens.expires_at) > Date.now() + 30_000;
    if (tokenStillFresh) {
      return pedirUsuario(tokens.access_token, tokens.refresh_token, tokens.refresh_token_expires_in)
        .catch(function () { return renovarSesionEnServidor(tokens); })
        .catch(function () { return null; });
    }
    return renovarSesionEnServidor(tokens).catch(function () { return null; });
  }
  window.acSessionReady = cargarSesion();
  window.acSessionReady.catch(function () {});
  
  window.addEventListener("online", function () { queueCloudSync(true); });

  /* El callback se procesa una sola vez y se limpia de la barra de dirección. */
  var callback = new URLSearchParams(window.location.search);
  var authCode = callback.get("code");
  var authError = callback.get("error");
  if (authCode || authError || callback.has("state")) {
    var returnedState = callback.get("state");
    var expectedState = sessionStorage.getItem("ac-oauth-state");
    var verifier = sessionStorage.getItem("ac-oauth-verifier");
    var createdAt = Number(sessionStorage.getItem("ac-oauth-created"));
    sessionStorage.removeItem("ac-oauth-state");
    sessionStorage.removeItem("ac-oauth-verifier");
    sessionStorage.removeItem("ac-oauth-created");
    history.replaceState(null, "", window.location.pathname + window.location.hash);
    if (authError) {
      window.alert("Routicket canceló el acceso. Puedes intentarlo de nuevo.");
    } else if (!authCode || !expectedState || returnedState !== expectedState || !verifier || !createdAt || Date.now() - createdAt > 5 * 60 * 1000) {
      window.alert("La solicitud de acceso venció o no coincide. Inicia sesión de nuevo.");
    } else {
      fetch("/oauth/token.php", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          client_id: "rtk_60a42bedb5fd0081c46bdafb8cbd6bdf",
          code: authCode,
          redirect_uri: "https://aulaconjunta.vercel.app/",
          code_verifier: verifier
        })
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok || !data.access_token) throw new Error(data.error || "No se pudo completar el acceso.");
          var tokens = Object.assign({}, data, { expires_at: Date.now() + Number(data.expires_in || 0) * 1000 });
          sessionStorage.setItem("ac-oauth-tokens", JSON.stringify(tokens));
          return pedirUsuario(tokens.access_token, tokens.refresh_token, tokens.refresh_token_expires_in);
        });
      }).then(function () {
        goToSavedReturnPath();
      }).catch(function (error) {
        sessionStorage.removeItem("ac-oauth-return-path");
        window.alert(error.message || "No se pudo completar el acceso con Routicket.");
      });
    }
  }

  /* Progreso: lecciones + actividades cuentan como pasos. */
  function progreso() { return leer(LS_PROGRESO) || {}; }
  function puntos() { return leer(LS_PUNTOS) || {}; }
  function contarHechas(curso) {
    var p = progreso();
    var n = 0;
    for (var k in p) { if (p[k] && k.indexOf(curso + "-") === 0) n++; }
    return n;
  }
  function contarActividadesHechas(curso) {
    var p = progreso();
    var n = 0;
    for (var k in p) { if (p[k] && k.indexOf(curso + "-act-") === 0) n++; }
    return n;
  }
  function puntosDe(curso) { return (puntos()[curso] || 0); }

  function mostrarPuntosGanados(cantidad, motivo) {
    var toast = document.getElementById("ac-points-earned");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "ac-points-earned";
      toast.className = "ac-points-earned";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = "+" + cantidad + " puntos · " + motivo;
    toast.classList.remove("visible");
    void toast.offsetWidth;
    toast.classList.add("visible");
    if (toast._acTimer) window.clearTimeout(toast._acTimer);
    toast._acTimer = window.setTimeout(function () { toast.classList.remove("visible"); }, 2100);
  }

  function setLastStep(course, anchor) {
    if (!course || !anchor) return;
    var step = { course: course, anchor: anchor, updatedAt: Date.now() };
    guardar(LS_LAST_STEP, step);
    history.replaceState(null, "", location.pathname + location.search + "#" + encodeURIComponent(anchor));
  }

  /* Bloqueo secuencial: una lección solo se abre si todas las anteriores
     están terminadas. La primera lección siempre se puede abrir y las ya
     terminadas se pueden repasar. Es un bloqueo de experiencia (el texto
     sigue en el HTML); no es un bloqueo de pago. */
  function idsLecciones() {
    var ids = [];
    document.querySelectorAll(".camino details[data-leccion]").forEach(function (d) { ids.push(d.getAttribute("data-leccion")); });
    return ids;
  }
  function leccionBloqueada(id) {
    var ids = idsLecciones();
    var i = ids.indexOf(id);
    if (i < 0) return false;
    var p = progreso();
    if (p[id]) return false;
    for (var j = 0; j < i; j++) { if (!p[ids[j]]) return true; }
    return false;
  }
  function mostrarAvisoBloqueo() {
    var aviso = document.getElementById("ac-aviso-bloqueo");
    if (!aviso) {
      aviso = document.createElement("p");
      aviso.id = "ac-aviso-bloqueo";
      aviso.className = "ac-aviso-bloqueo";
      aviso.setAttribute("role", "status");
      var camino = document.querySelector(".camino");
      if (!camino || !camino.parentNode) return;
      camino.parentNode.insertBefore(aviso, camino);
    }
    aviso.textContent = "Primero termina la lección anterior para abrir esta.";
    aviso.hidden = false;
    if (aviso._acTimer) window.clearTimeout(aviso._acTimer);
    aviso._acTimer = window.setTimeout(function () { aviso.hidden = true; }, 5000);
  }

  /* Barra del curso + botones "Marcar como terminada". */
  var barra = document.getElementById("progreso-curso");
  var cursoActual = barra ? barra.getAttribute("data-curso") : null;
  var totalActual = barra ? (parseInt(barra.getAttribute("data-total"), 10) || 0) : 0;
  function pintarBarraCurso() {
    if (!barra) return;
    var n = contarHechas(cursoActual);
    var pct = calcularPorcentaje(n, totalActual);
    var relleno = barra.querySelector(".relleno");
    var texto = barra.querySelector(".progreso-texto");
    if (relleno) relleno.style.width = pct + "%";
    if (texto) texto.textContent = n + " de " + totalActual + " pasos terminados (" + pct + "%) · " + puntosDe(cursoActual) + " puntos";
  }
  function pintarBoton(b) {
    var hecho = !!progreso()[b.getAttribute("data-leccion")];
    b.textContent = hecho ? "\u2713 Terminada" : "Marcar como terminada";
    b.classList.toggle("hecha", hecho);
    b.disabled = hecho;
    var des = b.parentNode ? b.parentNode.querySelector('.btn-desmarcar[data-leccion="' + b.getAttribute("data-leccion") + '"]') : null;
    if (des) des.hidden = !hecho;
  }
  function avanzarALeccionSiguiente(idActual) {
    var detalles = Array.from(document.querySelectorAll(".camino details[data-leccion]"));
    var idx = -1;
    detalles.forEach(function (d, i) { if (d.getAttribute("data-leccion") === idActual) idx = i; });
    var siguiente = idx >= 0 ? detalles[idx + 1] : null;
    if (siguiente) {
      siguiente.open = true;
      setLastStep(cursoActual, siguiente.id);
      window.setTimeout(function () { siguiente.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
    } else {
      var acts = document.getElementById("actividades");
      if (acts) window.setTimeout(function () { acts.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
    }
  }
  if (barra) {
    document.querySelectorAll(".camino details[data-leccion]").forEach(function (detail) {
      var key = detail.getAttribute("data-leccion");
      detail.id = "leccion-" + key;
      detail.addEventListener("toggle", function () {
        if (!detail.open) return;
        if (leccionBloqueada(key)) { detail.open = false; mostrarAvisoBloqueo(); return; }
        setLastStep(cursoActual, detail.id);
      });
      var summary = detail.querySelector("summary");
      if (summary) summary.addEventListener("click", function (e) {
        if (!detail.open && leccionBloqueada(key)) { e.preventDefault(); mostrarAvisoBloqueo(); }
      });
    });
    document.querySelectorAll(".btn-leccion").forEach(function (b) {
      var idBtn = b.getAttribute("data-leccion");
      var des = document.createElement("button");
      des.type = "button";
      des.className = "btn-desmarcar";
      des.setAttribute("data-leccion", idBtn);
      des.textContent = "Desmarcar";
      des.title = "Quitar la marca de terminada de esta lección";
      des.hidden = true;
      des.addEventListener("click", function () {
        var p = progreso();
        delete p[idBtn];
        guardar(LS_PROGRESO, p);
        pintarBoton(b);
        pintarBarraCurso();
        pintarCamino();
      });
      if (b.parentNode) b.parentNode.insertBefore(des, b.nextSibling);
      pintarBoton(b);
      b.addEventListener("click", function () {
        var p = progreso();
        var id = b.getAttribute("data-leccion");
        if (p[id]) return;
        p[id] = true;
        guardar(LS_PROGRESO, p);
        var lessonRewards = leer(LS_LECCION_RECOMPENSAS) || {};
        if (!lessonRewards[id]) {
          lessonRewards[id] = Date.now();
          guardar(LS_LECCION_RECOMPENSAS, lessonRewards);
          var lessonPoints = puntos();
          lessonPoints[cursoActual] = (Number(lessonPoints[cursoActual]) || 0) + PUNTOS_POR_LECCION;
          guardar(LS_PUNTOS, lessonPoints);
          mostrarPuntosGanados(PUNTOS_POR_LECCION, "Lección terminada");
        }
        setLastStep(cursoActual, "leccion-" + id);
        pintarBoton(b);
        pintarBarraCurso();
        pintarCamino();
        avanzarALeccionSiguiente(id);
      });
    });
    pintarBarraCurso();
  }

  /* Mini progreso en las tarjetas del índice. */
  document.querySelectorAll(".mini-progreso").forEach(function (el) {
    var c = el.getAttribute("data-curso");
    var t = parseInt(el.getAttribute("data-total"), 10) || 0;
    var n = contarHechas(c);
    var pct = calcularPorcentaje(n, t);
    var r = el.querySelector(".mini-relleno");
    if (r) r.style.width = pct + "%";
    var tx = el.parentElement.querySelector(".mini-texto");
    if (tx) {
      tx.textContent = n > 0
        ? ("Tu avance: " + n + " de " + t + " pasos (" + pct + "%)")
        : "Aún no empezado";
    }
  });

  /* Camino de lecciones: hecha / actual / bloqueada. La bloqueada no se
     puede abrir hasta terminar las anteriores (bloqueo de experiencia:
     el texto sigue en el HTML; no es un bloqueo de pago). */
  function pintarCamino() {
    var pasos = document.querySelectorAll(".camino details");
    if (!pasos.length) return;
    var p = progreso();
    var ids = [];
    pasos.forEach(function (d) { ids.push(d.getAttribute("data-leccion")); });
    var primero = -1;
    for (var i = 0; i < ids.length; i++) { if (!p[ids[i]]) { primero = i; break; } }
    pasos.forEach(function (d, i) {
      var icono = d.querySelector(".nodo i");
      var hecho = !!p[ids[i]];
      var estado = hecho ? "hecha" : (i === primero ? "actual" : "bloqueada");
      d.classList.remove("hecha", "actual", "bloqueada");
      d.classList.add(estado);
      var sum = d.querySelector("summary");
      if (sum) {
        if (estado === "bloqueada") { sum.setAttribute("aria-disabled", "true"); sum.title = "Bloqueada: termina primero la lección anterior."; }
        else { sum.removeAttribute("aria-disabled"); sum.removeAttribute("title"); }
      }
      if (icono) icono.className = estado === "hecha" ? "fa-solid fa-check" : (estado === "actual" ? "fa-solid fa-play" : "fa-solid fa-lock");
    });
  }
  pintarCamino();

  /* Actividades estilo Duolingo. */
  var contAct = document.getElementById("actividades");
  var datosActEl = document.getElementById("datos-actividades");
  if (contAct && datosActEl) {
    var slugAct = contAct.getAttribute("data-curso");
    var acts = [];
    try { acts = JSON.parse(datosActEl.textContent); } catch (e) { acts = []; }
    var racha = 0;
    var primerIntento = {};
    var puntosEl = document.getElementById("puntos-curso");
    var rachaEl = document.getElementById("racha-curso");
    var hechosActEl = document.getElementById("hechos-actividades");
    function pintarPuntos() {
      if (puntosEl) puntosEl.textContent = puntosDe(slugAct) + " puntos";
      if (rachaEl) rachaEl.textContent = "Racha: " + racha;
      if (hechosActEl) hechosActEl.textContent = contarActividadesHechas(slugAct) + " de " + acts.length + " actividades";
    }
    function completarActividad(id, aciertoPrimerIntento) {
      var p = progreso();
      var clave = slugAct + "-act-" + id;
      var nuevo = !p[clave];
      if (nuevo) {
        p[clave] = true;
        guardar(LS_PROGRESO, p);
        var pts = puntos();
        pts[slugAct] = (pts[slugAct] || 0) + PUNTOS_POR_ACTIVIDAD;
        guardar(LS_PUNTOS, pts);
        mostrarPuntosGanados(PUNTOS_POR_ACTIVIDAD, "Actividad completada");
      }
      setLastStep(slugAct, "act-" + id);
      if (aciertoPrimerIntento) { racha += 1; } else { racha = 0; }
      pintarPuntos();
      pintarBarraCurso();
      return nuevo;
    }
    function registrarEvaluacion(id, correcta) {
      var all = leer(LS_EXAMS) || [];
      if (!Array.isArray(all)) all = [];
      var item = all.find(function (entry) { return entry.course === slugAct && entry.activity === id; });
      if (!item) { item = { course: slugAct, activity: id, attempts: 0, completed: false, firstTry: false }; all.push(item); }
      item.attempts = Math.min(1000, (Number(item.attempts) || 0) + 1);
      if (correcta) { item.firstTry = item.attempts === 1; item.completed = true; }
      item.updatedAt = Date.now();
      guardar(LS_EXAMS, all.slice(-300));
    }
    function feedback(card, bien, titulo, explicacion) {
      var f = card.querySelector(".feedback");
      if (!f) return;
      registrarEvaluacion(card.id.replace(/^act-/, ""), bien);
      f.className = "feedback " + (bien ? "bien" : "mal");
      f.textContent = titulo;
      if (explicacion) {
        var e = document.createElement("span");
        e.className = "explicacion";
        e.textContent = explicacion;
        f.appendChild(e);
      }
    }
    function crearTarjeta(act) {
      var card = document.createElement("div");
      card.className = "actividad";
      card.id = "act-" + act.id;
      var tipoNombres = { opcion: "Opción múltiple", vf: "Verdadero o falso", completar: "Completa la palabra", ordenar: "Ordena los pasos", relacionar: "Relaciona" };
      var tipoIconos = { opcion: "fa-list-check", vf: "fa-circle-check", completar: "fa-pen", ordenar: "fa-list-ol", relacionar: "fa-link" };
      var tipo = document.createElement("span");
      tipo.className = "tipo";
      var icono = document.createElement("i");
      icono.className = "fa-solid " + (tipoIconos[act.tipo] || "fa-question");
      tipo.appendChild(icono);
      tipo.appendChild(document.createTextNode(" " + (tipoNombres[act.tipo] || act.tipo)));
      card.appendChild(tipo);
      /* Nivel de la actividad (solo si el dato lo trae): Básico,
         Intermedio, Avanzado o Reto. Las actividades viejas, sin nivel,
         no muestran chip. */
      var nivelNombres = { basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado", reto: "Reto" };
      if (act.nivel && nivelNombres[act.nivel]) {
        var chipNivel = document.createElement("span");
        chipNivel.className = "nivel nivel-" + act.nivel;
        chipNivel.textContent = nivelNombres[act.nivel];
        card.appendChild(chipNivel);
      }
      var h = document.createElement("h3");
      h.textContent = act.pregunta;
      card.appendChild(h);
      var fb = document.createElement("div");
      fb.className = "feedback";
      if (act.tipo === "opcion" || act.tipo === "vf") {
        var textos = act.tipo === "opcion" ? act.opciones : ["Verdadero", "Falso"];
        var correcta = act.tipo === "opcion" ? act.correcta : (act.correcta ? 0 : 1);
        /* La correcta se mezcla en cada carga: no siempre es la primera. */
        var opciones = ordenOpciones(textos, correcta);
        var caja = document.createElement("div");
        caja.className = "opciones";
        var botones = [];
        opciones.forEach(function (op) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = op.texto;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            if (op.correcta) {
              b.classList.add("bien");
              botones.forEach(function (x) { x.disabled = true; });
              var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
              card.classList.add("completada");
              feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
            } else {
              primerIntento[act.id] = false;
              b.classList.add("mal");
              b.disabled = true;
              feedback(card, false, "No es esa. Inténtalo de nuevo.", null);
            }
          });
          botones.push(b);
          caja.appendChild(b);
        });
        card.appendChild(caja);
      } else if (act.tipo === "completar") {
        var partes = act.pregunta.split("___");
        var frase = document.createElement("p");
        frase.appendChild(document.createTextNode(partes[0] || ""));
        var hueco = document.createElement("span");
        hueco.className = "hueco";
        hueco.textContent = "___";
        frase.appendChild(hueco);
        frase.appendChild(document.createTextNode(partes[1] || ""));
        card.appendChild(frase);
        var cajaC = document.createElement("div");
        cajaC.className = "opciones";
        var botonesC = [];
        /* La palabra correcta también se mezcla en cada carga. */
        var opcionesC = ordenOpciones(act.opciones, act.correcta);
        opcionesC.forEach(function (op) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = op.texto;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            if (op.correcta) {
              hueco.textContent = op.texto;
              b.classList.add("bien");
              botonesC.forEach(function (x) { x.disabled = true; });
              var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
              card.classList.add("completada");
              feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
            } else {
              primerIntento[act.id] = false;
              b.classList.add("mal");
              b.disabled = true;
              feedback(card, false, "Esa palabra no encaja. Prueba otra.", null);
            }
          });
          botonesC.push(b);
          cajaC.appendChild(b);
        });
        card.appendChild(cajaC);
      } else if (act.tipo === "ordenar") {
        var orden = mezclar(act.pasos);
        var respuesta = [];
        var area = document.createElement("div");
        area.className = "pasos-respuesta";
        area.textContent = "Toca los pasos en el orden correcto:";
        var pool = document.createElement("div");
        pool.className = "opciones";
        orden.forEach(function (paso) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "btn-actividad";
          b.textContent = paso;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            b.disabled = true;
            respuesta.push(paso);
            var s = document.createElement("span");
            s.className = "paso";
            s.textContent = respuesta.length + ". " + paso;
            area.appendChild(s);
          });
          pool.appendChild(b);
        });
        card.appendChild(pool);
        card.appendChild(area);
        var btnQuitar = document.createElement("button");
        btnQuitar.type = "button";
        btnQuitar.className = "btn-actividad";
        btnQuitar.textContent = "Quitar último";
        btnQuitar.addEventListener("click", function () {
          var ultimo = respuesta.pop();
          if (ultimo === undefined) return;
          var hijos = area.querySelectorAll(".paso");
          if (hijos.length) area.removeChild(hijos[hijos.length - 1]);
          pool.querySelectorAll("button").forEach(function (b) {
            if (b.textContent === ultimo && b.disabled) b.disabled = false;
          });
        });
        card.appendChild(btnQuitar);
        var btnComprobar = document.createElement("button");
        btnComprobar.type = "button";
        btnComprobar.className = "btn-actividad";
        btnComprobar.textContent = "Comprobar orden";
        btnComprobar.addEventListener("click", function () {
          if (respuesta.length !== act.pasos.length) {
            feedback(card, false, "Toca todos los pasos en orden y luego comprueba.", null);
            return;
          }
          if (verificarOrden(respuesta, act.pasos)) {
            var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
            card.classList.add("completada");
            feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
          } else {
            primerIntento[act.id] = false;
            feedback(card, false, "Ese no es el orden. El orden correcto es: " + act.pasos.join(" → "), act.explicacion);
            respuesta = [];
            var hijos2 = area.querySelectorAll(".paso");
            for (var i = hijos2.length - 1; i >= 0; i--) area.removeChild(hijos2[i]);
            pool.querySelectorAll("button").forEach(function (b) { b.disabled = false; });
          }
        });
        card.appendChild(btnComprobar);
      } else if (act.tipo === "relacionar") {
        var terminos = act.pares.map(function (p) { return p[0]; });
        var significados = mezclar(act.pares.map(function (p) { return p[1]; }));
        var pares = document.createElement("div");
        pares.className = "pares";
        var colT = document.createElement("div");
        colT.className = "opciones";
        var colS = document.createElement("div");
        colS.className = "opciones";
        var selT = null, selS = null, hechosPares = 0;
        function botonPar(texto, lado) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = texto;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            if (lado === "t") { if (selT) selT.classList.remove("sel"); selT = b; b.classList.add("sel"); }
            else { if (selS) selS.classList.remove("sel"); selS = b; b.classList.add("sel"); }
            if (selT && selS) {
              var esPar = false;
              for (var i = 0; i < act.pares.length; i++) {
                if (act.pares[i][0] === selT.textContent && act.pares[i][1] === selS.textContent) esPar = true;
              }
              if (esPar) {
                selT.classList.remove("sel"); selS.classList.remove("sel");
                selT.classList.add("bien"); selS.classList.add("bien");
                selT.disabled = true; selS.disabled = true;
                selT = null; selS = null;
                hechosPares++;
                if (hechosPares === act.pares.length) {
                  var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
                  card.classList.add("completada");
                  feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
                }
              } else {
                primerIntento[act.id] = false;
                var bt = selT, bs = selS;
                bt.classList.add("mal"); bs.classList.add("mal");
                selT = null; selS = null;
                setTimeout(function () { bt.classList.remove("mal"); bs.classList.remove("mal"); }, 600);
                feedback(card, false, "Esa pareja no va junta. Prueba otra combinación.", null);
              }
            }
          });
          return b;
        }
        terminos.forEach(function (t) { colT.appendChild(botonPar(t, "t")); });
        significados.forEach(function (s) { colS.appendChild(botonPar(s, "s")); });
        pares.appendChild(colT);
        pares.appendChild(colS);
        card.appendChild(pares);
      }
      card.appendChild(fb);
      if (progreso()[slugAct + "-act-" + act.id]) card.classList.add("completada");
      card.addEventListener("focusin", function () { setLastStep(slugAct, card.id); });
      card.addEventListener("click", function () { setLastStep(slugAct, card.id); }, { once: true });
      return card;
    }
    acts.forEach(function (act) { contAct.appendChild(crearTarjeta(act)); });
    function openResumeTarget() {
      var anchor = decodeURIComponent(location.hash.slice(1));
      if (!anchor) return;
      var target = document.getElementById(anchor);
      if (target && target.tagName.toLowerCase() === "details") {
        var clave = target.getAttribute("data-leccion");
        if (clave && leccionBloqueada(clave)) {
          var p0 = progreso();
          var candidato = null;
          document.querySelectorAll(".camino details[data-leccion]").forEach(function (d) {
            if (!candidato && !p0[d.getAttribute("data-leccion")]) candidato = d;
          });
          target = candidato;
        }
        if (target) target.open = true;
      }
      if (target) window.setTimeout(function () { target.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80);
    }
    openResumeTarget();
    pintarPuntos();
  }

  /* Copiar al portapapeles (API moderna con alternativa). */
  function copiarTexto(texto, boton) {
    function listo() {
      var original = boton.innerHTML;
      boton.innerHTML = '<i class="fa-solid fa-check"></i> ¡Copiado!';
      boton.classList.add("copiado");
      setTimeout(function () { boton.innerHTML = original; boton.classList.remove("copiado"); }, 2000);
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = texto;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      listo();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(listo, fallback);
    } else { fallback(); }
  }
  document.querySelectorAll("[data-copy-url]").forEach(function (b) {
    b.addEventListener("click", function () { copiarTexto(b.getAttribute("data-copy-url"), b); });
  });
  document.querySelectorAll("[data-copy-text]").forEach(function (b) {
    b.addEventListener("click", function () { copiarTexto(b.getAttribute("data-copy-text"), b); });
  });
  var btnCopiarCurso = document.getElementById("btn-copiar-curso");
  if (btnCopiarCurso) {
    btnCopiarCurso.addEventListener("click", function () {
      var titulo = "";
      var h1 = document.querySelector("h1");
      if (h1) titulo = h1.textContent;
      var partes = [];
      document.querySelectorAll(".leccion-texto").forEach(function (el) {
        partes.push(el.innerText || el.textContent);
      });
      copiarTexto(titulo + "\n\n" + partes.join("\n\n"), btnCopiarCurso);
    });
  }

  /* Avance general (sidebar) y página Mi progreso. */
  var datosCursosEl = document.getElementById("datos-cursos");
  if (datosCursosEl) {
    var dc = [];
    try { dc = JSON.parse(datosCursosEl.textContent); } catch (e) { dc = []; }
    var tot = 0, hec = 0, ptsTot = 0;
    dc.forEach(function (c) { tot += c.total; hec += contarHechas(c.slug); ptsTot += puntosDe(c.slug); });
    var sb = document.getElementById("progreso-general");
    if (sb) {
      var pctG = calcularPorcentaje(hec, tot);
      var rG = sb.querySelector(".relleno");
      if (rG) rG.style.width = pctG + "%";
      var tG = sb.querySelector(".progreso-texto");
      if (tG) tG.textContent = hec + " de " + tot + " pasos (" + pctG + "%) · " + ptsTot + " puntos";
    }
    var pg = document.getElementById("pagina-progreso");
    if (pg) {
      var resumen = document.getElementById("resumen-progreso");
      if (resumen) resumen.textContent = "Llevas " + hec + " de " + tot + " pasos en " + dc.length + " cursos (" + calcularPorcentaje(hec, tot) + "%) y " + ptsTot + " puntos.";
      var lista = document.getElementById("lista-progreso");
      if (lista) {
        dc.forEach(function (c) {
          var n = contarHechas(c.slug);
          var pctC = calcularPorcentaje(n, c.total);
          var fila = document.createElement("div");
          fila.className = "fila-progreso";
          var a = document.createElement("a");
          a.href = c.slug;
          a.textContent = c.titulo;
          fila.appendChild(a);
          var bar = document.createElement("div");
          bar.className = "barra";
          var rel = document.createElement("div");
          rel.className = "relleno";
          rel.style.width = pctC + "%";
          bar.appendChild(rel);
          fila.appendChild(bar);
          var pc = document.createElement("span");
          pc.className = "pct";
          pc.textContent = pctC + "%";
          fila.appendChild(pc);
          lista.appendChild(fila);
        });
      }
    }
  }

  /* Barra inferior / sidebar: marca la sección activa. */
  var ruta = "";
  if (window.location && window.location.pathname) ruta = window.location.pathname;
  var hash = "";
  if (window.location && window.location.hash) hash = window.location.hash;
  var pagina = "cursos";
  if (ruta.indexOf("estudio") !== -1) pagina = "estudio";
  else if (ruta.indexOf("progreso") !== -1) pagina = "progreso";
  else if (ruta.indexOf("mis-compras") !== -1) pagina = "compras";
  else if (ruta.indexOf("index.html") !== -1 || ruta === "/" || ruta === "") pagina = (hash === "#lo-nuevo" ? "blog" : "inicio");
  document.querySelectorAll("[data-nav]").forEach(function (a) {
    if (a.getAttribute("data-nav") === pagina) a.classList.add("activo");
  });

  /* Sidebar: acordeón de categorías. */
  document.querySelectorAll(".cat-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var cat = btn.parentElement;
      var lista = cat.querySelector(".cat-cursos");
      var abierta = cat.classList.toggle("abierta");
      btn.setAttribute("aria-expanded", abierta ? "true" : "false");
      if (lista) lista.hidden = !abierta;
    });
  });
})();
}
/* CAMPUS_LOADER */

/* Carga la capa común del campus en portada, progreso y páginas de curso. */
if (typeof document !== "undefined" && !document.querySelector("[data-ac-campus-loader]")) {
  var campusScript = document.createElement("script");
  campusScript.src = "/campus.js?v=20261208-1";
  campusScript.setAttribute("data-ac-campus-loader", "true");
  document.head.appendChild(campusScript);
}
 + (stats.promoCents / 100).toFixed(2) + '</strong><span>Crédito para cursos · MXN</span></div></div>' +
        '<div class="ac-profile-progress"><span style="width:' + stats.percent + '%"></span></div>' +
        '<label class="ac-presence-setting"><input id="ac-profile-online" type="checkbox" ' + (online ? "checked" : "") + '><span><strong>Aparecer en línea en el chat</strong><small>Desactivado por defecto. Puedes cambiarlo cuando quieras.</small></span></label>' +
        '<p class="ac-profile-points-note">Cada actividad completada suma 10 puntos de Aula Conjunta. Los puntos son progreso educativo y no equivalen a efectivo ni a saldo retirable de la Wallet.</p>' +
        '<div class="ac-sheet-actions"><a href="/estudio" class="ac-sheet-primary"><i class="fa-solid fa-graduation-cap"></i> Mi estudio</a><button type="button" class="ac-sheet-secondary" id="ac-profile-feedback"><i class="fa-regular fa-comment-dots"></i> Sugerencias o comentarios</button><button type="button" class="ac-sheet-logout" id="ac-profile-logout">Cerrar sesión</button></div>' +
      '</section>';
    overlay.classList.add("is-open");
    document.body.classList.add("ac-native-modal-open");
    overlay.querySelector("[data-sheet-close]").addEventListener("click", closeNativeSheet);
    overlay.addEventListener("click", function (event) { if (event.target === overlay) closeNativeSheet(); }, { once: true });
    overlay.querySelector("#ac-profile-online").addEventListener("change", function () {
      try { if (emailKey) localStorage.setItem(onlineKey, this.checked ? "true" : "false"); } catch (_) {}
      this.closest("label").classList.toggle("is-enabled", this.checked);
    });
    overlay.querySelector("#ac-profile-feedback").addEventListener("click", openFeedbackSheet);
    overlay.querySelector("#ac-profile-logout").addEventListener("click", function () { closeNativeSheet(); if (salir) salir.click(); });
  }

  function escapeFloat(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function closeNativeSheet() {
    var overlay = document.getElementById("ac-profile-sheet");
    if (overlay) overlay.classList.remove("is-open");
    var feedback = document.getElementById("ac-feedback-sheet");
    if (feedback) feedback.classList.remove("is-open");
    document.body.classList.remove("ac-native-modal-open");
  }

  function openFeedbackSheet() {
    closeNativeSheet();
    var user = leer(LS_USUARIO) || {};
    var overlay = document.getElementById("ac-feedback-sheet");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "ac-feedback-sheet";
      overlay.className = "ac-native-overlay";
      document.body.appendChild(overlay);
    }
    overlay.innerHTML =
      '<section class="ac-native-sheet-card ac-feedback-card" role="dialog" aria-modal="true" aria-labelledby="ac-feedback-title">' +
        '<button type="button" class="ac-sheet-close" data-feedback-close aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button>' +
        '<p class="ac-sheet-eyebrow">RTK HELP CENTER</p><h2 id="ac-feedback-title">Cuéntanos qué podemos mejorar</h2><p class="ac-feedback-lead">Tus sugerencias y comentarios llegan al equipo de soporte de Aula Conjunta.</p>' +
        '<form id="ac-feedback-form" class="ac-feedback-form">' +
          '<label>Nombre<input name="name" maxlength="100" required value="' + escapeFloat(user.nombre || "") + '"></label>' +
          '<label>Correo<input name="email" type="email" maxlength="180" required value="' + escapeFloat(user.correo || "") + '"></label>' +
          '<label>Tipo de comentario<select name="category"><option>Sugerencia</option><option>Problema o error</option><option>Contenido de un curso</option><option>Diseño y navegación</option><option>Otro comentario</option></select></label>' +
          '<label>Asunto<input name="subject" maxlength="160" required placeholder="¿Qué te gustaría compartir?"></label>' +
          '<label>Mensaje<textarea name="message" rows="5" minlength="15" maxlength="5000" required placeholder="Cuéntanos con detalle qué funciona o qué podemos mejorar…"></textarea></label>' +
          '<p class="ac-feedback-status" id="ac-feedback-status" role="status" aria-live="polite"></p>' +
          '<button class="ac-sheet-primary" type="submit"><i class="fa-regular fa-paper-plane"></i> Enviar al Help Center</button>' +
        '</form></section>';
    overlay.classList.add("is-open");
    document.body.classList.add("ac-native-modal-open");
    overlay.querySelector("[data-feedback-close]").addEventListener("click", closeNativeSheet);
    overlay.addEventListener("click", function (event) { if (event.target === overlay) closeNativeSheet(); }, { once: true });
    overlay.querySelector("#ac-feedback-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var feedbackForm = event.currentTarget;
      var formData = new FormData(feedbackForm);
      var status = overlay.querySelector("#ac-feedback-status");
      var submit = feedbackForm.querySelector('button[type="submit"]');
      submit.disabled = true;
      status.textContent = "Enviando tu comentario…";
      fetch("https://rtk-help-center.vercel.app/api/tickets", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          project_slug: "aulaconjunta", name: formData.get("name"), email: formData.get("email"),
          phone: "No proporcionado", category: formData.get("category"), subject: formData.get("subject"),
          message: formData.get("message"), source_url: window.location.href,
          source_title: document.title, priority: "normal"
        })
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok || !data.ticket || !data.ticket.ticket_code) throw new Error(data.error || "No se pudo registrar el comentario.");
          status.textContent = "¡Gracias! Tu comentario quedó registrado como " + data.ticket.ticket_code + ".";
          feedbackForm.reset();
          submit.disabled = false;
        });
      }).catch(function (error) {
        status.textContent = error.message || "No se pudo enviar. Inténtalo de nuevo.";
        submit.disabled = false;
      });
    });
  }

  function addLearningRewardsBanner() {
    var hero = document.querySelector("main .hero");
    var banner = document.getElementById("ac-learning-rewards");
    if (!banner) {
      if (!hero || !hero.parentNode) return;
      banner = document.createElement("section");
      banner.id = "ac-learning-rewards";
      banner.className = "ac-learning-rewards";
      hero.insertAdjacentElement("afterend", banner);
    }
    banner.innerHTML = '<div><i class="fa-solid fa-gift"></i><span><strong>$200 MXN de crédito de bienvenida</strong><small>Usa este crédito en cursos piloto elegibles de $10 MXN antes de recurrir a tu Wallet real.</small></span></div><div><i class="fa-solid fa-star"></i><span><strong>Gana 5 puntos por lección y 10 por actividad</strong><small>Estudia cursos gratis, completa lecciones y actividades, y sube de nivel. Son puntos educativos de Aula Conjunta, no efectivo.</small></span></div>';
    document.querySelectorAll("#catalogo .card").forEach(function (card) {
      var chips = card.querySelector(".chips");
      if (!chips || card.querySelector(".ac-course-reward-chip")) return;
      var free = Array.from(chips.querySelectorAll("span")).some(function (span) { return /^Gratis$/i.test(span.textContent.trim()); });
      if (free) {
        var reward = document.createElement("span");
        reward.className = "ac-course-reward-chip";
        reward.textContent = "Gana puntos al estudiar";
        chips.appendChild(reward);
      }
    });
    if (!document.getElementById("ac-learning-rewards-style")) {
      var style = document.createElement("style");
      style.id = "ac-learning-rewards-style";
      style.textContent = ".ac-learning-rewards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:16px 0 22px;padding:15px;border:1px solid #dfe8d2;border-radius:18px;background:linear-gradient(135deg,#f5faed,#fff);color:#14213a}.ac-learning-rewards>div{display:flex;align-items:flex-start;gap:12px;padding:7px}.ac-learning-rewards>div>i{display:grid;place-items:center;width:40px;height:40px;flex:0 0 40px;border-radius:13px;background:#e7f2d7;color:#4c7020;font-size:18px}.ac-learning-rewards span{display:grid;gap:3px}.ac-learning-rewards strong{font-size:14px}.ac-learning-rewards small{font-size:12px;line-height:1.45;color:#59677c}.ac-course-reward-chip{background:#eaf5d9!important;color:#42651a!important;border:1px solid #d7e9bd!important;border-radius:999px!important;padding:4px 10px!important;font-size:11px!important;font-weight:700!important}@media(max-width:640px){.ac-learning-rewards{grid-template-columns:1fr;gap:3px;padding:11px}.ac-learning-rewards>div{padding:5px}}html[data-ac-theme=\"dark\"] .ac-learning-rewards{background:#1f2937;color:#f3f6fa;border-color:#374151}html[data-ac-theme=\"dark\"] .ac-learning-rewards small{color:#c7d0de}";
      document.head.appendChild(style);
    }
  }

  function setupFloatingActions() {
    if (!document.getElementById("ac-native-sheet-style")) {
      var style = document.createElement("style");
      style.id = "ac-native-sheet-style";
      style.textContent =
        ".ac-native-overlay{position:fixed;inset:0;z-index:1300;display:flex;align-items:flex-end;justify-content:center;padding:18px;background:rgba(9,17,32,.52);backdrop-filter:blur(7px);opacity:0;visibility:hidden;transition:opacity .24s,visibility .24s}.ac-native-overlay.is-open{opacity:1;visibility:visible}.ac-native-sheet-card{position:relative;width:min(100%,520px);max-height:min(88vh,780px);overflow:auto;padding:26px;border:1px solid rgba(255,255,255,.55);border-radius:26px 26px 20px 20px;background:#fff;color:#15213a;box-shadow:0 25px 80px rgba(0,0,0,.28);transform:translateY(28px) scale(.985);transition:transform .28s cubic-bezier(.2,.8,.2,1)}.ac-native-overlay.is-open .ac-native-sheet-card{transform:translateY(0) scale(1)}.ac-sheet-close{position:absolute;right:15px;top:14px;width:38px;height:38px;border:0;border-radius:12px;background:#f0f3f7;color:#33415b;font-size:18px;cursor:pointer}.ac-sheet-eyebrow{margin:0 0 5px;color:#6d8d32;font-size:10px;font-weight:800;letter-spacing:.11em}.ac-profile-heading{display:flex;align-items:center;gap:14px;padding:10px 42px 20px 0}.ac-profile-heading>img,.ac-profile-placeholder{width:66px;height:66px;flex:0 0 66px;border-radius:22px;object-fit:cover;background:#eaf3dc}.ac-profile-placeholder{display:grid;place-items:center;color:#5b7a25;font-size:25px}.ac-profile-heading h2{margin:0 0 4px;font-size:21px;line-height:1.2}.ac-profile-heading p:last-child{margin:0;color:#68758a;font-size:13px;overflow-wrap:anywhere}.ac-profile-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}.ac-profile-stats>div{display:grid;gap:4px;min-width:0;padding:13px 10px;border:1px solid #e6ebdf;border-radius:15px;background:#f8faf5}.ac-profile-stats strong{font-size:18px;line-height:1.15;color:#243753;overflow-wrap:anywhere}.ac-profile-stats span{font-size:10px;color:#67758a}.ac-profile-progress{height:8px;margin:13px 0 18px;overflow:hidden;border-radius:9px;background:#e8edf1}.ac-profile-progress span{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#97ca3f,#00a9af);transition:width .4s}.ac-presence-setting{display:flex;align-items:center;gap:11px;padding:14px;border:1px solid #e1e8d9;border-radius:15px;background:#f7faef;cursor:pointer}.ac-presence-setting input{width:20px;height:20px;accent-color:#6d9628;flex:0 0 20px}.ac-presence-setting span{display:grid;gap:3px}.ac-presence-setting strong{font-size:13px}.ac-presence-setting small{font-size:11px;color:#6a768a}.ac-profile-points-note{font-size:11px;line-height:1.45;color:#68758a}.ac-sheet-actions{display:grid;gap:9px;margin-top:15px}.ac-sheet-primary,.ac-sheet-secondary,.ac-sheet-logout{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:46px;padding:11px 14px;border-radius:13px;font:700 13px/1.2 system-ui,sans-serif;text-decoration:none;cursor:pointer}.ac-sheet-primary{border:0;background:#172542;color:#fff}.ac-sheet-secondary{border:1px solid #dce5d4;background:#edf5e3;color:#36531a}.ac-sheet-logout{border:1px solid #e7e9ee;background:#fff;color:#677286}.ac-feedback-lead{margin:0 0 16px;color:#647187;font-size:13px;line-height:1.45}.ac-feedback-form{display:grid;gap:11px}.ac-feedback-form label{display:grid;gap:5px;color:#38465e;font-size:12px;font-weight:700}.ac-feedback-form input,.ac-feedback-form select,.ac-feedback-form textarea{width:100%;min-width:0;padding:11px 12px;border:1px solid #dce3ec;border-radius:11px;background:#fff;color:#1c2940;font:13px system-ui,sans-serif;outline:0}.ac-feedback-form input:focus,.ac-feedback-form select:focus,.ac-feedback-form textarea:focus{border-color:#80a83f;box-shadow:0 0 0 3px #97ca3f25}.ac-feedback-form textarea{resize:vertical}.ac-feedback-status{min-height:18px;margin:0;color:#4b6827;font-size:12px;line-height:1.4}body.ac-native-modal-open{overflow:hidden}@media(min-width:680px){.ac-native-overlay{align-items:center}.ac-native-sheet-card{border-radius:24px}}@media(max-width:430px){.ac-native-sheet-card{padding:22px 18px 18px;border-radius:22px 22px 16px 16px}.ac-profile-stats>div{padding:11px 7px}.ac-profile-stats strong{font-size:16px}}@media(prefers-reduced-motion:reduce){.ac-native-overlay,.ac-native-sheet-card,.ac-profile-progress span{transition:none}}";
      document.head.appendChild(style);
    }
    renderFloatingActions();
    document.addEventListener("keydown", function (event) { if (event.key === "Escape") closeNativeSheet(); });
    document.addEventListener("ac-promo-balance-updated", function () { addLearningRewardsBanner(); });
  }

  setupFloatingActions();
  pintarUsuario();


  function mostrarSesion(user) {
    if (!user || !user.id) return;
    var name = user.nombre || user.usuario || user.email || "usuario";
    var cuentaCambio = activarCuentaPorCorreo(user.email);
    var photo = String(user.foto || user.photo || user.avatar || "");
    if (!/^https:\/\//i.test(photo)) photo = "";
    guardar(LS_USUARIO, { nombre: name, correo: user.email || "", foto: photo, proveedor: "routicket" });
    pintarUsuario();
    /* C4: wallet + pro + sync en paralelo, un solo repintado al final. Los
       cargadores pintan de inicio el estado en caché (o neutro) y devuelven
       su estado final sin pintarlo; aquí se pinta todo junto una sola vez. */
    var walletP = cargarWalletRouticket({ pintarAlFinal: false });
    var proP = cargarProRouticket({ pintarAlFinal: false });
    window.dispatchEvent(new CustomEvent("ac-routicket-session-ready"));
    if (loginLink) { loginLink.hidden = true; loginLink.removeAttribute("aria-busy"); }
    var cloudStatus = document.getElementById("ac-cloud-status");
    if (!cloudStatus && document.getElementById("area-usuario")) {
      cloudStatus = document.createElement("span");
      cloudStatus.id = "ac-cloud-status";
      cloudStatus.className = "ac-cloud-status";
      cloudStatus.setAttribute("role", "status");
      document.getElementById("area-usuario").appendChild(cloudStatus);
    }
    if (cloudStatus) cloudStatus.textContent = "Sincronizando…";
    if (cuentaCambio) {
      if (!goToSavedReturnPath()) window.location.reload();
      return;
    }
    var syncP = queueCloudSync(true);
    Promise.all([walletP, proP, syncP]).then(function (resultados) {
      pintarWalletEstado(resultados[0]);
      pintarProEstado(resultados[1]);
    }).catch(function () {});
  }
  function actualizarNodoWallet(node, label, ariaLabel, title, needsScope, needsLogin) {
    if (!node) return;
    var text = node.querySelector("span");
    if (text && text.textContent !== label) text.textContent = label;
    node.setAttribute("aria-label", ariaLabel);
    node.title = title;
    node.dataset.needsScope = needsScope ? "true" : "false";
    node.dataset.needsLogin = needsLogin ? "true" : "false";
  }
  var WALLET_HIDE_KEY = "ac-wallet-hide-balance";
  function walletBalanceHidden() {
    try { return localStorage.getItem(WALLET_HIDE_KEY) === "true"; } catch (_) { return false; }
  }
  function actualizarWalletVisibilityToggle(toggle) {
    if (!toggle) return;
    var hidden = walletBalanceHidden();
    toggle.innerHTML = '<i class="fa-solid ' + (hidden ? "fa-eye" : "fa-eye-slash") + '" aria-hidden="true"></i>';
    toggle.setAttribute("aria-label", hidden ? "Mostrar saldo de Wallet" : "Ocultar saldo de Wallet");
    toggle.title = hidden ? "Mostrar saldo" : "Ocultar saldo";
    toggle.setAttribute("aria-pressed", hidden ? "true" : "false");
  }
  function mostrarSaldoWalletSidebar(balance) {
    var button = document.getElementById("ac-wallet-sidebar");
    if (!button) return;
    var text = button.querySelector("span");
    var labelSidebar = walletBalanceHidden() ? "Wallet · ••••••" : "Wallet · " + balance;
    if (text && text.textContent !== labelSidebar) text.textContent = labelSidebar;
    button.setAttribute("aria-label", walletBalanceHidden() ? "Saldo de Routicket oculto. Mostrarlo con el botón junto a Wallet." : "Saldo de Routicket: " + balance + ". Solo lectura.");
    button.title = walletBalanceHidden() ? "Saldo oculto" : "Saldo Routicket · solo lectura";
    button.dataset.balance = balance;
    var topbarChip = document.getElementById("ac-wallet-chip");
    if (topbarChip) {
      topbarChip.setAttribute("aria-label", walletBalanceHidden() ? "Saldo de Routicket oculto" : "Saldo de Routicket: " + balance + ". Solo lectura.");
      topbarChip.title = walletBalanceHidden() ? "Saldo oculto" : "Saldo Routicket · solo lectura";
    }
  }
  function crearWalletSidebar() {
    var nav = document.querySelector(".sidebar nav");
    if (!nav) return null;
    var button = document.getElementById("ac-wallet-sidebar");
    if (!button) {
      var wallet = document.createElement("div");
      wallet.className = "ac-wallet-sidebar-wrap";
      button = document.createElement("button");
      button.id = "ac-wallet-sidebar";
      button.className = "ac-wallet-sidebar";
      button.type = "button";
      button.innerHTML = '<i class="fa-solid fa-wallet" aria-hidden="true"></i><span>Wallet Routicket</span>';
      button.addEventListener("click", function () {
        if (button.dataset.needsScope === "true" || button.dataset.needsLogin === "true") {
          window.startRouticketLogin().catch(function () { window.alert("No se pudo conectar con Routicket. Inténtalo otra vez."); });
        } else {
          window.location.assign("https://routicket.com/plugins/bank2/user/fondos.php");
        }
      });
      var toggle = document.createElement("button");
      toggle.id = "ac-wallet-visibility";
      toggle.className = "ac-wallet-visibility";
      toggle.type = "button";
      toggle.addEventListener("click", function () {
        try { localStorage.setItem(WALLET_HIDE_KEY, walletBalanceHidden() ? "false" : "true"); } catch (_) {}
        actualizarWalletVisibilityToggle(toggle);
        if (button.dataset.balance) mostrarSaldoWalletSidebar(button.dataset.balance);
      });
      actualizarWalletVisibilityToggle(toggle);
      wallet.append(button, toggle);
      var brand = document.querySelector(".sidebar > .brand");
      if (brand && brand.nextSibling) brand.parentNode.insertBefore(wallet, brand.nextSibling);
      else nav.parentNode.insertBefore(wallet, nav);
    }
    return button;
  }
  /* C4: pinta el chip de Wallet (topbar + sidebar) desde un estado. Solo
     escribe en el DOM si el texto cambió, para no repintar por oleadas. */
  function pintarWalletEstado(estado) {
    if (!estado) return;
    var chip = document.getElementById("ac-wallet-chip");
    var sidebarChip = document.getElementById("ac-wallet-sidebar");
    var html = '<i class="fa-solid ' + estado.icon + '" aria-hidden="true"></i><span>' + estado.label + "</span>";
    [chip, sidebarChip].forEach(function (node) {
      pintarNodoSiCambia(node, html, estado.aria, estado.title);
      actualizarNodoWallet(node, estado.label, estado.aria, estado.title, estado.needsScope, estado.needsLogin);
    });
    if (estado.balance) mostrarSaldoWalletSidebar(estado.balance);
  }
  function cargarWalletRouticket(opciones) {
    var pintarAlFinal = !(opciones && opciones.pintarAlFinal === false);
    var area = document.getElementById("area-usuario");
    var sidebarChip = crearWalletSidebar();
    if (!area && !sidebarChip) return Promise.resolve(null);
    var chip = document.getElementById("ac-wallet-chip");
    if (area && !chip) {
      chip = document.createElement("button");
      chip.id = "ac-wallet-chip";
      chip.className = "ac-wallet-chip";
      chip.type = "button";
      chip.setAttribute("aria-live", "polite");
      chip.addEventListener("click", function () {
        if (chip.dataset.needsScope === "true" || chip.dataset.needsLogin === "true") window.startRouticketLogin().catch(function () {
          window.alert("No se pudo actualizar el permiso de Wallet. Inténtalo otra vez.");
        });
        else window.location.assign("https://routicket.com/plugins/bank2/user/fondos.php");
      });
      area.appendChild(chip);
    }
    /* Estado inicial: el último conocido en caché, o neutro estable ("Wallet",
       sin "consultando"). El texto final solo cambia si el fetch responde
       con un valor distinto al guardado. */
    var walletCache = leerCacheJSON(LS_WALLET_CACHE);
    var estadoInicialWallet = walletCache || { icon: "fa-wallet", label: "Wallet", aria: "Wallet de Routicket", title: "Wallet de Routicket", needsScope: false, needsLogin: false, balance: null };
    pintarWalletEstado(estadoInicialWallet);
    var tokens;
    try { tokens = JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { tokens = {}; }
    if (!tokens.access_token) {
      var estadoSinSesion = { icon: "fa-link", label: "Conectar Wallet", aria: "Conectar Routicket para consultar tu Wallet", title: "Conectar Routicket para consultar tu Wallet", needsScope: false, needsLogin: true, balance: null };
      guardarCacheJSONSiCambia(LS_WALLET_CACHE, estadoSinSesion);
      if (pintarAlFinal) pintarWalletEstado(estadoSinSesion);
      return Promise.resolve(estadoSinSesion);
    }
    return fetch("/api/aula-conjunta?action=wallet", {
      headers: { Authorization: "Bearer " + tokens.access_token, Accept: "application/json" }, cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        var estado;
        if (response.status === 403 && data.error === "wallet_scope_required") {
          estado = { icon: "fa-link", label: "Autorizar Wallet", aria: "Autorizar consulta de Wallet", title: "Autorizar Wallet", needsScope: true, needsLogin: false, balance: null };
        } else if (response.status === 401) {
          estado = { icon: "fa-link", label: "Conectar Wallet", aria: "Conectar Routicket para consultar tu Wallet", title: "La sesión venció. Vuelve a conectar Wallet.", needsScope: false, needsLogin: true, balance: null };
        } else if (!response.ok || !data.ok) {
          throw new Error("wallet_unavailable");
        } else {
          var balance = new Intl.NumberFormat("es-MX", { style: "currency", currency: data.currency || "MXN" }).format(data.balance);
          estado = { icon: "fa-wallet", label: "Wallet · " + balance, aria: "Saldo de Routicket: " + balance + ". Solo lectura.", title: "Saldo Routicket · solo lectura", needsScope: false, needsLogin: false, balance: balance };
        }
        guardarCacheJSONSiCambia(LS_WALLET_CACHE, estado);
        if (pintarAlFinal) pintarWalletEstado(estado);
        return estado;
      });
    }).catch(function () {
      var estadoError = { icon: "fa-wallet", label: "Wallet Routicket", aria: "Wallet Routicket no disponible", title: "No se pudo consultar el saldo. Intenta de nuevo más tarde.", needsScope: false, needsLogin: false, balance: null };
      if (pintarAlFinal) pintarWalletEstado(estadoError);
      return estadoError;
    });
  }
  cargarWalletRouticket();
  var PILOT_COURSES = {
    "de-cero-a-vender": "De cero a vender con tu negocio",
    "muse-de-0-a-100": "Tu asistente de IA de 0 a 100",
    "automatizacion-con-muse": "Automatización con tu asistente de IA",
    "marketing-redes-sociales": "Marketing en redes sociales",
    "campanas-publicitarias": "Campañas publicitarias",
    "ventas-whatsapp-marketplace": "Ventas por WhatsApp y compraventa",
    "routicket-para-negocios": "Negocios locales: menús, reservas y mapa",
    "contabilidad-basica": "Contabilidad básica para empezar un negocio",
    "excel-desde-cero": "Excel desde cero",
    "integraciones-mercado-pago-libre": "Integraciones con Mercado Pago y Mercado Libre"
  };
  function currentTokens() {
    try { return JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { return {}; }
  }
  function purchaseRequestKey(slug) {
    var keyName = "ac-course-purchase-key-" + slug;
    var value = sessionStorage.getItem(keyName);
    if (!value) {
      value = window.crypto && crypto.randomUUID ? crypto.randomUUID() : (String(Date.now()) + Math.random().toString(36).slice(2));
      value = value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 80);
      sessionStorage.setItem(keyName, value);
    }
    return value;
  }
  function purchaseNote(button, message, kind) {
    var parent = button && button.parentElement;
    if (!parent) return;
    var note = parent.querySelector(".ac-buy-note");
    if (!note) {
      note = document.createElement("small");
      note.className = "ac-buy-note";
      parent.appendChild(note);
    }
    note.textContent = message;
    note.dataset.state = kind || "";
  }
  function setPurchaseButton(button, label, state, disabled) {
    button.textContent = label;
    button.dataset.accessState = state;
    button.disabled = Boolean(disabled);
    button.setAttribute("aria-label", label + " · " + (PILOT_COURSES[button.dataset.courseSlug] || "curso"));
  }
  function ensurePurchaseButton(slug) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "btn ac-buy-button";
    button.dataset.courseSlug = slug;
    setPurchaseButton(button, "Comprar · $10 MXN", "unverified", false);
    button.addEventListener("click", function () { iniciarCompraCurso(button); });
    return button;
  }
  function ensurePurchaseHistory() {
    var panel = document.getElementById("ac-purchase-history");
    if (panel) return panel;
    var catalog = document.getElementById("catalogo");
    if (!catalog || !catalog.hasAttribute("data-historial-compras")) return null;
    panel = document.createElement("section");
    panel.id = "ac-purchase-history";
    panel.className = "ac-purchase-history";
    panel.setAttribute("aria-labelledby", "ac-purchase-history-title");
    var heading = document.createElement("h2");
    heading.id = "ac-purchase-history-title";
    heading.textContent = "Mis compras";
    var content = document.createElement("div");
    content.className = "ac-purchase-history-list";
    content.setAttribute("aria-live", "polite");
    var message = document.createElement("p");
    message.className = "ac-purchase-history-message";
    message.textContent = "Conecta tu cuenta Routicket para consultar tus cursos comprados.";
    panel.append(heading, content, message);
    var priceNote = catalog.querySelector(".ac-price-note");
    if (priceNote && priceNote.nextSibling) catalog.insertBefore(panel, priceNote.nextSibling);
    else catalog.insertBefore(panel, catalog.firstChild);
    return panel;
  }
  function renderPurchaseHistory(history) {
    var panel = ensurePurchaseHistory();
    if (!panel) return;
    var list = panel.querySelector(".ac-purchase-history-list");
    var message = panel.querySelector(".ac-purchase-history-message");
    list.replaceChildren();
    if (!Array.isArray(history) || !history.length) {
      message.textContent = "Aún no hay cursos comprados en esta cuenta.";
      return;
    }
    message.textContent = "Acceso permanente · pagos verificados en Wallet Routicket.";
    history.forEach(function (purchase) {
      if (!purchase || !PILOT_COURSES[purchase.courseSlug]) return;
      var row = document.createElement("article");
      row.className = "ac-purchase-history-item";
      var details = document.createElement("div");
      var title = document.createElement("strong");
      title.textContent = purchase.title || PILOT_COURSES[purchase.courseSlug];
      details.appendChild(title);
      var meta = document.createElement("small");
      var purchasedDate = purchase.purchasedAt ? new Date(purchase.purchasedAt) : null;
      var dateLabel = purchasedDate && !Number.isNaN(purchasedDate.getTime())
        ? new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" }).format(purchasedDate)
        : "Fecha registrada";
      meta.textContent = dateLabel + " · $" + (Number(purchase.price) || 10).toFixed(2) + " MXN · " + (purchase.purchaseId || "Compra confirmada");
      details.appendChild(meta);
      var open = document.createElement("button");
      open.type = "button";
      open.className = "btn ac-history-open";
      open.textContent = "Abrir curso";
      open.addEventListener("click", function () {
        var auth = currentTokens();
        if (!auth.access_token) { window.location.assign("/oauth-login"); return; }
        open.disabled = true;
        open.textContent = "Verificando acceso…";
        verificarVistaCurso(purchase.courseSlug, auth.access_token).then(function () {
          window.location.assign("/" + purchase.courseSlug);
        }).catch(function () {
          open.disabled = false;
          open.textContent = "Reintentar apertura";
          message.textContent = "No pudimos cargar el curso. Tu compra sigue guardada; vuelve a intentar en unos segundos.";
        });
      });
      row.append(details, open);
      list.appendChild(row);
    });
  }
  function verificarVistaCurso(slug, accessToken) {
    return fetch("/api/aula-conjunta?action=course-access", {
      headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
      credentials: "same-origin", cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error(data.error || "course_access_unavailable");
        var owned = Array.isArray(data.purchasedCourses) && data.purchasedCourses.indexOf(slug) !== -1;
        if (!data.active && !owned) throw new Error("course_access_not_saved");
        return fetch("/api/aula-conjunta?action=course-content&page=" + encodeURIComponent(slug + ".html"), {
          credentials: "same-origin", cache: "no-store", headers: { Accept: "text/html" }
        });
      });
    }).then(function (response) {
      if (!response.ok || !(response.headers.get("content-type") || "").toLowerCase().includes("text/html")) {
        throw new Error("course_content_unavailable");
      }
      return response.text();
    }).then(function (html) {
      if (html.length < 1000 || !/<body\b/i.test(html) || !/<\/html>/i.test(html)) throw new Error("course_content_invalid");
      return true;
    });
  }
  function actualizarEstadoCompras() {
    var buttons = Array.from(document.querySelectorAll(".ac-buy-button[data-course-slug]"));
    var auth = currentTokens();
    if (!auth.access_token) {
      buttons.forEach(function (button) { setPurchaseButton(button, "Comprar · $10 MXN", "unverified", false); });
      return;
    }
    fetch("/api/aula-conjunta?action=course-access", {
      headers: { Authorization: "Bearer " + auth.access_token, Accept: "application/json" }, cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error(data.error || "course_access_unavailable");
        var owned = new Set(Array.isArray(data.purchasedCourses) ? data.purchasedCourses : []);
        renderPurchaseHistory(data.purchaseHistory || []);
        buttons.forEach(function (button) {
          var slug = button.dataset.courseSlug;
          if (data.active || owned.has(slug)) {
            setPurchaseButton(button, data.active ? "Abrir con acceso Premium" : "Comprado · Abrir curso", "owned", false);
            purchaseNote(button, data.active ? "Tu acceso activo incluye este curso." : "Compra confirmada en tu Wallet.", "success");
          } else {
            setPurchaseButton(button, "Comprar · $10 MXN", "unowned", false);
            purchaseNote(button, "Acceso permanente · cargo único de $10 MXN.", "");
          }
        });
      });
    }).catch(function () {
      renderPurchaseHistory([]);
      var panel = ensurePurchaseHistory();
      if (panel) {
        var historyMessage = panel.querySelector(".ac-purchase-history-message");
        if (historyMessage) historyMessage.textContent = "No se pudo consultar el historial. Pulsa un botón para reintentar la verificación; no se realizará ningún cobro.";
      }
      buttons.forEach(function (button) {
        setPurchaseButton(button, "Reintentar verificación", "verify", false);
        purchaseNote(button, "Estamos comprobando el acceso con Routicket. Este botón no cobrará.", "error");
      });
    });
  }
  function iniciarCompraCurso(button) {
    var slug = button.dataset.courseSlug;
    if (!PILOT_COURSES[slug] || button.disabled) return;
    if (button.dataset.accessState === "owned") {
      var ownedAuth = currentTokens();
      if (!ownedAuth.access_token) { window.location.assign("/oauth-login"); return; }
      setPurchaseButton(button, "Verificando acceso…", "owned", true);
      verificarVistaCurso(slug, ownedAuth.access_token).then(function () {
        window.location.assign("/" + slug);
      }).catch(function () {
        setPurchaseButton(button, "Reintentar apertura", "owned", false);
        purchaseNote(button, "Tu compra está confirmada, pero el contenido no respondió. Intenta abrirlo de nuevo; no se hará otro cobro.", "error");
      });
      return;
    }
    if (button.dataset.accessState === "verify") {
      actualizarEstadoCompras();
      return;
    }
    var auth = currentTokens();
    if (!auth.access_token) {
      if (window.startRouticketLogin) window.startRouticketLogin().catch(function () { window.alert("No se pudo iniciar sesión con Routicket."); });
      else window.location.assign("/oauth-login");
      return;
    }
    if (!window.confirm("Comprar “" + PILOT_COURSES[slug] + "” por $10 MXN desde tu Wallet Routicket? El acceso al curso será permanente.")) return;

    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    purchaseNote(button, "Confirmando el cargo de $10 MXN…", "pending");
    fetch("/api/aula-conjunta?action=course-purchase", {
      method: "POST", headers: {
        Authorization: "Bearer " + auth.access_token,
        "Content-Type": "application/json", Accept: "application/json"
      },
      body: JSON.stringify({ courseSlug: slug, idempotencyKey: purchaseRequestKey(slug) }),
      credentials: "same-origin", cache: "no-store"
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) { return { response: response, data: data }; });
    }).then(function (result) {
      var data = result.data;
      if (result.response.ok && data.ok && (data.purchaseId || data.alreadyAccessible || data.alreadyPurchased)) {
        sessionStorage.removeItem("ac-course-purchase-key-" + slug);
        cargarWalletRouticket();
        setPurchaseButton(button, "Pago confirmado · verificando curso…", "owned", true);
        purchaseNote(button, data.alreadyAccessible ? "Tu plan ya incluye este curso." : "Pago confirmado. Verificando que la vista individual esté lista…", "pending");
        verificarVistaCurso(slug, auth.access_token).then(function () {
          sessionStorage.removeItem("ac-course-purchase-key-" + slug);
          purchaseNote(button, data.alreadyAccessible ? "Acceso verificado. Abriendo curso…" : "Pago y contenido verificados. Acceso permanente activado.", "success");
          window.location.assign("/" + slug);
        }).catch(function () {
          setPurchaseButton(button, "Abrir curso · compra confirmada", "owned", false);
          purchaseNote(button, "El pago quedó registrado, pero la vista aún no respondió. No vuelvas a pagar; pulsa aquí para intentar abrirla de nuevo.", "error");
        });
        return;
      }
      if (data.error === "insufficient_funds") {
        var balance = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(Number(data.balance) || 0);
        purchaseNote(button, "Saldo disponible " + balance + ". Agrega fondos en Routicket y vuelve a intentar.", "error");
        return;
      }
      if (data.error === "wallet_scope_required" || data.error === "oauth_session_expired") {
        purchaseNote(button, "Vuelve a conectar Routicket y autoriza Wallet para comprar.", "error");
        return;
      }
      purchaseNote(button, "No se pudo confirmar. Puedes reintentar; la misma solicitud no duplicará el cargo.", "error");
    }).catch(function () {
      purchaseNote(button, "No hubo confirmación del servidor. Reintenta con seguridad; se consultará la misma compra.", "error");
    }).finally(function () {
      button.removeAttribute("aria-busy");
      if (button.dataset.accessState !== "owned") button.disabled = false;
    });
  }
  function mostrarCursoRequerido() {
    var params = new URLSearchParams(window.location.search);
    var slug = params.get("curso-requerido");
    var catalog = document.getElementById("catalogo");
    if (!slug || !PILOT_COURSES[slug] || !catalog || catalog.querySelector(".ac-course-required")) return;
    var note = document.createElement("p");
    note.className = "ac-course-required";
    note.setAttribute("role", "status");
    note.textContent = "“" + PILOT_COURSES[slug] + "” requiere compra individual por $10 MXN o acceso Aula Premium. Puedes comprarlo aquí.";
    catalog.insertBefore(note, catalog.firstChild);
  }
  function agregarComprasPiloto() {
    document.querySelectorAll("#catalogo .mini-progreso[data-curso]").forEach(function (progress) {
      var slug = progress.getAttribute("data-curso");
      if (!PILOT_COURSES[slug]) return;
      var card = progress.closest(".card");
      if (!card) return;
      var actions = card.querySelector(".btn") && card.querySelector(".btn").parentElement;
      if (!actions) return;
      actions.classList.add("ac-card-actions");
      if (!card.querySelector(".ac-buy-button")) actions.appendChild(ensurePurchaseButton(slug));
    });
    var courseContent = document.querySelector("#actividades[data-curso], #examen[data-curso]");
    var slug = courseContent && courseContent.getAttribute("data-curso");
    if (!PILOT_COURSES[slug] || document.querySelector(".ac-buy-detail")) return;
    var main = document.querySelector("main");
    if (!main) return;
    var panel = document.createElement("section");
    panel.className = "ac-buy-detail";
    panel.setAttribute("aria-label", "Compra del curso");
    var heading = document.createElement("strong");
    heading.textContent = "Compra individual · $10 MXN · acceso permanente";
    panel.append(heading, ensurePurchaseButton(slug));
    var progress = main.querySelector(".progreso");
    if (progress) main.insertBefore(panel, progress);
    else main.insertBefore(panel, main.firstChild);
  }
  agregarComprasPiloto();
  ensurePurchaseHistory();
  mostrarCursoRequerido();
  actualizarEstadoCompras();
  window.addEventListener("ac-routicket-session-ready", actualizarEstadoCompras);
  /* C4: pinta el chip de Pro desde un estado. Solo escribe si el texto cambió. */
  function pintarProEstado(estado) {
    if (!estado) return;
    var chip = document.getElementById("ac-pro-chip");
    pintarNodoSiCambia(chip, '<i class="' + estado.iconClass + '" aria-hidden="true"></i><span>' + estado.label + "</span>", estado.aria, estado.title);
  }
  function cargarProRouticket(opciones) {
    var pintarAlFinal = !(opciones && opciones.pintarAlFinal === false);
    var area = document.getElementById("area-usuario");
    if (!area) return Promise.resolve(null);
    var chip = document.getElementById("ac-pro-chip");
    if (!chip) {
      chip = document.createElement("button");
      chip.id = "ac-pro-chip";
      chip.className = "ac-pro-chip";
      chip.type = "button";
      chip.setAttribute("aria-live", "polite");
      chip.addEventListener("click", function () { window.location.assign("https://routicket.com/pro"); });
      area.appendChild(chip);
    }
    /* Estado inicial: el último conocido en caché, o neutro estable
       ("Routicket Pro", sin "verificando"). */
    var proCache = leerCacheJSON(LS_PRO_CACHE);
    var estadoInicialPro = proCache || { iconClass: "fa-solid fa-star", label: "Routicket Pro", aria: "Routicket Pro", title: "Routicket Pro", active: null, expiresAt: null };
    pintarProEstado(estadoInicialPro);
    var tokens;
    try { tokens = JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { tokens = {}; }
    if (!tokens.access_token) return Promise.resolve(estadoInicialPro);
    return fetch("/api/aula-conjunta?action=pro-status", {
      headers: { Authorization: "Bearer " + tokens.access_token, Accept: "application/json" }, cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error("pro_status_unavailable");
        var estado;
        if (data.active) {
          estado = { iconClass: "fa-solid fa-star", label: "Routicket Pro activo", aria: "Suscripción Routicket Pro activa", title: data.expiresAt ? "Vigente hasta " + new Date(data.expiresAt).toLocaleDateString("es-MX") : "Suscripción Routicket Pro activa", active: true, expiresAt: data.expiresAt || null };
        } else {
          estado = { iconClass: "fa-regular fa-star", label: "Activar Routicket Pro", aria: "Ver planes Routicket Pro", title: "Una suscripción Routicket Pro vigente habilita los cursos y sus salas.", active: false, expiresAt: null };
        }
        guardarCacheJSONSiCambia(LS_PRO_CACHE, estado);
        if (pintarAlFinal) pintarProEstado(estado);
        return estado;
      });
    }).catch(function () {
      var estadoError = { iconClass: "fa-solid fa-star", label: "Pro · estado no disponible", aria: "Routicket Pro", title: "No se pudo verificar la suscripción con Routicket.", active: null, expiresAt: null };
      if (pintarAlFinal) pintarProEstado(estadoError);
      return estadoError;
    });
  }
  var cloudSyncTimer = null;
  var cloudSyncBusy = false;
  var cloudSyncAgain = false;
  function queueCloudSync(immediate) {
    if (!sessionStorage.getItem("ac-oauth-tokens")) return Promise.resolve(false);
    if (!immediate) {
      window.clearTimeout(cloudSyncTimer);
      cloudSyncTimer = window.setTimeout(function () { queueCloudSync(true); }, 900);
      return Promise.resolve(false);
    }
    if (cloudSyncBusy) { cloudSyncAgain = true; return Promise.resolve(false); }
    var tokens;
    try { tokens = JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { return Promise.resolve(false); }
    if (!tokens.access_token) return Promise.resolve(false);
    cloudSyncBusy = true;
    var localProgress = leer(LS_PROGRESO) || {};
    var localProgressEvents = leer(LS_PROGRESS_EVENTS) || {};
    Object.keys(localProgress).forEach(function (key) {
      if (localProgress[key] === true && !localProgressEvents[key]) {
        localProgressEvents[key] = { done: true, updatedAt: 1 };
      }
    });
    escribirLocalSiCambia(LS_PROGRESS_EVENTS, JSON.stringify(localProgressEvents));
    var localPoints = leer(LS_PUNTOS) || {};
    var localExams = leer(LS_EXAMS) || [];
    var beforeSnapshot = JSON.stringify({ p: localProgress, pts: localPoints, exams: localExams });
    var lastStep = leer(LS_LAST_STEP);
    var courseData = [];
    try { courseData = JSON.parse((document.getElementById("datos-cursos") || {}).textContent || "[]"); } catch (_) { courseData = []; }
    var totals = {};
    var courseTitles = {};
    courseData.forEach(function (course) {
      if (course && course.slug) {
        totals[course.slug] = Number(course.total) || 0;
        courseTitles[course.slug] = course.titulo || course.title || course.slug;
      }
    });
    var currentProgressBar = document.getElementById("progreso-curso");
    if (currentProgressBar) {
      var currentCourseSlug = currentProgressBar.getAttribute("data-curso") || "";
      var currentCourseTotal = Number(currentProgressBar.getAttribute("data-total")) || 0;
      var currentHeading = document.querySelector("main h1") || document.querySelector("h1");
      if (currentCourseSlug && currentCourseTotal) totals[currentCourseSlug] = currentCourseTotal;
      if (currentCourseSlug && currentHeading) courseTitles[currentCourseSlug] = currentHeading.textContent.trim();
    }
    return fetch("/api/aula-conjunta?action=sync", {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + tokens.access_token },
      body: JSON.stringify({
        progress: localProgress, progressEvents: localProgressEvents, points: localPoints,
        exams: localExams, lastStep: lastStep,
        remindersEnabled: localStorage.getItem("ac-reminders-enabled") === "true", progressEmailsEnabled: localStorage.getItem("ac-progress-emails-enabled") !== "false", courseTitles: courseTitles, totals: totals
      })
    }).then(function (response) {
      return response.json().then(function (data) {
        if (response.status === 409 && data.error === "capacity_reached") {
          throw new Error("Se completaron los 200 lugares de Aula Conjunta Premium.");
        }
        if (!response.ok || !data.ok) throw new Error(data.error || "No se pudo sincronizar.");
        var remote = data.student || {};
        if (Number.isInteger(remote.promoBalanceCents)) {
          /* C4: solo escribir y avisar si el saldo promocional cambió. */
          var promoCambio = false;
          try {
            if (localStorage.getItem("ac-promo-balance-cents") !== String(remote.promoBalanceCents)) promoCambio = true;
            if (localStorage.getItem("ac-promo-granted-at") !== String(remote.promoGrantedAt || "")) promoCambio = true;
          } catch (_) { promoCambio = true; }
          escribirLocalSiCambia("ac-promo-balance-cents", String(remote.promoBalanceCents));
          escribirLocalSiCambia("ac-promo-granted-at", String(remote.promoGrantedAt || ""));
          if (promoCambio) window.dispatchEvent(new CustomEvent("ac-promo-balance-updated", { detail: { balanceCents: remote.promoBalanceCents } }));
        }
        var mergedPoints = Object.assign({}, remote.points || {});
        Object.keys(localPoints).forEach(function (key) {
          mergedPoints[key] = Math.max(Number(mergedPoints[key]) || 0, Number(localPoints[key]) || 0);
        });
        var remoteExams = Array.isArray(remote.exams) ? remote.exams : [];
        var mergedProgress = remote.progress || {};
        /* C4: escribir en localStorage solo si el valor cambió, para no
           repintar el progreso si nada cambió. */
        escribirLocalSiCambia(LS_PROGRESO, JSON.stringify(mergedProgress));
        escribirLocalSiCambia(LS_PROGRESS_EVENTS, JSON.stringify(remote.progressEvents || localProgressEvents));
        escribirLocalSiCambia(LS_PUNTOS, JSON.stringify(mergedPoints));
        escribirLocalSiCambia(LS_EXAMS, JSON.stringify(remoteExams));
        var status = document.getElementById("ac-cloud-status");
        if (status && status.textContent !== "Sincronizado") status.textContent = "Sincronizado";
        var snapshot = JSON.stringify({ p: mergedProgress, pts: mergedPoints, exams: remoteExams });
        sessionStorage.setItem("ac-cloud-snapshot", snapshot);
        if (beforeSnapshot !== snapshot && sessionStorage.getItem("ac-cloud-refresh") !== "done") {
          sessionStorage.setItem("ac-cloud-refresh", "done");
          window.location.reload();
        }
      });
    }).catch(function (error) {
      var status = document.getElementById("ac-cloud-status");
      if (status) status.textContent = error.message.indexOf("200 lugares") !== -1 ? error.message : "Sin conexión · avance guardado en este dispositivo";
    }).finally(function () {
      cloudSyncBusy = false;
      if (cloudSyncAgain) { cloudSyncAgain = false; queueCloudSync(true); }
    });
  }
  window.queueAulaCloudSync = queueCloudSync;
  function pedirUsuario(accessToken, refreshToken, refreshTokenExpiresIn) {
    return fetch("/oauth/userinfo.php", {
      headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
      cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error("La sesión de Routicket venció.");
        return fetch("/api/aula-conjunta?action=login-session", {
          method: "POST", credentials: "same-origin",
          headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            refresh_token: refreshToken || "",
            refresh_token_expires_in: Number(refreshTokenExpiresIn) || undefined
          }), cache: "no-store"
        }).then(function (sessionResponse) {
          if (!sessionResponse.ok) throw new Error("No se pudo asegurar la sesión para tus cursos.");
          return sessionResponse.json().catch(function () { return {}; }).then(function (sessionData) {
            if (Number.isInteger(sessionData.student && sessionData.student.promoBalanceCents)) {
              try { localStorage.setItem("ac-promo-balance-cents", String(sessionData.student.promoBalanceCents)); } catch (_) {}
              window.dispatchEvent(new CustomEvent("ac-promo-balance-updated", { detail: { balanceCents: sessionData.student.promoBalanceCents } }));
            }
            mostrarSesion(data.user);
            return data.user;
          });
        });
      });
    });
  }

  function guardarTokens(tokens) {
    var saved = Object.assign({}, tokens, { expires_at: Date.now() + Number(tokens.expires_in || 0) * 1000 });
    sessionStorage.setItem("ac-oauth-tokens", JSON.stringify(saved));
    return saved;
  }

  function renovarSesionEnServidor(previousTokens) {
    return fetch("/api/aula-conjunta?action=session-refresh", {
      method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: "{}", cache: "no-store"
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        if (response.ok && data.access_token) {
          var nextTokens = guardarTokens(data);
          return pedirUsuario(nextTokens.access_token, nextTokens.refresh_token, nextTokens.refresh_token_expires_in);
        }
        if (response.status === 401 && data.error === "persistent_session_missing" && previousTokens && previousTokens.refresh_token) {
          return fetch("/oauth/token.php", {
            method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
              grant_type: "refresh_token", client_id: "rtk_60a42bedb5fd0081c46bdafb8cbd6bdf",
              refresh_token: previousTokens.refresh_token
            }), cache: "no-store"
          }).then(function (legacyResponse) {
            return legacyResponse.json().then(function (legacyData) {
              if (!legacyResponse.ok || !legacyData.access_token) throw new Error("La sesión de Routicket venció.");
              var nextTokens = guardarTokens(Object.assign({}, previousTokens, legacyData));
              return pedirUsuario(nextTokens.access_token, nextTokens.refresh_token, nextTokens.refresh_token_expires_in);
            });
          });
        }
        if (response.status === 401 && data.error !== "persistent_session_missing") {
          sessionStorage.removeItem("ac-oauth-tokens");
          sessionStorage.removeItem("ac-cloud-refresh");
          borrar(LS_USUARIO);
          pintarUsuario();
          return null;
        }
        if (response.status === 401 && data.error === "persistent_session_missing") return null;
        throw new Error(data.error || "No se pudo recuperar la sesión.");
      });
    });
  }

  function cargarSesion() {
    var raw = sessionStorage.getItem("ac-oauth-tokens");
    var tokens = null;
    try { tokens = raw ? JSON.parse(raw) : null; } catch (_) { sessionStorage.removeItem("ac-oauth-tokens"); }
    if (!tokens || !tokens.access_token) return renovarSesionEnServidor(null).catch(function () { return null; });
    var pendingLoginLink = document.querySelector(".link-routicket");
    if (pendingLoginLink) {
      pendingLoginLink.hidden = true;
      pendingLoginLink.setAttribute("aria-busy", "true");
    }
    var tokenStillFresh = Number(tokens.expires_at) > Date.now() + 30_000;
    if (tokenStillFresh) {
      return pedirUsuario(tokens.access_token, tokens.refresh_token, tokens.refresh_token_expires_in)
        .catch(function () { return renovarSesionEnServidor(tokens); })
        .catch(function () { return null; });
    }
    return renovarSesionEnServidor(tokens).catch(function () { return null; });
  }
  window.acSessionReady = cargarSesion();
  window.acSessionReady.catch(function () {});
  
  window.addEventListener("online", function () { queueCloudSync(true); });

  /* El callback se procesa una sola vez y se limpia de la barra de dirección. */
  var callback = new URLSearchParams(window.location.search);
  var authCode = callback.get("code");
  var authError = callback.get("error");
  if (authCode || authError || callback.has("state")) {
    var returnedState = callback.get("state");
    var expectedState = sessionStorage.getItem("ac-oauth-state");
    var verifier = sessionStorage.getItem("ac-oauth-verifier");
    var createdAt = Number(sessionStorage.getItem("ac-oauth-created"));
    sessionStorage.removeItem("ac-oauth-state");
    sessionStorage.removeItem("ac-oauth-verifier");
    sessionStorage.removeItem("ac-oauth-created");
    history.replaceState(null, "", window.location.pathname + window.location.hash);
    if (authError) {
      window.alert("Routicket canceló el acceso. Puedes intentarlo de nuevo.");
    } else if (!authCode || !expectedState || returnedState !== expectedState || !verifier || !createdAt || Date.now() - createdAt > 5 * 60 * 1000) {
      window.alert("La solicitud de acceso venció o no coincide. Inicia sesión de nuevo.");
    } else {
      fetch("/oauth/token.php", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          client_id: "rtk_60a42bedb5fd0081c46bdafb8cbd6bdf",
          code: authCode,
          redirect_uri: "https://aulaconjunta.vercel.app/",
          code_verifier: verifier
        })
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok || !data.access_token) throw new Error(data.error || "No se pudo completar el acceso.");
          var tokens = Object.assign({}, data, { expires_at: Date.now() + Number(data.expires_in || 0) * 1000 });
          sessionStorage.setItem("ac-oauth-tokens", JSON.stringify(tokens));
          return pedirUsuario(tokens.access_token, tokens.refresh_token, tokens.refresh_token_expires_in);
        });
      }).then(function () {
        goToSavedReturnPath();
      }).catch(function (error) {
        sessionStorage.removeItem("ac-oauth-return-path");
        window.alert(error.message || "No se pudo completar el acceso con Routicket.");
      });
    }
  }

  /* Progreso: lecciones + actividades cuentan como pasos. */
  function progreso() { return leer(LS_PROGRESO) || {}; }
  function puntos() { return leer(LS_PUNTOS) || {}; }
  function contarHechas(curso) {
    var p = progreso();
    var n = 0;
    for (var k in p) { if (p[k] && k.indexOf(curso + "-") === 0) n++; }
    return n;
  }
  function contarActividadesHechas(curso) {
    var p = progreso();
    var n = 0;
    for (var k in p) { if (p[k] && k.indexOf(curso + "-act-") === 0) n++; }
    return n;
  }
  function puntosDe(curso) { return (puntos()[curso] || 0); }

  function setLastStep(course, anchor) {
    if (!course || !anchor) return;
    var step = { course: course, anchor: anchor, updatedAt: Date.now() };
    guardar(LS_LAST_STEP, step);
    history.replaceState(null, "", location.pathname + location.search + "#" + encodeURIComponent(anchor));
  }

  /* Bloqueo secuencial: una lección solo se abre si todas las anteriores
     están terminadas. La primera lección siempre se puede abrir y las ya
     terminadas se pueden repasar. Es un bloqueo de experiencia (el texto
     sigue en el HTML); no es un bloqueo de pago. */
  function idsLecciones() {
    var ids = [];
    document.querySelectorAll(".camino details[data-leccion]").forEach(function (d) { ids.push(d.getAttribute("data-leccion")); });
    return ids;
  }
  function leccionBloqueada(id) {
    var ids = idsLecciones();
    var i = ids.indexOf(id);
    if (i < 0) return false;
    var p = progreso();
    if (p[id]) return false;
    for (var j = 0; j < i; j++) { if (!p[ids[j]]) return true; }
    return false;
  }
  function mostrarAvisoBloqueo() {
    var aviso = document.getElementById("ac-aviso-bloqueo");
    if (!aviso) {
      aviso = document.createElement("p");
      aviso.id = "ac-aviso-bloqueo";
      aviso.className = "ac-aviso-bloqueo";
      aviso.setAttribute("role", "status");
      var camino = document.querySelector(".camino");
      if (!camino || !camino.parentNode) return;
      camino.parentNode.insertBefore(aviso, camino);
    }
    aviso.textContent = "Primero termina la lección anterior para abrir esta.";
    aviso.hidden = false;
    if (aviso._acTimer) window.clearTimeout(aviso._acTimer);
    aviso._acTimer = window.setTimeout(function () { aviso.hidden = true; }, 5000);
  }

  /* Barra del curso + botones "Marcar como terminada". */
  var barra = document.getElementById("progreso-curso");
  var cursoActual = barra ? barra.getAttribute("data-curso") : null;
  var totalActual = barra ? (parseInt(barra.getAttribute("data-total"), 10) || 0) : 0;
  function pintarBarraCurso() {
    if (!barra) return;
    var n = contarHechas(cursoActual);
    var pct = calcularPorcentaje(n, totalActual);
    var relleno = barra.querySelector(".relleno");
    var texto = barra.querySelector(".progreso-texto");
    if (relleno) relleno.style.width = pct + "%";
    if (texto) texto.textContent = n + " de " + totalActual + " pasos terminados (" + pct + "%) · " + puntosDe(cursoActual) + " puntos";
  }
  function pintarBoton(b) {
    var hecho = !!progreso()[b.getAttribute("data-leccion")];
    b.textContent = hecho ? "\u2713 Terminada" : "Marcar como terminada";
    b.classList.toggle("hecha", hecho);
    b.disabled = hecho;
    var des = b.parentNode ? b.parentNode.querySelector('.btn-desmarcar[data-leccion="' + b.getAttribute("data-leccion") + '"]') : null;
    if (des) des.hidden = !hecho;
  }
  function avanzarALeccionSiguiente(idActual) {
    var detalles = Array.from(document.querySelectorAll(".camino details[data-leccion]"));
    var idx = -1;
    detalles.forEach(function (d, i) { if (d.getAttribute("data-leccion") === idActual) idx = i; });
    var siguiente = idx >= 0 ? detalles[idx + 1] : null;
    if (siguiente) {
      siguiente.open = true;
      setLastStep(cursoActual, siguiente.id);
      window.setTimeout(function () { siguiente.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
    } else {
      var acts = document.getElementById("actividades");
      if (acts) window.setTimeout(function () { acts.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
    }
  }
  if (barra) {
    document.querySelectorAll(".camino details[data-leccion]").forEach(function (detail) {
      var key = detail.getAttribute("data-leccion");
      detail.id = "leccion-" + key;
      detail.addEventListener("toggle", function () {
        if (!detail.open) return;
        if (leccionBloqueada(key)) { detail.open = false; mostrarAvisoBloqueo(); return; }
        setLastStep(cursoActual, detail.id);
      });
      var summary = detail.querySelector("summary");
      if (summary) summary.addEventListener("click", function (e) {
        if (!detail.open && leccionBloqueada(key)) { e.preventDefault(); mostrarAvisoBloqueo(); }
      });
    });
    document.querySelectorAll(".btn-leccion").forEach(function (b) {
      var idBtn = b.getAttribute("data-leccion");
      var des = document.createElement("button");
      des.type = "button";
      des.className = "btn-desmarcar";
      des.setAttribute("data-leccion", idBtn);
      des.textContent = "Desmarcar";
      des.title = "Quitar la marca de terminada de esta lección";
      des.hidden = true;
      des.addEventListener("click", function () {
        var p = progreso();
        delete p[idBtn];
        guardar(LS_PROGRESO, p);
        pintarBoton(b);
        pintarBarraCurso();
        pintarCamino();
      });
      if (b.parentNode) b.parentNode.insertBefore(des, b.nextSibling);
      pintarBoton(b);
      b.addEventListener("click", function () {
        var p = progreso();
        var id = b.getAttribute("data-leccion");
        if (p[id]) return;
        p[id] = true;
        guardar(LS_PROGRESO, p);
        setLastStep(cursoActual, "leccion-" + id);
        pintarBoton(b);
        pintarBarraCurso();
        pintarCamino();
        avanzarALeccionSiguiente(id);
      });
    });
    pintarBarraCurso();
  }

  /* Mini progreso en las tarjetas del índice. */
  document.querySelectorAll(".mini-progreso").forEach(function (el) {
    var c = el.getAttribute("data-curso");
    var t = parseInt(el.getAttribute("data-total"), 10) || 0;
    var n = contarHechas(c);
    var pct = calcularPorcentaje(n, t);
    var r = el.querySelector(".mini-relleno");
    if (r) r.style.width = pct + "%";
    var tx = el.parentElement.querySelector(".mini-texto");
    if (tx) {
      tx.textContent = n > 0
        ? ("Tu avance: " + n + " de " + t + " pasos (" + pct + "%)")
        : "Aún no empezado";
    }
  });

  /* Camino de lecciones: hecha / actual / bloqueada. La bloqueada no se
     puede abrir hasta terminar las anteriores (bloqueo de experiencia:
     el texto sigue en el HTML; no es un bloqueo de pago). */
  function pintarCamino() {
    var pasos = document.querySelectorAll(".camino details");
    if (!pasos.length) return;
    var p = progreso();
    var ids = [];
    pasos.forEach(function (d) { ids.push(d.getAttribute("data-leccion")); });
    var primero = -1;
    for (var i = 0; i < ids.length; i++) { if (!p[ids[i]]) { primero = i; break; } }
    pasos.forEach(function (d, i) {
      var icono = d.querySelector(".nodo i");
      var hecho = !!p[ids[i]];
      var estado = hecho ? "hecha" : (i === primero ? "actual" : "bloqueada");
      d.classList.remove("hecha", "actual", "bloqueada");
      d.classList.add(estado);
      var sum = d.querySelector("summary");
      if (sum) {
        if (estado === "bloqueada") { sum.setAttribute("aria-disabled", "true"); sum.title = "Bloqueada: termina primero la lección anterior."; }
        else { sum.removeAttribute("aria-disabled"); sum.removeAttribute("title"); }
      }
      if (icono) icono.className = estado === "hecha" ? "fa-solid fa-check" : (estado === "actual" ? "fa-solid fa-play" : "fa-solid fa-lock");
    });
  }
  pintarCamino();

  /* Actividades estilo Duolingo. */
  var contAct = document.getElementById("actividades");
  var datosActEl = document.getElementById("datos-actividades");
  if (contAct && datosActEl) {
    var slugAct = contAct.getAttribute("data-curso");
    var acts = [];
    try { acts = JSON.parse(datosActEl.textContent); } catch (e) { acts = []; }
    var racha = 0;
    var primerIntento = {};
    var puntosEl = document.getElementById("puntos-curso");
    var rachaEl = document.getElementById("racha-curso");
    var hechosActEl = document.getElementById("hechos-actividades");
    function pintarPuntos() {
      if (puntosEl) puntosEl.textContent = puntosDe(slugAct) + " puntos";
      if (rachaEl) rachaEl.textContent = "Racha: " + racha;
      if (hechosActEl) hechosActEl.textContent = contarActividadesHechas(slugAct) + " de " + acts.length + " actividades";
    }
    function completarActividad(id, aciertoPrimerIntento) {
      var p = progreso();
      var clave = slugAct + "-act-" + id;
      var nuevo = !p[clave];
      if (nuevo) {
        p[clave] = true;
        guardar(LS_PROGRESO, p);
        var pts = puntos();
        pts[slugAct] = (pts[slugAct] || 0) + PUNTOS_POR_ACTIVIDAD;
        guardar(LS_PUNTOS, pts);
      }
      setLastStep(slugAct, "act-" + id);
      if (aciertoPrimerIntento) { racha += 1; } else { racha = 0; }
      pintarPuntos();
      pintarBarraCurso();
      return nuevo;
    }
    function registrarEvaluacion(id, correcta) {
      var all = leer(LS_EXAMS) || [];
      if (!Array.isArray(all)) all = [];
      var item = all.find(function (entry) { return entry.course === slugAct && entry.activity === id; });
      if (!item) { item = { course: slugAct, activity: id, attempts: 0, completed: false, firstTry: false }; all.push(item); }
      item.attempts = Math.min(1000, (Number(item.attempts) || 0) + 1);
      if (correcta) { item.firstTry = item.attempts === 1; item.completed = true; }
      item.updatedAt = Date.now();
      guardar(LS_EXAMS, all.slice(-300));
    }
    function feedback(card, bien, titulo, explicacion) {
      var f = card.querySelector(".feedback");
      if (!f) return;
      registrarEvaluacion(card.id.replace(/^act-/, ""), bien);
      f.className = "feedback " + (bien ? "bien" : "mal");
      f.textContent = titulo;
      if (explicacion) {
        var e = document.createElement("span");
        e.className = "explicacion";
        e.textContent = explicacion;
        f.appendChild(e);
      }
    }
    function crearTarjeta(act) {
      var card = document.createElement("div");
      card.className = "actividad";
      card.id = "act-" + act.id;
      var tipoNombres = { opcion: "Opción múltiple", vf: "Verdadero o falso", completar: "Completa la palabra", ordenar: "Ordena los pasos", relacionar: "Relaciona" };
      var tipoIconos = { opcion: "fa-list-check", vf: "fa-circle-check", completar: "fa-pen", ordenar: "fa-list-ol", relacionar: "fa-link" };
      var tipo = document.createElement("span");
      tipo.className = "tipo";
      var icono = document.createElement("i");
      icono.className = "fa-solid " + (tipoIconos[act.tipo] || "fa-question");
      tipo.appendChild(icono);
      tipo.appendChild(document.createTextNode(" " + (tipoNombres[act.tipo] || act.tipo)));
      card.appendChild(tipo);
      /* Nivel de la actividad (solo si el dato lo trae): Básico,
         Intermedio, Avanzado o Reto. Las actividades viejas, sin nivel,
         no muestran chip. */
      var nivelNombres = { basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado", reto: "Reto" };
      if (act.nivel && nivelNombres[act.nivel]) {
        var chipNivel = document.createElement("span");
        chipNivel.className = "nivel nivel-" + act.nivel;
        chipNivel.textContent = nivelNombres[act.nivel];
        card.appendChild(chipNivel);
      }
      var h = document.createElement("h3");
      h.textContent = act.pregunta;
      card.appendChild(h);
      var fb = document.createElement("div");
      fb.className = "feedback";
      if (act.tipo === "opcion" || act.tipo === "vf") {
        var textos = act.tipo === "opcion" ? act.opciones : ["Verdadero", "Falso"];
        var correcta = act.tipo === "opcion" ? act.correcta : (act.correcta ? 0 : 1);
        /* La correcta se mezcla en cada carga: no siempre es la primera. */
        var opciones = ordenOpciones(textos, correcta);
        var caja = document.createElement("div");
        caja.className = "opciones";
        var botones = [];
        opciones.forEach(function (op) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = op.texto;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            if (op.correcta) {
              b.classList.add("bien");
              botones.forEach(function (x) { x.disabled = true; });
              var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
              card.classList.add("completada");
              feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
            } else {
              primerIntento[act.id] = false;
              b.classList.add("mal");
              b.disabled = true;
              feedback(card, false, "No es esa. Inténtalo de nuevo.", null);
            }
          });
          botones.push(b);
          caja.appendChild(b);
        });
        card.appendChild(caja);
      } else if (act.tipo === "completar") {
        var partes = act.pregunta.split("___");
        var frase = document.createElement("p");
        frase.appendChild(document.createTextNode(partes[0] || ""));
        var hueco = document.createElement("span");
        hueco.className = "hueco";
        hueco.textContent = "___";
        frase.appendChild(hueco);
        frase.appendChild(document.createTextNode(partes[1] || ""));
        card.appendChild(frase);
        var cajaC = document.createElement("div");
        cajaC.className = "opciones";
        var botonesC = [];
        /* La palabra correcta también se mezcla en cada carga. */
        var opcionesC = ordenOpciones(act.opciones, act.correcta);
        opcionesC.forEach(function (op) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = op.texto;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            if (op.correcta) {
              hueco.textContent = op.texto;
              b.classList.add("bien");
              botonesC.forEach(function (x) { x.disabled = true; });
              var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
              card.classList.add("completada");
              feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
            } else {
              primerIntento[act.id] = false;
              b.classList.add("mal");
              b.disabled = true;
              feedback(card, false, "Esa palabra no encaja. Prueba otra.", null);
            }
          });
          botonesC.push(b);
          cajaC.appendChild(b);
        });
        card.appendChild(cajaC);
      } else if (act.tipo === "ordenar") {
        var orden = mezclar(act.pasos);
        var respuesta = [];
        var area = document.createElement("div");
        area.className = "pasos-respuesta";
        area.textContent = "Toca los pasos en el orden correcto:";
        var pool = document.createElement("div");
        pool.className = "opciones";
        orden.forEach(function (paso) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "btn-actividad";
          b.textContent = paso;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            b.disabled = true;
            respuesta.push(paso);
            var s = document.createElement("span");
            s.className = "paso";
            s.textContent = respuesta.length + ". " + paso;
            area.appendChild(s);
          });
          pool.appendChild(b);
        });
        card.appendChild(pool);
        card.appendChild(area);
        var btnQuitar = document.createElement("button");
        btnQuitar.type = "button";
        btnQuitar.className = "btn-actividad";
        btnQuitar.textContent = "Quitar último";
        btnQuitar.addEventListener("click", function () {
          var ultimo = respuesta.pop();
          if (ultimo === undefined) return;
          var hijos = area.querySelectorAll(".paso");
          if (hijos.length) area.removeChild(hijos[hijos.length - 1]);
          pool.querySelectorAll("button").forEach(function (b) {
            if (b.textContent === ultimo && b.disabled) b.disabled = false;
          });
        });
        card.appendChild(btnQuitar);
        var btnComprobar = document.createElement("button");
        btnComprobar.type = "button";
        btnComprobar.className = "btn-actividad";
        btnComprobar.textContent = "Comprobar orden";
        btnComprobar.addEventListener("click", function () {
          if (respuesta.length !== act.pasos.length) {
            feedback(card, false, "Toca todos los pasos en orden y luego comprueba.", null);
            return;
          }
          if (verificarOrden(respuesta, act.pasos)) {
            var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
            card.classList.add("completada");
            feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
          } else {
            primerIntento[act.id] = false;
            feedback(card, false, "Ese no es el orden. El orden correcto es: " + act.pasos.join(" → "), act.explicacion);
            respuesta = [];
            var hijos2 = area.querySelectorAll(".paso");
            for (var i = hijos2.length - 1; i >= 0; i--) area.removeChild(hijos2[i]);
            pool.querySelectorAll("button").forEach(function (b) { b.disabled = false; });
          }
        });
        card.appendChild(btnComprobar);
      } else if (act.tipo === "relacionar") {
        var terminos = act.pares.map(function (p) { return p[0]; });
        var significados = mezclar(act.pares.map(function (p) { return p[1]; }));
        var pares = document.createElement("div");
        pares.className = "pares";
        var colT = document.createElement("div");
        colT.className = "opciones";
        var colS = document.createElement("div");
        colS.className = "opciones";
        var selT = null, selS = null, hechosPares = 0;
        function botonPar(texto, lado) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = texto;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            if (lado === "t") { if (selT) selT.classList.remove("sel"); selT = b; b.classList.add("sel"); }
            else { if (selS) selS.classList.remove("sel"); selS = b; b.classList.add("sel"); }
            if (selT && selS) {
              var esPar = false;
              for (var i = 0; i < act.pares.length; i++) {
                if (act.pares[i][0] === selT.textContent && act.pares[i][1] === selS.textContent) esPar = true;
              }
              if (esPar) {
                selT.classList.remove("sel"); selS.classList.remove("sel");
                selT.classList.add("bien"); selS.classList.add("bien");
                selT.disabled = true; selS.disabled = true;
                selT = null; selS = null;
                hechosPares++;
                if (hechosPares === act.pares.length) {
                  var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
                  card.classList.add("completada");
                  feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
                }
              } else {
                primerIntento[act.id] = false;
                var bt = selT, bs = selS;
                bt.classList.add("mal"); bs.classList.add("mal");
                selT = null; selS = null;
                setTimeout(function () { bt.classList.remove("mal"); bs.classList.remove("mal"); }, 600);
                feedback(card, false, "Esa pareja no va junta. Prueba otra combinación.", null);
              }
            }
          });
          return b;
        }
        terminos.forEach(function (t) { colT.appendChild(botonPar(t, "t")); });
        significados.forEach(function (s) { colS.appendChild(botonPar(s, "s")); });
        pares.appendChild(colT);
        pares.appendChild(colS);
        card.appendChild(pares);
      }
      card.appendChild(fb);
      if (progreso()[slugAct + "-act-" + act.id]) card.classList.add("completada");
      card.addEventListener("focusin", function () { setLastStep(slugAct, card.id); });
      card.addEventListener("click", function () { setLastStep(slugAct, card.id); }, { once: true });
      return card;
    }
    acts.forEach(function (act) { contAct.appendChild(crearTarjeta(act)); });
    function openResumeTarget() {
      var anchor = decodeURIComponent(location.hash.slice(1));
      if (!anchor) return;
      var target = document.getElementById(anchor);
      if (target && target.tagName.toLowerCase() === "details") {
        var clave = target.getAttribute("data-leccion");
        if (clave && leccionBloqueada(clave)) {
          var p0 = progreso();
          var candidato = null;
          document.querySelectorAll(".camino details[data-leccion]").forEach(function (d) {
            if (!candidato && !p0[d.getAttribute("data-leccion")]) candidato = d;
          });
          target = candidato;
        }
        if (target) target.open = true;
      }
      if (target) window.setTimeout(function () { target.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80);
    }
    openResumeTarget();
    pintarPuntos();
  }

  /* Copiar al portapapeles (API moderna con alternativa). */
  function copiarTexto(texto, boton) {
    function listo() {
      var original = boton.innerHTML;
      boton.innerHTML = '<i class="fa-solid fa-check"></i> ¡Copiado!';
      boton.classList.add("copiado");
      setTimeout(function () { boton.innerHTML = original; boton.classList.remove("copiado"); }, 2000);
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = texto;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      listo();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(listo, fallback);
    } else { fallback(); }
  }
  document.querySelectorAll("[data-copy-url]").forEach(function (b) {
    b.addEventListener("click", function () { copiarTexto(b.getAttribute("data-copy-url"), b); });
  });
  document.querySelectorAll("[data-copy-text]").forEach(function (b) {
    b.addEventListener("click", function () { copiarTexto(b.getAttribute("data-copy-text"), b); });
  });
  var btnCopiarCurso = document.getElementById("btn-copiar-curso");
  if (btnCopiarCurso) {
    btnCopiarCurso.addEventListener("click", function () {
      var titulo = "";
      var h1 = document.querySelector("h1");
      if (h1) titulo = h1.textContent;
      var partes = [];
      document.querySelectorAll(".leccion-texto").forEach(function (el) {
        partes.push(el.innerText || el.textContent);
      });
      copiarTexto(titulo + "\n\n" + partes.join("\n\n"), btnCopiarCurso);
    });
  }

  /* Avance general (sidebar) y página Mi progreso. */
  var datosCursosEl = document.getElementById("datos-cursos");
  if (datosCursosEl) {
    var dc = [];
    try { dc = JSON.parse(datosCursosEl.textContent); } catch (e) { dc = []; }
    var tot = 0, hec = 0, ptsTot = 0;
    dc.forEach(function (c) { tot += c.total; hec += contarHechas(c.slug); ptsTot += puntosDe(c.slug); });
    var sb = document.getElementById("progreso-general");
    if (sb) {
      var pctG = calcularPorcentaje(hec, tot);
      var rG = sb.querySelector(".relleno");
      if (rG) rG.style.width = pctG + "%";
      var tG = sb.querySelector(".progreso-texto");
      if (tG) tG.textContent = hec + " de " + tot + " pasos (" + pctG + "%) · " + ptsTot + " puntos";
    }
    var pg = document.getElementById("pagina-progreso");
    if (pg) {
      var resumen = document.getElementById("resumen-progreso");
      if (resumen) resumen.textContent = "Llevas " + hec + " de " + tot + " pasos en " + dc.length + " cursos (" + calcularPorcentaje(hec, tot) + "%) y " + ptsTot + " puntos.";
      var lista = document.getElementById("lista-progreso");
      if (lista) {
        dc.forEach(function (c) {
          var n = contarHechas(c.slug);
          var pctC = calcularPorcentaje(n, c.total);
          var fila = document.createElement("div");
          fila.className = "fila-progreso";
          var a = document.createElement("a");
          a.href = c.slug;
          a.textContent = c.titulo;
          fila.appendChild(a);
          var bar = document.createElement("div");
          bar.className = "barra";
          var rel = document.createElement("div");
          rel.className = "relleno";
          rel.style.width = pctC + "%";
          bar.appendChild(rel);
          fila.appendChild(bar);
          var pc = document.createElement("span");
          pc.className = "pct";
          pc.textContent = pctC + "%";
          fila.appendChild(pc);
          lista.appendChild(fila);
        });
      }
    }
  }

  /* Barra inferior / sidebar: marca la sección activa. */
  var ruta = "";
  if (window.location && window.location.pathname) ruta = window.location.pathname;
  var hash = "";
  if (window.location && window.location.hash) hash = window.location.hash;
  var pagina = "cursos";
  if (ruta.indexOf("estudio") !== -1) pagina = "estudio";
  else if (ruta.indexOf("progreso") !== -1) pagina = "progreso";
  else if (ruta.indexOf("mis-compras") !== -1) pagina = "compras";
  else if (ruta.indexOf("index.html") !== -1 || ruta === "/" || ruta === "") pagina = (hash === "#lo-nuevo" ? "blog" : "inicio");
  document.querySelectorAll("[data-nav]").forEach(function (a) {
    if (a.getAttribute("data-nav") === pagina) a.classList.add("activo");
  });

  /* Sidebar: acordeón de categorías. */
  document.querySelectorAll(".cat-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var cat = btn.parentElement;
      var lista = cat.querySelector(".cat-cursos");
      var abierta = cat.classList.toggle("abierta");
      btn.setAttribute("aria-expanded", abierta ? "true" : "false");
      if (lista) lista.hidden = !abierta;
    });
  });
})();
}
/* CAMPUS_LOADER */

/* Carga la capa común del campus en portada, progreso y páginas de curso. */
if (typeof document !== "undefined" && !document.querySelector("[data-ac-campus-loader]")) {
  var campusScript = document.createElement("script");
  campusScript.src = "/campus.js?v=20261208-1";
  campusScript.setAttribute("data-ac-campus-loader", "true");
  document.head.appendChild(campusScript);
}
 + (stats.promoCents / 100).toFixed(2) + '</strong><span>Crédito para cursos · MXN</span></div></div>' +
        '<div class="ac-profile-progress"><span style="width:' + stats.percent + '%"></span></div>' +
        '<label class="ac-presence-setting"><input id="ac-profile-online" type="checkbox" ' + (online ? "checked" : "") + '><span><strong>Aparecer en línea en el chat</strong><small>Desactivado por defecto. Puedes cambiarlo cuando quieras.</small></span></label>' +
        '<p class="ac-profile-points-note">Cada lección terminada suma 5 puntos y cada actividad 10. Son puntos educativos de Aula Conjunta; no son efectivo ni saldo retirable de Wallet.</p>' +
        '<div class="ac-sheet-actions"><a href="/estudio" class="ac-sheet-primary"><i class="fa-solid fa-graduation-cap"></i> Mi estudio</a><button type="button" class="ac-sheet-secondary" id="ac-profile-feedback"><i class="fa-regular fa-comment-dots"></i> Sugerencias o comentarios</button><button type="button" class="ac-sheet-logout" id="ac-profile-logout">Cerrar sesión</button></div>' +
      '</section>';
    overlay.classList.add("is-open");
    document.body.classList.add("ac-native-modal-open");
    overlay.querySelector("[data-sheet-close]").addEventListener("click", closeNativeSheet);
    overlay.addEventListener("click", function (event) { if (event.target === overlay) closeNativeSheet(); }, { once: true });
    overlay.querySelector("#ac-profile-online").addEventListener("change", function () {
      try { if (emailKey) localStorage.setItem(onlineKey, this.checked ? "true" : "false"); } catch (_) {}
      this.closest("label").classList.toggle("is-enabled", this.checked);
      window.dispatchEvent(new CustomEvent("ac-chat-presence-changed", { detail: { online: this.checked } }));
    });
    overlay.querySelector("#ac-profile-feedback").addEventListener("click", openFeedbackSheet);
    overlay.querySelector("#ac-profile-logout").addEventListener("click", function () { closeNativeSheet(); if (salir) salir.click(); });
  }

  function escapeFloat(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function closeNativeSheet() {
    var overlay = document.getElementById("ac-profile-sheet");
    if (overlay) overlay.classList.remove("is-open");
    var feedback = document.getElementById("ac-feedback-sheet");
    if (feedback) feedback.classList.remove("is-open");
    document.body.classList.remove("ac-native-modal-open");
  }

  function openFeedbackSheet() {
    closeNativeSheet();
    var user = leer(LS_USUARIO) || {};
    var overlay = document.getElementById("ac-feedback-sheet");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "ac-feedback-sheet";
      overlay.className = "ac-native-overlay";
      document.body.appendChild(overlay);
    }
    overlay.innerHTML =
      '<section class="ac-native-sheet-card ac-feedback-card" role="dialog" aria-modal="true" aria-labelledby="ac-feedback-title">' +
        '<button type="button" class="ac-sheet-close" data-feedback-close aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button>' +
        '<p class="ac-sheet-eyebrow">RTK HELP CENTER</p><h2 id="ac-feedback-title">Cuéntanos qué podemos mejorar</h2><p class="ac-feedback-lead">Tus sugerencias y comentarios llegan al equipo de soporte de Aula Conjunta.</p>' +
        '<form id="ac-feedback-form" class="ac-feedback-form">' +
          '<label>Nombre<input name="name" maxlength="100" required value="' + escapeFloat(user.nombre || "") + '"></label>' +
          '<label>Correo<input name="email" type="email" maxlength="180" required value="' + escapeFloat(user.correo || "") + '"></label>' +
          '<label>Tipo de comentario<select name="category"><option>Sugerencia</option><option>Problema o error</option><option>Contenido de un curso</option><option>Diseño y navegación</option><option>Otro comentario</option></select></label>' +
          '<label>Asunto<input name="subject" maxlength="160" required placeholder="¿Qué te gustaría compartir?"></label>' +
          '<label>Mensaje<textarea name="message" rows="5" minlength="15" maxlength="5000" required placeholder="Cuéntanos con detalle qué funciona o qué podemos mejorar…"></textarea></label>' +
          '<p class="ac-feedback-status" id="ac-feedback-status" role="status" aria-live="polite"></p>' +
          '<button class="ac-sheet-primary" type="submit"><i class="fa-regular fa-paper-plane"></i> Enviar al Help Center</button>' +
        '</form></section>';
    overlay.classList.add("is-open");
    document.body.classList.add("ac-native-modal-open");
    overlay.querySelector("[data-feedback-close]").addEventListener("click", closeNativeSheet);
    overlay.addEventListener("click", function (event) { if (event.target === overlay) closeNativeSheet(); }, { once: true });
    overlay.querySelector("#ac-feedback-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var feedbackForm = event.currentTarget;
      var formData = new FormData(feedbackForm);
      var status = overlay.querySelector("#ac-feedback-status");
      var submit = feedbackForm.querySelector('button[type="submit"]');
      submit.disabled = true;
      status.textContent = "Enviando tu comentario…";
      fetch("https://rtk-help-center.vercel.app/api/tickets", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          project_slug: "aulaconjunta", name: formData.get("name"), email: formData.get("email"),
          phone: "No proporcionado", category: formData.get("category"), subject: formData.get("subject"),
          message: formData.get("message"), source_url: window.location.href,
          source_title: document.title, priority: "normal"
        })
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok || !data.ticket || !data.ticket.ticket_code) throw new Error(data.error || "No se pudo registrar el comentario.");
          status.textContent = "¡Gracias! Tu comentario quedó registrado como " + data.ticket.ticket_code + ".";
          feedbackForm.reset();
          submit.disabled = false;
        });
      }).catch(function (error) {
        status.textContent = error.message || "No se pudo enviar. Inténtalo de nuevo.";
        submit.disabled = false;
      });
    });
  }

  function setupFloatingActions() {
    if (!document.getElementById("ac-native-sheet-style")) {
      var style = document.createElement("style");
      style.id = "ac-native-sheet-style";
      style.textContent =
        ".ac-native-overlay{position:fixed;inset:0;z-index:1300;display:flex;align-items:flex-end;justify-content:center;padding:18px;background:rgba(9,17,32,.52);backdrop-filter:blur(7px);opacity:0;visibility:hidden;transition:opacity .24s,visibility .24s}.ac-native-overlay.is-open{opacity:1;visibility:visible}.ac-native-sheet-card{position:relative;width:min(100%,520px);max-height:min(88vh,780px);overflow:auto;padding:26px;border:1px solid rgba(255,255,255,.55);border-radius:26px 26px 20px 20px;background:#fff;color:#15213a;box-shadow:0 25px 80px rgba(0,0,0,.28);transform:translateY(28px) scale(.985);transition:transform .28s cubic-bezier(.2,.8,.2,1)}.ac-native-overlay.is-open .ac-native-sheet-card{transform:translateY(0) scale(1)}.ac-sheet-close{position:absolute;right:15px;top:14px;width:38px;height:38px;border:0;border-radius:12px;background:#f0f3f7;color:#33415b;font-size:18px;cursor:pointer}.ac-sheet-eyebrow{margin:0 0 5px;color:#6d8d32;font-size:10px;font-weight:800;letter-spacing:.11em}.ac-profile-heading{display:flex;align-items:center;gap:14px;padding:10px 42px 20px 0}.ac-profile-heading>img,.ac-profile-placeholder{width:66px;height:66px;flex:0 0 66px;border-radius:22px;object-fit:cover;background:#eaf3dc}.ac-profile-placeholder{display:grid;place-items:center;color:#5b7a25;font-size:25px}.ac-profile-heading h2{margin:0 0 4px;font-size:21px;line-height:1.2}.ac-profile-heading p:last-child{margin:0;color:#68758a;font-size:13px;overflow-wrap:anywhere}.ac-profile-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.ac-profile-stats>div{display:grid;gap:4px;min-width:0;padding:13px 10px;border:1px solid #e6ebdf;border-radius:15px;background:#f8faf5}.ac-profile-stats strong{font-size:18px;line-height:1.15;color:#243753;overflow-wrap:anywhere}.ac-profile-stats span{font-size:10px;color:#67758a}.ac-profile-progress{height:8px;margin:13px 0 18px;overflow:hidden;border-radius:9px;background:#e8edf1}.ac-profile-progress span{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#97ca3f,#00a9af);transition:width .4s}.ac-presence-setting{display:flex;align-items:center;gap:11px;padding:14px;border:1px solid #e1e8d9;border-radius:15px;background:#f7faef;cursor:pointer}.ac-presence-setting input{width:20px;height:20px;accent-color:#6d9628;flex:0 0 20px}.ac-presence-setting span{display:grid;gap:3px}.ac-presence-setting strong{font-size:13px}.ac-presence-setting small{font-size:11px;color:#6a768a}.ac-profile-points-note{font-size:11px;line-height:1.45;color:#68758a}.ac-sheet-actions{display:grid;gap:9px;margin-top:15px}.ac-sheet-primary,.ac-sheet-secondary,.ac-sheet-logout{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:46px;padding:11px 14px;border-radius:13px;font:700 13px/1.2 system-ui,sans-serif;text-decoration:none;cursor:pointer}.ac-sheet-primary{border:0;background:#172542;color:#fff}.ac-sheet-secondary{border:1px solid #dce5d4;background:#edf5e3;color:#36531a}.ac-sheet-logout{border:1px solid #e7e9ee;background:#fff;color:#677286}.ac-feedback-lead{margin:0 0 16px;color:#647187;font-size:13px;line-height:1.45}.ac-feedback-form{display:grid;gap:11px}.ac-feedback-form label{display:grid;gap:5px;color:#38465e;font-size:12px;font-weight:700}.ac-feedback-form input,.ac-feedback-form select,.ac-feedback-form textarea{width:100%;min-width:0;padding:11px 12px;border:1px solid #dce3ec;border-radius:11px;background:#fff;color:#1c2940;font:13px system-ui,sans-serif;outline:0}.ac-feedback-form input:focus,.ac-feedback-form select:focus,.ac-feedback-form textarea:focus{border-color:#80a83f;box-shadow:0 0 0 3px #97ca3f25}.ac-feedback-form textarea{resize:vertical}.ac-feedback-status{min-height:18px;margin:0;color:#4b6827;font-size:12px;line-height:1.4}body.ac-native-modal-open{overflow:hidden}@media(min-width:680px){.ac-native-overlay{align-items:center}.ac-native-sheet-card{border-radius:24px}}@media(max-width:430px){.ac-native-sheet-card{padding:22px 18px 18px;border-radius:22px 22px 16px 16px}.ac-profile-stats>div{padding:11px 7px}.ac-profile-stats strong{font-size:16px}}@media(prefers-reduced-motion:reduce){.ac-native-overlay,.ac-native-sheet-card,.ac-profile-progress span{transition:none}}";
      document.head.appendChild(style);
    }
    renderFloatingActions();
    document.addEventListener("keydown", function (event) { if (event.key === "Escape") closeNativeSheet(); });
    document.addEventListener("ac-promo-balance-updated", function () { addLearningRewardsBanner(); });
  }

  setupFloatingActions();
  pintarUsuario();


  function mostrarSesion(user) {
    if (!user || !user.id) return;
    var name = user.nombre || user.usuario || user.email || "usuario";
    var cuentaCambio = activarCuentaPorCorreo(user.email);
    var photo = String(user.foto || user.photo || user.avatar || "");
    if (!/^https:\/\//i.test(photo)) photo = "";
    guardar(LS_USUARIO, { nombre: name, correo: user.email || "", foto: photo, proveedor: "routicket" });
    pintarUsuario();
    /* C4: wallet + pro + sync en paralelo, un solo repintado al final. Los
       cargadores pintan de inicio el estado en caché (o neutro) y devuelven
       su estado final sin pintarlo; aquí se pinta todo junto una sola vez. */
    var walletP = cargarWalletRouticket({ pintarAlFinal: false });
    var proP = cargarProRouticket({ pintarAlFinal: false });
    window.dispatchEvent(new CustomEvent("ac-routicket-session-ready"));
    if (loginLink) { loginLink.hidden = true; loginLink.removeAttribute("aria-busy"); }
    var cloudStatus = document.getElementById("ac-cloud-status");
    if (!cloudStatus && document.getElementById("area-usuario")) {
      cloudStatus = document.createElement("span");
      cloudStatus.id = "ac-cloud-status";
      cloudStatus.className = "ac-cloud-status";
      cloudStatus.setAttribute("role", "status");
      document.getElementById("area-usuario").appendChild(cloudStatus);
    }
    if (cloudStatus) cloudStatus.textContent = "Sincronizando…";
    if (cuentaCambio) {
      if (!goToSavedReturnPath()) window.location.reload();
      return;
    }
    var syncP = queueCloudSync(true);
    Promise.all([walletP, proP, syncP]).then(function (resultados) {
      pintarWalletEstado(resultados[0]);
      pintarProEstado(resultados[1]);
    }).catch(function () {});
  }
  function actualizarNodoWallet(node, label, ariaLabel, title, needsScope, needsLogin) {
    if (!node) return;
    var text = node.querySelector("span");
    if (text && text.textContent !== label) text.textContent = label;
    node.setAttribute("aria-label", ariaLabel);
    node.title = title;
    node.dataset.needsScope = needsScope ? "true" : "false";
    node.dataset.needsLogin = needsLogin ? "true" : "false";
  }
  var WALLET_HIDE_KEY = "ac-wallet-hide-balance";
  function walletBalanceHidden() {
    try { return localStorage.getItem(WALLET_HIDE_KEY) === "true"; } catch (_) { return false; }
  }
  function actualizarWalletVisibilityToggle(toggle) {
    if (!toggle) return;
    var hidden = walletBalanceHidden();
    toggle.innerHTML = '<i class="fa-solid ' + (hidden ? "fa-eye" : "fa-eye-slash") + '" aria-hidden="true"></i>';
    toggle.setAttribute("aria-label", hidden ? "Mostrar saldo de Wallet" : "Ocultar saldo de Wallet");
    toggle.title = hidden ? "Mostrar saldo" : "Ocultar saldo";
    toggle.setAttribute("aria-pressed", hidden ? "true" : "false");
  }
  function mostrarSaldoWalletSidebar(balance) {
    var button = document.getElementById("ac-wallet-sidebar");
    if (!button) return;
    var text = button.querySelector("span");
    var labelSidebar = walletBalanceHidden() ? "Wallet · ••••••" : "Wallet · " + balance;
    if (text && text.textContent !== labelSidebar) text.textContent = labelSidebar;
    button.setAttribute("aria-label", walletBalanceHidden() ? "Saldo de Routicket oculto. Mostrarlo con el botón junto a Wallet." : "Saldo de Routicket: " + balance + ". Solo lectura.");
    button.title = walletBalanceHidden() ? "Saldo oculto" : "Saldo Routicket · solo lectura";
    button.dataset.balance = balance;
    var topbarChip = document.getElementById("ac-wallet-chip");
    if (topbarChip) {
      topbarChip.setAttribute("aria-label", walletBalanceHidden() ? "Saldo de Routicket oculto" : "Saldo de Routicket: " + balance + ". Solo lectura.");
      topbarChip.title = walletBalanceHidden() ? "Saldo oculto" : "Saldo Routicket · solo lectura";
    }
  }
  function crearWalletSidebar() {
    var nav = document.querySelector(".sidebar nav");
    if (!nav) return null;
    var button = document.getElementById("ac-wallet-sidebar");
    if (!button) {
      var wallet = document.createElement("div");
      wallet.className = "ac-wallet-sidebar-wrap";
      button = document.createElement("button");
      button.id = "ac-wallet-sidebar";
      button.className = "ac-wallet-sidebar";
      button.type = "button";
      button.innerHTML = '<i class="fa-solid fa-wallet" aria-hidden="true"></i><span>Wallet Routicket</span>';
      button.addEventListener("click", function () {
        if (button.dataset.needsScope === "true" || button.dataset.needsLogin === "true") {
          window.startRouticketLogin().catch(function () { window.alert("No se pudo conectar con Routicket. Inténtalo otra vez."); });
        } else {
          window.location.assign("https://routicket.com/plugins/bank2/user/fondos.php");
        }
      });
      var toggle = document.createElement("button");
      toggle.id = "ac-wallet-visibility";
      toggle.className = "ac-wallet-visibility";
      toggle.type = "button";
      toggle.addEventListener("click", function () {
        try { localStorage.setItem(WALLET_HIDE_KEY, walletBalanceHidden() ? "false" : "true"); } catch (_) {}
        actualizarWalletVisibilityToggle(toggle);
        if (button.dataset.balance) mostrarSaldoWalletSidebar(button.dataset.balance);
      });
      actualizarWalletVisibilityToggle(toggle);
      wallet.append(button, toggle);
      var brand = document.querySelector(".sidebar > .brand");
      if (brand && brand.nextSibling) brand.parentNode.insertBefore(wallet, brand.nextSibling);
      else nav.parentNode.insertBefore(wallet, nav);
    }
    return button;
  }
  /* C4: pinta el chip de Wallet (topbar + sidebar) desde un estado. Solo
     escribe en el DOM si el texto cambió, para no repintar por oleadas. */
  function pintarWalletEstado(estado) {
    if (!estado) return;
    var chip = document.getElementById("ac-wallet-chip");
    var sidebarChip = document.getElementById("ac-wallet-sidebar");
    var html = '<i class="fa-solid ' + estado.icon + '" aria-hidden="true"></i><span>' + estado.label + "</span>";
    [chip, sidebarChip].forEach(function (node) {
      pintarNodoSiCambia(node, html, estado.aria, estado.title);
      actualizarNodoWallet(node, estado.label, estado.aria, estado.title, estado.needsScope, estado.needsLogin);
    });
    if (estado.balance) mostrarSaldoWalletSidebar(estado.balance);
  }
  function cargarWalletRouticket(opciones) {
    var pintarAlFinal = !(opciones && opciones.pintarAlFinal === false);
    var area = document.getElementById("area-usuario");
    var sidebarChip = crearWalletSidebar();
    if (!area && !sidebarChip) return Promise.resolve(null);
    var chip = document.getElementById("ac-wallet-chip");
    if (area && !chip) {
      chip = document.createElement("button");
      chip.id = "ac-wallet-chip";
      chip.className = "ac-wallet-chip";
      chip.type = "button";
      chip.setAttribute("aria-live", "polite");
      chip.addEventListener("click", function () {
        if (chip.dataset.needsScope === "true" || chip.dataset.needsLogin === "true") window.startRouticketLogin().catch(function () {
          window.alert("No se pudo actualizar el permiso de Wallet. Inténtalo otra vez.");
        });
        else window.location.assign("https://routicket.com/plugins/bank2/user/fondos.php");
      });
      area.appendChild(chip);
    }
    /* Estado inicial: el último conocido en caché, o neutro estable ("Wallet",
       sin "consultando"). El texto final solo cambia si el fetch responde
       con un valor distinto al guardado. */
    var walletCache = leerCacheJSON(LS_WALLET_CACHE);
    var estadoInicialWallet = walletCache || { icon: "fa-wallet", label: "Wallet", aria: "Wallet de Routicket", title: "Wallet de Routicket", needsScope: false, needsLogin: false, balance: null };
    pintarWalletEstado(estadoInicialWallet);
    var tokens;
    try { tokens = JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { tokens = {}; }
    if (!tokens.access_token) {
      var estadoSinSesion = { icon: "fa-link", label: "Conectar Wallet", aria: "Conectar Routicket para consultar tu Wallet", title: "Conectar Routicket para consultar tu Wallet", needsScope: false, needsLogin: true, balance: null };
      guardarCacheJSONSiCambia(LS_WALLET_CACHE, estadoSinSesion);
      if (pintarAlFinal) pintarWalletEstado(estadoSinSesion);
      return Promise.resolve(estadoSinSesion);
    }
    return fetch("/api/aula-conjunta?action=wallet", {
      headers: { Authorization: "Bearer " + tokens.access_token, Accept: "application/json" }, cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        var estado;
        if (response.status === 403 && data.error === "wallet_scope_required") {
          estado = { icon: "fa-link", label: "Autorizar Wallet", aria: "Autorizar consulta de Wallet", title: "Autorizar Wallet", needsScope: true, needsLogin: false, balance: null };
        } else if (response.status === 401) {
          estado = { icon: "fa-link", label: "Conectar Wallet", aria: "Conectar Routicket para consultar tu Wallet", title: "La sesión venció. Vuelve a conectar Wallet.", needsScope: false, needsLogin: true, balance: null };
        } else if (!response.ok || !data.ok) {
          throw new Error("wallet_unavailable");
        } else {
          var balance = new Intl.NumberFormat("es-MX", { style: "currency", currency: data.currency || "MXN" }).format(data.balance);
          estado = { icon: "fa-wallet", label: "Wallet · " + balance, aria: "Saldo de Routicket: " + balance + ". Solo lectura.", title: "Saldo Routicket · solo lectura", needsScope: false, needsLogin: false, balance: balance };
        }
        guardarCacheJSONSiCambia(LS_WALLET_CACHE, estado);
        if (pintarAlFinal) pintarWalletEstado(estado);
        return estado;
      });
    }).catch(function () {
      var estadoError = { icon: "fa-wallet", label: "Wallet Routicket", aria: "Wallet Routicket no disponible", title: "No se pudo consultar el saldo. Intenta de nuevo más tarde.", needsScope: false, needsLogin: false, balance: null };
      if (pintarAlFinal) pintarWalletEstado(estadoError);
      return estadoError;
    });
  }
  cargarWalletRouticket();
  var PILOT_COURSES = {
    "de-cero-a-vender": "De cero a vender con tu negocio",
    "muse-de-0-a-100": "Tu asistente de IA de 0 a 100",
    "automatizacion-con-muse": "Automatización con tu asistente de IA",
    "marketing-redes-sociales": "Marketing en redes sociales",
    "campanas-publicitarias": "Campañas publicitarias",
    "ventas-whatsapp-marketplace": "Ventas por WhatsApp y compraventa",
    "routicket-para-negocios": "Negocios locales: menús, reservas y mapa",
    "contabilidad-basica": "Contabilidad básica para empezar un negocio",
    "excel-desde-cero": "Excel desde cero",
    "integraciones-mercado-pago-libre": "Integraciones con Mercado Pago y Mercado Libre"
  };
  function currentTokens() {
    try { return JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { return {}; }
  }
  function purchaseRequestKey(slug) {
    var keyName = "ac-course-purchase-key-" + slug;
    var value = sessionStorage.getItem(keyName);
    if (!value) {
      value = window.crypto && crypto.randomUUID ? crypto.randomUUID() : (String(Date.now()) + Math.random().toString(36).slice(2));
      value = value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 80);
      sessionStorage.setItem(keyName, value);
    }
    return value;
  }
  function purchaseNote(button, message, kind) {
    var parent = button && button.parentElement;
    if (!parent) return;
    var note = parent.querySelector(".ac-buy-note");
    if (!note) {
      note = document.createElement("small");
      note.className = "ac-buy-note";
      parent.appendChild(note);
    }
    note.textContent = message;
    note.dataset.state = kind || "";
  }
  function setPurchaseButton(button, label, state, disabled) {
    button.textContent = label;
    button.dataset.accessState = state;
    button.disabled = Boolean(disabled);
    button.setAttribute("aria-label", label + " · " + (PILOT_COURSES[button.dataset.courseSlug] || "curso"));
  }
  function ensurePurchaseButton(slug) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "btn ac-buy-button";
    button.dataset.courseSlug = slug;
    setPurchaseButton(button, "Comprar · $10 MXN", "unverified", false);
    button.addEventListener("click", function () { iniciarCompraCurso(button); });
    return button;
  }
  function ensurePurchaseHistory() {
    var panel = document.getElementById("ac-purchase-history");
    if (panel) return panel;
    var catalog = document.getElementById("catalogo");
    if (!catalog || !catalog.hasAttribute("data-historial-compras")) return null;
    panel = document.createElement("section");
    panel.id = "ac-purchase-history";
    panel.className = "ac-purchase-history";
    panel.setAttribute("aria-labelledby", "ac-purchase-history-title");
    var heading = document.createElement("h2");
    heading.id = "ac-purchase-history-title";
    heading.textContent = "Mis compras";
    var content = document.createElement("div");
    content.className = "ac-purchase-history-list";
    content.setAttribute("aria-live", "polite");
    var message = document.createElement("p");
    message.className = "ac-purchase-history-message";
    message.textContent = "Conecta tu cuenta Routicket para consultar tus cursos comprados.";
    panel.append(heading, content, message);
    var priceNote = catalog.querySelector(".ac-price-note");
    if (priceNote && priceNote.nextSibling) catalog.insertBefore(panel, priceNote.nextSibling);
    else catalog.insertBefore(panel, catalog.firstChild);
    return panel;
  }
  function renderPurchaseHistory(history) {
    var panel = ensurePurchaseHistory();
    if (!panel) return;
    var list = panel.querySelector(".ac-purchase-history-list");
    var message = panel.querySelector(".ac-purchase-history-message");
    list.replaceChildren();
    if (!Array.isArray(history) || !history.length) {
      message.textContent = "Aún no hay cursos comprados en esta cuenta.";
      return;
    }
    message.textContent = "Acceso permanente · pagos verificados en Wallet Routicket.";
    history.forEach(function (purchase) {
      if (!purchase || !PILOT_COURSES[purchase.courseSlug]) return;
      var row = document.createElement("article");
      row.className = "ac-purchase-history-item";
      var details = document.createElement("div");
      var title = document.createElement("strong");
      title.textContent = purchase.title || PILOT_COURSES[purchase.courseSlug];
      details.appendChild(title);
      var meta = document.createElement("small");
      var purchasedDate = purchase.purchasedAt ? new Date(purchase.purchasedAt) : null;
      var dateLabel = purchasedDate && !Number.isNaN(purchasedDate.getTime())
        ? new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" }).format(purchasedDate)
        : "Fecha registrada";
      meta.textContent = dateLabel + " · $" + (Number(purchase.price) || 10).toFixed(2) + " MXN · " + (purchase.purchaseId || "Compra confirmada");
      details.appendChild(meta);
      var open = document.createElement("button");
      open.type = "button";
      open.className = "btn ac-history-open";
      open.textContent = "Abrir curso";
      open.addEventListener("click", function () {
        var auth = currentTokens();
        if (!auth.access_token) { window.location.assign("/oauth-login"); return; }
        open.disabled = true;
        open.textContent = "Verificando acceso…";
        verificarVistaCurso(purchase.courseSlug, auth.access_token).then(function () {
          window.location.assign("/" + purchase.courseSlug);
        }).catch(function () {
          open.disabled = false;
          open.textContent = "Reintentar apertura";
          message.textContent = "No pudimos cargar el curso. Tu compra sigue guardada; vuelve a intentar en unos segundos.";
        });
      });
      row.append(details, open);
      list.appendChild(row);
    });
  }
  function verificarVistaCurso(slug, accessToken) {
    return fetch("/api/aula-conjunta?action=course-access", {
      headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
      credentials: "same-origin", cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error(data.error || "course_access_unavailable");
        var owned = Array.isArray(data.purchasedCourses) && data.purchasedCourses.indexOf(slug) !== -1;
        if (!data.active && !owned) throw new Error("course_access_not_saved");
        return fetch("/api/aula-conjunta?action=course-content&page=" + encodeURIComponent(slug + ".html"), {
          credentials: "same-origin", cache: "no-store", headers: { Accept: "text/html" }
        });
      });
    }).then(function (response) {
      if (!response.ok || !(response.headers.get("content-type") || "").toLowerCase().includes("text/html")) {
        throw new Error("course_content_unavailable");
      }
      return response.text();
    }).then(function (html) {
      if (html.length < 1000 || !/<body\b/i.test(html) || !/<\/html>/i.test(html)) throw new Error("course_content_invalid");
      return true;
    });
  }
  function actualizarEstadoCompras() {
    var buttons = Array.from(document.querySelectorAll(".ac-buy-button[data-course-slug]"));
    var auth = currentTokens();
    if (!auth.access_token) {
      buttons.forEach(function (button) { setPurchaseButton(button, "Comprar · $10 MXN", "unverified", false); });
      return;
    }
    fetch("/api/aula-conjunta?action=course-access", {
      headers: { Authorization: "Bearer " + auth.access_token, Accept: "application/json" }, cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error(data.error || "course_access_unavailable");
        var owned = new Set(Array.isArray(data.purchasedCourses) ? data.purchasedCourses : []);
        if (Number.isInteger(data.promoBalanceCents)) {
          var previousPromo = localStorage.getItem("ac-promo-balance-cents");
          localStorage.setItem("ac-promo-balance-cents", String(data.promoBalanceCents));
          if (previousPromo !== String(data.promoBalanceCents)) window.dispatchEvent(new CustomEvent("ac-promo-balance-updated", { detail: { balanceCents: data.promoBalanceCents } }));
        }
        renderPurchaseHistory(data.purchaseHistory || []);
        buttons.forEach(function (button) {
          var slug = button.dataset.courseSlug;
          if (data.active || owned.has(slug)) {
            setPurchaseButton(button, data.active ? "Abrir con acceso Premium" : "Comprado · Abrir curso", "owned", false);
            purchaseNote(button, data.active ? "Tu acceso activo incluye este curso." : "Acceso permanente confirmado. Revisa el método de pago en tu historial.", "success");
          } else {
            setPurchaseButton(button, "Comprar · $10 MXN", "unowned", false);
            purchaseNote(button, "Crédito promocional primero; si no alcanza, se usa Wallet Routicket. Acceso permanente.", "");
          }
        });
      });
    }).catch(function () {
      renderPurchaseHistory([]);
      var panel = ensurePurchaseHistory();
      if (panel) {
        var historyMessage = panel.querySelector(".ac-purchase-history-message");
        if (historyMessage) historyMessage.textContent = "No se pudo consultar el historial. Pulsa un botón para reintentar la verificación; no se realizará ningún cobro.";
      }
      buttons.forEach(function (button) {
        setPurchaseButton(button, "Reintentar verificación", "verify", false);
        purchaseNote(button, "Estamos comprobando el acceso con Routicket. Este botón no cobrará.", "error");
      });
    });
  }
  function iniciarCompraCurso(button) {
    var slug = button.dataset.courseSlug;
    if (!PILOT_COURSES[slug] || button.disabled) return;
    if (button.dataset.accessState === "owned") {
      var ownedAuth = currentTokens();
      if (!ownedAuth.access_token) { window.location.assign("/oauth-login"); return; }
      setPurchaseButton(button, "Verificando acceso…", "owned", true);
      verificarVistaCurso(slug, ownedAuth.access_token).then(function () {
        window.location.assign("/" + slug);
      }).catch(function () {
        setPurchaseButton(button, "Reintentar apertura", "owned", false);
        purchaseNote(button, "Tu compra está confirmada, pero el contenido no respondió. Intenta abrirlo de nuevo; no se hará otro cobro.", "error");
      });
      return;
    }
    if (button.dataset.accessState === "verify") {
      actualizarEstadoCompras();
      return;
    }
    var auth = currentTokens();
    if (!auth.access_token) {
      if (window.startRouticketLogin) window.startRouticketLogin().catch(function () { window.alert("No se pudo iniciar sesión con Routicket."); });
      else window.location.assign("/oauth-login");
      return;
    }
    if (!window.confirm("Comprar “" + PILOT_COURSES[slug] + "” por $10 MXN. Se usará primero tu crédito promocional de Aula Conjunta si alcanza; si no, se cobrará desde tu Wallet Routicket. El acceso será permanente.")) return;

    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    purchaseNote(button, "Verificando tu crédito promocional y preparando el pago seguro de $10 MXN…", "pending");
    fetch("/api/aula-conjunta?action=course-purchase", {
      method: "POST", headers: {
        Authorization: "Bearer " + auth.access_token,
        "Content-Type": "application/json", Accept: "application/json"
      },
      body: JSON.stringify({ courseSlug: slug, idempotencyKey: purchaseRequestKey(slug) }),
      credentials: "same-origin", cache: "no-store"
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) { return { response: response, data: data }; });
    }).then(function (result) {
      var data = result.data;
      if (result.response.ok && data.ok && (data.purchaseId || data.alreadyAccessible || data.alreadyPurchased)) {
        sessionStorage.removeItem("ac-course-purchase-key-" + slug);
        if (Number.isInteger(data.promoBalanceCents)) {
          localStorage.setItem("ac-promo-balance-cents", String(data.promoBalanceCents));
          window.dispatchEvent(new CustomEvent("ac-promo-balance-updated", { detail: { balanceCents: data.promoBalanceCents } }));
        }
        if (data.paymentMethod === "routicket-wallet") cargarWalletRouticket();
        if (window.queueAulaCloudSync) window.queueAulaCloudSync(true);
        setPurchaseButton(button, "Pago confirmado · verificando curso…", "owned", true);
        var paymentMessage = data.paymentMethod === "aula-promo-credit"
          ? "Curso pagado con crédito promocional. Tu Wallet Routicket no fue descontada."
          : data.alreadyAccessible ? "Tu plan ya incluye este curso." : "Pago confirmado con Wallet Routicket.";
        purchaseNote(button, paymentMessage + " Verificando el contenido…", "pending");
        verificarVistaCurso(slug, auth.access_token).then(function () {
          sessionStorage.removeItem("ac-course-purchase-key-" + slug);
          purchaseNote(button, paymentMessage + " Acceso permanente verificado. Abriendo curso…", "success");
          window.location.assign("/" + slug);
        }).catch(function () {
          setPurchaseButton(button, "Abrir curso · compra confirmada", "owned", false);
          purchaseNote(button, "El pago quedó registrado, pero la vista aún no respondió. No vuelvas a pagar; pulsa aquí para intentar abrirla de nuevo.", "error");
        });
        return;
      }
      if (data.error === "insufficient_funds") {
        var balance = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(Number(data.balance) || 0);
        purchaseNote(button, "Saldo disponible " + balance + ". Agrega fondos en Routicket y vuelve a intentar.", "error");
        return;
      }
      if (data.error === "wallet_scope_required" || data.error === "oauth_session_expired") {
        purchaseNote(button, "Vuelve a conectar Routicket y autoriza Wallet para comprar.", "error");
        return;
      }
      purchaseNote(button, "No se pudo confirmar. Puedes reintentar; la misma solicitud no duplicará el cargo.", "error");
    }).catch(function () {
      purchaseNote(button, "No hubo confirmación del servidor. Reintenta con seguridad; se consultará la misma compra.", "error");
    }).finally(function () {
      button.removeAttribute("aria-busy");
      if (button.dataset.accessState !== "owned") button.disabled = false;
    });
  }
  function mostrarCursoRequerido() {
    var params = new URLSearchParams(window.location.search);
    var slug = params.get("curso-requerido");
    var catalog = document.getElementById("catalogo");
    if (!slug || !PILOT_COURSES[slug] || !catalog || catalog.querySelector(".ac-course-required")) return;
    var note = document.createElement("p");
    note.className = "ac-course-required";
    note.setAttribute("role", "status");
    note.textContent = "“" + PILOT_COURSES[slug] + "” requiere compra individual por $10 MXN o acceso Aula Premium. Puedes comprarlo aquí.";
    catalog.insertBefore(note, catalog.firstChild);
  }
  function agregarComprasPiloto() {
    document.querySelectorAll("#catalogo .mini-progreso[data-curso]").forEach(function (progress) {
      var slug = progress.getAttribute("data-curso");
      if (!PILOT_COURSES[slug]) return;
      var card = progress.closest(".card");
      if (!card) return;
      var actions = card.querySelector(".btn") && card.querySelector(".btn").parentElement;
      if (!actions) return;
      actions.classList.add("ac-card-actions");
      if (!card.querySelector(".ac-buy-button")) actions.appendChild(ensurePurchaseButton(slug));
    });
    var courseContent = document.querySelector("#actividades[data-curso], #examen[data-curso]");
    var slug = courseContent && courseContent.getAttribute("data-curso");
    if (!PILOT_COURSES[slug] || document.querySelector(".ac-buy-detail")) return;
    var main = document.querySelector("main");
    if (!main) return;
    var panel = document.createElement("section");
    panel.className = "ac-buy-detail";
    panel.setAttribute("aria-label", "Compra del curso");
    var heading = document.createElement("strong");
    heading.textContent = "Compra individual · $10 MXN · acceso permanente";
    panel.append(heading, ensurePurchaseButton(slug));
    var progress = main.querySelector(".progreso");
    if (progress) main.insertBefore(panel, progress);
    else main.insertBefore(panel, main.firstChild);
  }
  agregarComprasPiloto();
  ensurePurchaseHistory();
  mostrarCursoRequerido();
  actualizarEstadoCompras();
  window.addEventListener("ac-routicket-session-ready", actualizarEstadoCompras);
  /* C4: pinta el chip de Pro desde un estado. Solo escribe si el texto cambió. */
  function pintarProEstado(estado) {
    if (!estado) return;
    var chip = document.getElementById("ac-pro-chip");
    pintarNodoSiCambia(chip, '<i class="' + estado.iconClass + '" aria-hidden="true"></i><span>' + estado.label + "</span>", estado.aria, estado.title);
  }
  function cargarProRouticket(opciones) {
    var pintarAlFinal = !(opciones && opciones.pintarAlFinal === false);
    var area = document.getElementById("area-usuario");
    if (!area) return Promise.resolve(null);
    var chip = document.getElementById("ac-pro-chip");
    if (!chip) {
      chip = document.createElement("button");
      chip.id = "ac-pro-chip";
      chip.className = "ac-pro-chip";
      chip.type = "button";
      chip.setAttribute("aria-live", "polite");
      chip.addEventListener("click", function () { window.location.assign("https://routicket.com/pro"); });
      area.appendChild(chip);
    }
    /* Estado inicial: el último conocido en caché, o neutro estable
       ("Routicket Pro", sin "verificando"). */
    var proCache = leerCacheJSON(LS_PRO_CACHE);
    var estadoInicialPro = proCache || { iconClass: "fa-solid fa-star", label: "Routicket Pro", aria: "Routicket Pro", title: "Routicket Pro", active: null, expiresAt: null };
    pintarProEstado(estadoInicialPro);
    var tokens;
    try { tokens = JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { tokens = {}; }
    if (!tokens.access_token) return Promise.resolve(estadoInicialPro);
    return fetch("/api/aula-conjunta?action=pro-status", {
      headers: { Authorization: "Bearer " + tokens.access_token, Accept: "application/json" }, cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error("pro_status_unavailable");
        var estado;
        if (data.active) {
          estado = { iconClass: "fa-solid fa-star", label: "Routicket Pro activo", aria: "Suscripción Routicket Pro activa", title: data.expiresAt ? "Vigente hasta " + new Date(data.expiresAt).toLocaleDateString("es-MX") : "Suscripción Routicket Pro activa", active: true, expiresAt: data.expiresAt || null };
        } else {
          estado = { iconClass: "fa-regular fa-star", label: "Activar Routicket Pro", aria: "Ver planes Routicket Pro", title: "Una suscripción Routicket Pro vigente habilita los cursos y sus salas.", active: false, expiresAt: null };
        }
        guardarCacheJSONSiCambia(LS_PRO_CACHE, estado);
        if (pintarAlFinal) pintarProEstado(estado);
        return estado;
      });
    }).catch(function () {
      var estadoError = { iconClass: "fa-solid fa-star", label: "Pro · estado no disponible", aria: "Routicket Pro", title: "No se pudo verificar la suscripción con Routicket.", active: null, expiresAt: null };
      if (pintarAlFinal) pintarProEstado(estadoError);
      return estadoError;
    });
  }
  var cloudSyncTimer = null;
  var cloudSyncBusy = false;
  var cloudSyncAgain = false;
  function queueCloudSync(immediate) {
    if (!sessionStorage.getItem("ac-oauth-tokens")) return Promise.resolve(false);
    if (!immediate) {
      window.clearTimeout(cloudSyncTimer);
      cloudSyncTimer = window.setTimeout(function () { queueCloudSync(true); }, 900);
      return Promise.resolve(false);
    }
    if (cloudSyncBusy) { cloudSyncAgain = true; return Promise.resolve(false); }
    var tokens;
    try { tokens = JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { return Promise.resolve(false); }
    if (!tokens.access_token) return Promise.resolve(false);
    cloudSyncBusy = true;
    var localProgress = leer(LS_PROGRESO) || {};
    var localProgressEvents = leer(LS_PROGRESS_EVENTS) || {};
    Object.keys(localProgress).forEach(function (key) {
      if (localProgress[key] === true && !localProgressEvents[key]) {
        localProgressEvents[key] = { done: true, updatedAt: 1 };
      }
    });
    escribirLocalSiCambia(LS_PROGRESS_EVENTS, JSON.stringify(localProgressEvents));
    var localPoints = leer(LS_PUNTOS) || {};
    var localExams = leer(LS_EXAMS) || [];
    var beforeSnapshot = JSON.stringify({ p: localProgress, pts: localPoints, exams: localExams });
    var lastStep = leer(LS_LAST_STEP);
    var courseData = [];
    try { courseData = JSON.parse((document.getElementById("datos-cursos") || {}).textContent || "[]"); } catch (_) { courseData = []; }
    var totals = {};
    var courseTitles = {};
    courseData.forEach(function (course) {
      if (course && course.slug) {
        totals[course.slug] = Number(course.total) || 0;
        courseTitles[course.slug] = course.titulo || course.title || course.slug;
      }
    });
    var currentProgressBar = document.getElementById("progreso-curso");
    if (currentProgressBar) {
      var currentCourseSlug = currentProgressBar.getAttribute("data-curso") || "";
      var currentCourseTotal = Number(currentProgressBar.getAttribute("data-total")) || 0;
      var currentHeading = document.querySelector("main h1") || document.querySelector("h1");
      if (currentCourseSlug && currentCourseTotal) totals[currentCourseSlug] = currentCourseTotal;
      if (currentCourseSlug && currentHeading) courseTitles[currentCourseSlug] = currentHeading.textContent.trim();
    }
    return fetch("/api/aula-conjunta?action=sync", {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + tokens.access_token },
      body: JSON.stringify({
        progress: localProgress, progressEvents: localProgressEvents, points: localPoints,
        exams: localExams, lastStep: lastStep,
        remindersEnabled: localStorage.getItem("ac-reminders-enabled") === "true", progressEmailsEnabled: localStorage.getItem("ac-progress-emails-enabled") !== "false", courseTitles: courseTitles, totals: totals
      })
    }).then(function (response) {
      return response.json().then(function (data) {
        if (response.status === 409 && data.error === "capacity_reached") {
          throw new Error("Se completaron los 200 lugares de Aula Conjunta Premium.");
        }
        if (!response.ok || !data.ok) throw new Error(data.error || "No se pudo sincronizar.");
        var remote = data.student || {};
        if (Number.isInteger(remote.promoBalanceCents)) {
          /* C4: solo escribir y avisar si el saldo promocional cambió. */
          var promoCambio = false;
          try {
            if (localStorage.getItem("ac-promo-balance-cents") !== String(remote.promoBalanceCents)) promoCambio = true;
            if (localStorage.getItem("ac-promo-granted-at") !== String(remote.promoGrantedAt || "")) promoCambio = true;
          } catch (_) { promoCambio = true; }
          escribirLocalSiCambia("ac-promo-balance-cents", String(remote.promoBalanceCents));
          escribirLocalSiCambia("ac-promo-granted-at", String(remote.promoGrantedAt || ""));
          if (promoCambio) window.dispatchEvent(new CustomEvent("ac-promo-balance-updated", { detail: { balanceCents: remote.promoBalanceCents } }));
        }
        var mergedPoints = Object.assign({}, remote.points || {});
        Object.keys(localPoints).forEach(function (key) {
          mergedPoints[key] = Math.max(Number(mergedPoints[key]) || 0, Number(localPoints[key]) || 0);
        });
        var remoteExams = Array.isArray(remote.exams) ? remote.exams : [];
        var mergedProgress = remote.progress || {};
        /* C4: escribir en localStorage solo si el valor cambió, para no
           repintar el progreso si nada cambió. */
        escribirLocalSiCambia(LS_PROGRESO, JSON.stringify(mergedProgress));
        escribirLocalSiCambia(LS_PROGRESS_EVENTS, JSON.stringify(remote.progressEvents || localProgressEvents));
        escribirLocalSiCambia(LS_PUNTOS, JSON.stringify(mergedPoints));
        escribirLocalSiCambia(LS_EXAMS, JSON.stringify(remoteExams));
        var status = document.getElementById("ac-cloud-status");
        if (status && status.textContent !== "Sincronizado") status.textContent = "Sincronizado";
        var snapshot = JSON.stringify({ p: mergedProgress, pts: mergedPoints, exams: remoteExams });
        sessionStorage.setItem("ac-cloud-snapshot", snapshot);
        if (beforeSnapshot !== snapshot && sessionStorage.getItem("ac-cloud-refresh") !== "done") {
          sessionStorage.setItem("ac-cloud-refresh", "done");
          window.location.reload();
        }
      });
    }).catch(function (error) {
      var status = document.getElementById("ac-cloud-status");
      if (status) status.textContent = error.message.indexOf("200 lugares") !== -1 ? error.message : "Sin conexión · avance guardado en este dispositivo";
    }).finally(function () {
      cloudSyncBusy = false;
      if (cloudSyncAgain) { cloudSyncAgain = false; queueCloudSync(true); }
    });
  }
  window.queueAulaCloudSync = queueCloudSync;
  function pedirUsuario(accessToken, refreshToken, refreshTokenExpiresIn) {
    return fetch("/oauth/userinfo.php", {
      headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
      cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error("La sesión de Routicket venció.");
        return fetch("/api/aula-conjunta?action=login-session", {
          method: "POST", credentials: "same-origin",
          headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            refresh_token: refreshToken || "",
            refresh_token_expires_in: Number(refreshTokenExpiresIn) || undefined
          }), cache: "no-store"
        }).then(function (sessionResponse) {
          if (!sessionResponse.ok) throw new Error("No se pudo asegurar la sesión para tus cursos.");
          return sessionResponse.json().catch(function () { return {}; }).then(function (sessionData) {
            if (Number.isInteger(sessionData.student && sessionData.student.promoBalanceCents)) {
              try { localStorage.setItem("ac-promo-balance-cents", String(sessionData.student.promoBalanceCents)); } catch (_) {}
              window.dispatchEvent(new CustomEvent("ac-promo-balance-updated", { detail: { balanceCents: sessionData.student.promoBalanceCents } }));
            }
            mostrarSesion(data.user);
            return data.user;
          });
        });
      });
    });
  }

  function guardarTokens(tokens) {
    var saved = Object.assign({}, tokens, { expires_at: Date.now() + Number(tokens.expires_in || 0) * 1000 });
    sessionStorage.setItem("ac-oauth-tokens", JSON.stringify(saved));
    return saved;
  }

  function renovarSesionEnServidor(previousTokens) {
    return fetch("/api/aula-conjunta?action=session-refresh", {
      method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: "{}", cache: "no-store"
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        if (response.ok && data.access_token) {
          var nextTokens = guardarTokens(data);
          return pedirUsuario(nextTokens.access_token, nextTokens.refresh_token, nextTokens.refresh_token_expires_in);
        }
        if (response.status === 401 && data.error === "persistent_session_missing" && previousTokens && previousTokens.refresh_token) {
          return fetch("/oauth/token.php", {
            method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
              grant_type: "refresh_token", client_id: "rtk_60a42bedb5fd0081c46bdafb8cbd6bdf",
              refresh_token: previousTokens.refresh_token
            }), cache: "no-store"
          }).then(function (legacyResponse) {
            return legacyResponse.json().then(function (legacyData) {
              if (!legacyResponse.ok || !legacyData.access_token) throw new Error("La sesión de Routicket venció.");
              var nextTokens = guardarTokens(Object.assign({}, previousTokens, legacyData));
              return pedirUsuario(nextTokens.access_token, nextTokens.refresh_token, nextTokens.refresh_token_expires_in);
            });
          });
        }
        if (response.status === 401 && data.error !== "persistent_session_missing") {
          sessionStorage.removeItem("ac-oauth-tokens");
          sessionStorage.removeItem("ac-cloud-refresh");
          borrar(LS_USUARIO);
          pintarUsuario();
          return null;
        }
        if (response.status === 401 && data.error === "persistent_session_missing") return null;
        throw new Error(data.error || "No se pudo recuperar la sesión.");
      });
    });
  }

  function cargarSesion() {
    var raw = sessionStorage.getItem("ac-oauth-tokens");
    var tokens = null;
    try { tokens = raw ? JSON.parse(raw) : null; } catch (_) { sessionStorage.removeItem("ac-oauth-tokens"); }
    if (!tokens || !tokens.access_token) return renovarSesionEnServidor(null).catch(function () { return null; });
    var pendingLoginLink = document.querySelector(".link-routicket");
    if (pendingLoginLink) {
      pendingLoginLink.hidden = true;
      pendingLoginLink.setAttribute("aria-busy", "true");
    }
    var tokenStillFresh = Number(tokens.expires_at) > Date.now() + 30_000;
    if (tokenStillFresh) {
      return pedirUsuario(tokens.access_token, tokens.refresh_token, tokens.refresh_token_expires_in)
        .catch(function () { return renovarSesionEnServidor(tokens); })
        .catch(function () { return null; });
    }
    return renovarSesionEnServidor(tokens).catch(function () { return null; });
  }
  window.acSessionReady = cargarSesion();
  window.acSessionReady.catch(function () {});
  
  window.addEventListener("online", function () { queueCloudSync(true); });

  /* El callback se procesa una sola vez y se limpia de la barra de dirección. */
  var callback = new URLSearchParams(window.location.search);
  var authCode = callback.get("code");
  var authError = callback.get("error");
  if (authCode || authError || callback.has("state")) {
    var returnedState = callback.get("state");
    var expectedState = sessionStorage.getItem("ac-oauth-state");
    var verifier = sessionStorage.getItem("ac-oauth-verifier");
    var createdAt = Number(sessionStorage.getItem("ac-oauth-created"));
    sessionStorage.removeItem("ac-oauth-state");
    sessionStorage.removeItem("ac-oauth-verifier");
    sessionStorage.removeItem("ac-oauth-created");
    history.replaceState(null, "", window.location.pathname + window.location.hash);
    if (authError) {
      window.alert("Routicket canceló el acceso. Puedes intentarlo de nuevo.");
    } else if (!authCode || !expectedState || returnedState !== expectedState || !verifier || !createdAt || Date.now() - createdAt > 5 * 60 * 1000) {
      window.alert("La solicitud de acceso venció o no coincide. Inicia sesión de nuevo.");
    } else {
      fetch("/oauth/token.php", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          client_id: "rtk_60a42bedb5fd0081c46bdafb8cbd6bdf",
          code: authCode,
          redirect_uri: "https://aulaconjunta.vercel.app/",
          code_verifier: verifier
        })
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok || !data.access_token) throw new Error(data.error || "No se pudo completar el acceso.");
          var tokens = Object.assign({}, data, { expires_at: Date.now() + Number(data.expires_in || 0) * 1000 });
          sessionStorage.setItem("ac-oauth-tokens", JSON.stringify(tokens));
          return pedirUsuario(tokens.access_token, tokens.refresh_token, tokens.refresh_token_expires_in);
        });
      }).then(function () {
        goToSavedReturnPath();
      }).catch(function (error) {
        sessionStorage.removeItem("ac-oauth-return-path");
        window.alert(error.message || "No se pudo completar el acceso con Routicket.");
      });
    }
  }

  /* Progreso: lecciones + actividades cuentan como pasos. */
  function progreso() { return leer(LS_PROGRESO) || {}; }
  function puntos() { return leer(LS_PUNTOS) || {}; }
  function contarHechas(curso) {
    var p = progreso();
    var n = 0;
    for (var k in p) { if (p[k] && k.indexOf(curso + "-") === 0) n++; }
    return n;
  }
  function contarActividadesHechas(curso) {
    var p = progreso();
    var n = 0;
    for (var k in p) { if (p[k] && k.indexOf(curso + "-act-") === 0) n++; }
    return n;
  }
  function puntosDe(curso) { return (puntos()[curso] || 0); }

  function mostrarPuntosGanados(cantidad, motivo) {
    var toast = document.getElementById("ac-points-earned");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "ac-points-earned";
      toast.className = "ac-points-earned";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = "+" + cantidad + " puntos · " + motivo;
    toast.classList.remove("visible");
    void toast.offsetWidth;
    toast.classList.add("visible");
    if (toast._acTimer) window.clearTimeout(toast._acTimer);
    toast._acTimer = window.setTimeout(function () { toast.classList.remove("visible"); }, 2100);
  }

  function setLastStep(course, anchor) {
    if (!course || !anchor) return;
    var step = { course: course, anchor: anchor, updatedAt: Date.now() };
    guardar(LS_LAST_STEP, step);
    history.replaceState(null, "", location.pathname + location.search + "#" + encodeURIComponent(anchor));
  }

  /* Bloqueo secuencial: una lección solo se abre si todas las anteriores
     están terminadas. La primera lección siempre se puede abrir y las ya
     terminadas se pueden repasar. Es un bloqueo de experiencia (el texto
     sigue en el HTML); no es un bloqueo de pago. */
  function idsLecciones() {
    var ids = [];
    document.querySelectorAll(".camino details[data-leccion]").forEach(function (d) { ids.push(d.getAttribute("data-leccion")); });
    return ids;
  }
  function leccionBloqueada(id) {
    var ids = idsLecciones();
    var i = ids.indexOf(id);
    if (i < 0) return false;
    var p = progreso();
    if (p[id]) return false;
    for (var j = 0; j < i; j++) { if (!p[ids[j]]) return true; }
    return false;
  }
  function mostrarAvisoBloqueo() {
    var aviso = document.getElementById("ac-aviso-bloqueo");
    if (!aviso) {
      aviso = document.createElement("p");
      aviso.id = "ac-aviso-bloqueo";
      aviso.className = "ac-aviso-bloqueo";
      aviso.setAttribute("role", "status");
      var camino = document.querySelector(".camino");
      if (!camino || !camino.parentNode) return;
      camino.parentNode.insertBefore(aviso, camino);
    }
    aviso.textContent = "Primero termina la lección anterior para abrir esta.";
    aviso.hidden = false;
    if (aviso._acTimer) window.clearTimeout(aviso._acTimer);
    aviso._acTimer = window.setTimeout(function () { aviso.hidden = true; }, 5000);
  }

  /* Barra del curso + botones "Marcar como terminada". */
  var barra = document.getElementById("progreso-curso");
  var cursoActual = barra ? barra.getAttribute("data-curso") : null;
  var totalActual = barra ? (parseInt(barra.getAttribute("data-total"), 10) || 0) : 0;
  function pintarBarraCurso() {
    if (!barra) return;
    var n = contarHechas(cursoActual);
    var pct = calcularPorcentaje(n, totalActual);
    var relleno = barra.querySelector(".relleno");
    var texto = barra.querySelector(".progreso-texto");
    if (relleno) relleno.style.width = pct + "%";
    if (texto) texto.textContent = n + " de " + totalActual + " pasos terminados (" + pct + "%) · " + puntosDe(cursoActual) + " puntos";
  }
  function pintarBoton(b) {
    var hecho = !!progreso()[b.getAttribute("data-leccion")];
    b.textContent = hecho ? "\u2713 Terminada" : "Marcar como terminada";
    b.classList.toggle("hecha", hecho);
    b.disabled = hecho;
    var des = b.parentNode ? b.parentNode.querySelector('.btn-desmarcar[data-leccion="' + b.getAttribute("data-leccion") + '"]') : null;
    if (des) des.hidden = !hecho;
  }
  function avanzarALeccionSiguiente(idActual) {
    var detalles = Array.from(document.querySelectorAll(".camino details[data-leccion]"));
    var idx = -1;
    detalles.forEach(function (d, i) { if (d.getAttribute("data-leccion") === idActual) idx = i; });
    var siguiente = idx >= 0 ? detalles[idx + 1] : null;
    if (siguiente) {
      siguiente.open = true;
      setLastStep(cursoActual, siguiente.id);
      window.setTimeout(function () { siguiente.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
    } else {
      var acts = document.getElementById("actividades");
      if (acts) window.setTimeout(function () { acts.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
    }
  }
  if (barra) {
    document.querySelectorAll(".camino details[data-leccion]").forEach(function (detail) {
      var key = detail.getAttribute("data-leccion");
      detail.id = "leccion-" + key;
      detail.addEventListener("toggle", function () {
        if (!detail.open) return;
        if (leccionBloqueada(key)) { detail.open = false; mostrarAvisoBloqueo(); return; }
        setLastStep(cursoActual, detail.id);
      });
      var summary = detail.querySelector("summary");
      if (summary) summary.addEventListener("click", function (e) {
        if (!detail.open && leccionBloqueada(key)) { e.preventDefault(); mostrarAvisoBloqueo(); }
      });
    });
    document.querySelectorAll(".btn-leccion").forEach(function (b) {
      var idBtn = b.getAttribute("data-leccion");
      var des = document.createElement("button");
      des.type = "button";
      des.className = "btn-desmarcar";
      des.setAttribute("data-leccion", idBtn);
      des.textContent = "Desmarcar";
      des.title = "Quitar la marca de terminada de esta lección";
      des.hidden = true;
      des.addEventListener("click", function () {
        var p = progreso();
        delete p[idBtn];
        guardar(LS_PROGRESO, p);
        pintarBoton(b);
        pintarBarraCurso();
        pintarCamino();
      });
      if (b.parentNode) b.parentNode.insertBefore(des, b.nextSibling);
      pintarBoton(b);
      b.addEventListener("click", function () {
        var p = progreso();
        var id = b.getAttribute("data-leccion");
        if (p[id]) return;
        p[id] = true;
        guardar(LS_PROGRESO, p);
        var lessonRewards = leer(LS_LECCION_RECOMPENSAS) || {};
        if (!lessonRewards[id]) {
          lessonRewards[id] = Date.now();
          guardar(LS_LECCION_RECOMPENSAS, lessonRewards);
          var lessonPoints = puntos();
          lessonPoints[cursoActual] = (Number(lessonPoints[cursoActual]) || 0) + PUNTOS_POR_LECCION;
          guardar(LS_PUNTOS, lessonPoints);
          mostrarPuntosGanados(PUNTOS_POR_LECCION, "Lección terminada");
        }
        setLastStep(cursoActual, "leccion-" + id);
        pintarBoton(b);
        pintarBarraCurso();
        pintarCamino();
        avanzarALeccionSiguiente(id);
      });
    });
    pintarBarraCurso();
  }

  /* Mini progreso en las tarjetas del índice. */
  document.querySelectorAll(".mini-progreso").forEach(function (el) {
    var c = el.getAttribute("data-curso");
    var t = parseInt(el.getAttribute("data-total"), 10) || 0;
    var n = contarHechas(c);
    var pct = calcularPorcentaje(n, t);
    var r = el.querySelector(".mini-relleno");
    if (r) r.style.width = pct + "%";
    var tx = el.parentElement.querySelector(".mini-texto");
    if (tx) {
      tx.textContent = n > 0
        ? ("Tu avance: " + n + " de " + t + " pasos (" + pct + "%)")
        : "Aún no empezado";
    }
  });

  /* Camino de lecciones: hecha / actual / bloqueada. La bloqueada no se
     puede abrir hasta terminar las anteriores (bloqueo de experiencia:
     el texto sigue en el HTML; no es un bloqueo de pago). */
  function pintarCamino() {
    var pasos = document.querySelectorAll(".camino details");
    if (!pasos.length) return;
    var p = progreso();
    var ids = [];
    pasos.forEach(function (d) { ids.push(d.getAttribute("data-leccion")); });
    var primero = -1;
    for (var i = 0; i < ids.length; i++) { if (!p[ids[i]]) { primero = i; break; } }
    pasos.forEach(function (d, i) {
      var icono = d.querySelector(".nodo i");
      var hecho = !!p[ids[i]];
      var estado = hecho ? "hecha" : (i === primero ? "actual" : "bloqueada");
      d.classList.remove("hecha", "actual", "bloqueada");
      d.classList.add(estado);
      var sum = d.querySelector("summary");
      if (sum) {
        if (estado === "bloqueada") { sum.setAttribute("aria-disabled", "true"); sum.title = "Bloqueada: termina primero la lección anterior."; }
        else { sum.removeAttribute("aria-disabled"); sum.removeAttribute("title"); }
      }
      if (icono) icono.className = estado === "hecha" ? "fa-solid fa-check" : (estado === "actual" ? "fa-solid fa-play" : "fa-solid fa-lock");
    });
  }
  pintarCamino();

  /* Actividades estilo Duolingo. */
  var contAct = document.getElementById("actividades");
  var datosActEl = document.getElementById("datos-actividades");
  if (contAct && datosActEl) {
    var slugAct = contAct.getAttribute("data-curso");
    var acts = [];
    try { acts = JSON.parse(datosActEl.textContent); } catch (e) { acts = []; }
    var racha = 0;
    var primerIntento = {};
    var puntosEl = document.getElementById("puntos-curso");
    var rachaEl = document.getElementById("racha-curso");
    var hechosActEl = document.getElementById("hechos-actividades");
    function pintarPuntos() {
      if (puntosEl) puntosEl.textContent = puntosDe(slugAct) + " puntos";
      if (rachaEl) rachaEl.textContent = "Racha: " + racha;
      if (hechosActEl) hechosActEl.textContent = contarActividadesHechas(slugAct) + " de " + acts.length + " actividades";
    }
    function completarActividad(id, aciertoPrimerIntento) {
      var p = progreso();
      var clave = slugAct + "-act-" + id;
      var nuevo = !p[clave];
      if (nuevo) {
        p[clave] = true;
        guardar(LS_PROGRESO, p);
        var pts = puntos();
        pts[slugAct] = (pts[slugAct] || 0) + PUNTOS_POR_ACTIVIDAD;
        guardar(LS_PUNTOS, pts);
        mostrarPuntosGanados(PUNTOS_POR_ACTIVIDAD, "Actividad completada");
      }
      setLastStep(slugAct, "act-" + id);
      if (aciertoPrimerIntento) { racha += 1; } else { racha = 0; }
      pintarPuntos();
      pintarBarraCurso();
      return nuevo;
    }
    function registrarEvaluacion(id, correcta) {
      var all = leer(LS_EXAMS) || [];
      if (!Array.isArray(all)) all = [];
      var item = all.find(function (entry) { return entry.course === slugAct && entry.activity === id; });
      if (!item) { item = { course: slugAct, activity: id, attempts: 0, completed: false, firstTry: false }; all.push(item); }
      item.attempts = Math.min(1000, (Number(item.attempts) || 0) + 1);
      if (correcta) { item.firstTry = item.attempts === 1; item.completed = true; }
      item.updatedAt = Date.now();
      guardar(LS_EXAMS, all.slice(-300));
    }
    function feedback(card, bien, titulo, explicacion) {
      var f = card.querySelector(".feedback");
      if (!f) return;
      registrarEvaluacion(card.id.replace(/^act-/, ""), bien);
      f.className = "feedback " + (bien ? "bien" : "mal");
      f.textContent = titulo;
      if (explicacion) {
        var e = document.createElement("span");
        e.className = "explicacion";
        e.textContent = explicacion;
        f.appendChild(e);
      }
    }
    function crearTarjeta(act) {
      var card = document.createElement("div");
      card.className = "actividad";
      card.id = "act-" + act.id;
      var tipoNombres = { opcion: "Opción múltiple", vf: "Verdadero o falso", completar: "Completa la palabra", ordenar: "Ordena los pasos", relacionar: "Relaciona" };
      var tipoIconos = { opcion: "fa-list-check", vf: "fa-circle-check", completar: "fa-pen", ordenar: "fa-list-ol", relacionar: "fa-link" };
      var tipo = document.createElement("span");
      tipo.className = "tipo";
      var icono = document.createElement("i");
      icono.className = "fa-solid " + (tipoIconos[act.tipo] || "fa-question");
      tipo.appendChild(icono);
      tipo.appendChild(document.createTextNode(" " + (tipoNombres[act.tipo] || act.tipo)));
      card.appendChild(tipo);
      /* Nivel de la actividad (solo si el dato lo trae): Básico,
         Intermedio, Avanzado o Reto. Las actividades viejas, sin nivel,
         no muestran chip. */
      var nivelNombres = { basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado", reto: "Reto" };
      if (act.nivel && nivelNombres[act.nivel]) {
        var chipNivel = document.createElement("span");
        chipNivel.className = "nivel nivel-" + act.nivel;
        chipNivel.textContent = nivelNombres[act.nivel];
        card.appendChild(chipNivel);
      }
      var h = document.createElement("h3");
      h.textContent = act.pregunta;
      card.appendChild(h);
      var fb = document.createElement("div");
      fb.className = "feedback";
      if (act.tipo === "opcion" || act.tipo === "vf") {
        var textos = act.tipo === "opcion" ? act.opciones : ["Verdadero", "Falso"];
        var correcta = act.tipo === "opcion" ? act.correcta : (act.correcta ? 0 : 1);
        /* La correcta se mezcla en cada carga: no siempre es la primera. */
        var opciones = ordenOpciones(textos, correcta);
        var caja = document.createElement("div");
        caja.className = "opciones";
        var botones = [];
        opciones.forEach(function (op) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = op.texto;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            if (op.correcta) {
              b.classList.add("bien");
              botones.forEach(function (x) { x.disabled = true; });
              var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
              card.classList.add("completada");
              feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
            } else {
              primerIntento[act.id] = false;
              b.classList.add("mal");
              b.disabled = true;
              feedback(card, false, "No es esa. Inténtalo de nuevo.", null);
            }
          });
          botones.push(b);
          caja.appendChild(b);
        });
        card.appendChild(caja);
      } else if (act.tipo === "completar") {
        var partes = act.pregunta.split("___");
        var frase = document.createElement("p");
        frase.appendChild(document.createTextNode(partes[0] || ""));
        var hueco = document.createElement("span");
        hueco.className = "hueco";
        hueco.textContent = "___";
        frase.appendChild(hueco);
        frase.appendChild(document.createTextNode(partes[1] || ""));
        card.appendChild(frase);
        var cajaC = document.createElement("div");
        cajaC.className = "opciones";
        var botonesC = [];
        /* La palabra correcta también se mezcla en cada carga. */
        var opcionesC = ordenOpciones(act.opciones, act.correcta);
        opcionesC.forEach(function (op) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = op.texto;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            if (op.correcta) {
              hueco.textContent = op.texto;
              b.classList.add("bien");
              botonesC.forEach(function (x) { x.disabled = true; });
              var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
              card.classList.add("completada");
              feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
            } else {
              primerIntento[act.id] = false;
              b.classList.add("mal");
              b.disabled = true;
              feedback(card, false, "Esa palabra no encaja. Prueba otra.", null);
            }
          });
          botonesC.push(b);
          cajaC.appendChild(b);
        });
        card.appendChild(cajaC);
      } else if (act.tipo === "ordenar") {
        var orden = mezclar(act.pasos);
        var respuesta = [];
        var area = document.createElement("div");
        area.className = "pasos-respuesta";
        area.textContent = "Toca los pasos en el orden correcto:";
        var pool = document.createElement("div");
        pool.className = "opciones";
        orden.forEach(function (paso) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "btn-actividad";
          b.textContent = paso;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            b.disabled = true;
            respuesta.push(paso);
            var s = document.createElement("span");
            s.className = "paso";
            s.textContent = respuesta.length + ". " + paso;
            area.appendChild(s);
          });
          pool.appendChild(b);
        });
        card.appendChild(pool);
        card.appendChild(area);
        var btnQuitar = document.createElement("button");
        btnQuitar.type = "button";
        btnQuitar.className = "btn-actividad";
        btnQuitar.textContent = "Quitar último";
        btnQuitar.addEventListener("click", function () {
          var ultimo = respuesta.pop();
          if (ultimo === undefined) return;
          var hijos = area.querySelectorAll(".paso");
          if (hijos.length) area.removeChild(hijos[hijos.length - 1]);
          pool.querySelectorAll("button").forEach(function (b) {
            if (b.textContent === ultimo && b.disabled) b.disabled = false;
          });
        });
        card.appendChild(btnQuitar);
        var btnComprobar = document.createElement("button");
        btnComprobar.type = "button";
        btnComprobar.className = "btn-actividad";
        btnComprobar.textContent = "Comprobar orden";
        btnComprobar.addEventListener("click", function () {
          if (respuesta.length !== act.pasos.length) {
            feedback(card, false, "Toca todos los pasos en orden y luego comprueba.", null);
            return;
          }
          if (verificarOrden(respuesta, act.pasos)) {
            var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
            card.classList.add("completada");
            feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
          } else {
            primerIntento[act.id] = false;
            feedback(card, false, "Ese no es el orden. El orden correcto es: " + act.pasos.join(" → "), act.explicacion);
            respuesta = [];
            var hijos2 = area.querySelectorAll(".paso");
            for (var i = hijos2.length - 1; i >= 0; i--) area.removeChild(hijos2[i]);
            pool.querySelectorAll("button").forEach(function (b) { b.disabled = false; });
          }
        });
        card.appendChild(btnComprobar);
      } else if (act.tipo === "relacionar") {
        var terminos = act.pares.map(function (p) { return p[0]; });
        var significados = mezclar(act.pares.map(function (p) { return p[1]; }));
        var pares = document.createElement("div");
        pares.className = "pares";
        var colT = document.createElement("div");
        colT.className = "opciones";
        var colS = document.createElement("div");
        colS.className = "opciones";
        var selT = null, selS = null, hechosPares = 0;
        function botonPar(texto, lado) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = texto;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            if (lado === "t") { if (selT) selT.classList.remove("sel"); selT = b; b.classList.add("sel"); }
            else { if (selS) selS.classList.remove("sel"); selS = b; b.classList.add("sel"); }
            if (selT && selS) {
              var esPar = false;
              for (var i = 0; i < act.pares.length; i++) {
                if (act.pares[i][0] === selT.textContent && act.pares[i][1] === selS.textContent) esPar = true;
              }
              if (esPar) {
                selT.classList.remove("sel"); selS.classList.remove("sel");
                selT.classList.add("bien"); selS.classList.add("bien");
                selT.disabled = true; selS.disabled = true;
                selT = null; selS = null;
                hechosPares++;
                if (hechosPares === act.pares.length) {
                  var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
                  card.classList.add("completada");
                  feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
                }
              } else {
                primerIntento[act.id] = false;
                var bt = selT, bs = selS;
                bt.classList.add("mal"); bs.classList.add("mal");
                selT = null; selS = null;
                setTimeout(function () { bt.classList.remove("mal"); bs.classList.remove("mal"); }, 600);
                feedback(card, false, "Esa pareja no va junta. Prueba otra combinación.", null);
              }
            }
          });
          return b;
        }
        terminos.forEach(function (t) { colT.appendChild(botonPar(t, "t")); });
        significados.forEach(function (s) { colS.appendChild(botonPar(s, "s")); });
        pares.appendChild(colT);
        pares.appendChild(colS);
        card.appendChild(pares);
      }
      card.appendChild(fb);
      if (progreso()[slugAct + "-act-" + act.id]) card.classList.add("completada");
      card.addEventListener("focusin", function () { setLastStep(slugAct, card.id); });
      card.addEventListener("click", function () { setLastStep(slugAct, card.id); }, { once: true });
      return card;
    }
    acts.forEach(function (act) { contAct.appendChild(crearTarjeta(act)); });
    function openResumeTarget() {
      var anchor = decodeURIComponent(location.hash.slice(1));
      if (!anchor) return;
      var target = document.getElementById(anchor);
      if (target && target.tagName.toLowerCase() === "details") {
        var clave = target.getAttribute("data-leccion");
        if (clave && leccionBloqueada(clave)) {
          var p0 = progreso();
          var candidato = null;
          document.querySelectorAll(".camino details[data-leccion]").forEach(function (d) {
            if (!candidato && !p0[d.getAttribute("data-leccion")]) candidato = d;
          });
          target = candidato;
        }
        if (target) target.open = true;
      }
      if (target) window.setTimeout(function () { target.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80);
    }
    openResumeTarget();
    pintarPuntos();
  }

  /* Copiar al portapapeles (API moderna con alternativa). */
  function copiarTexto(texto, boton) {
    function listo() {
      var original = boton.innerHTML;
      boton.innerHTML = '<i class="fa-solid fa-check"></i> ¡Copiado!';
      boton.classList.add("copiado");
      setTimeout(function () { boton.innerHTML = original; boton.classList.remove("copiado"); }, 2000);
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = texto;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      listo();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(listo, fallback);
    } else { fallback(); }
  }
  document.querySelectorAll("[data-copy-url]").forEach(function (b) {
    b.addEventListener("click", function () { copiarTexto(b.getAttribute("data-copy-url"), b); });
  });
  document.querySelectorAll("[data-copy-text]").forEach(function (b) {
    b.addEventListener("click", function () { copiarTexto(b.getAttribute("data-copy-text"), b); });
  });
  var btnCopiarCurso = document.getElementById("btn-copiar-curso");
  if (btnCopiarCurso) {
    btnCopiarCurso.addEventListener("click", function () {
      var titulo = "";
      var h1 = document.querySelector("h1");
      if (h1) titulo = h1.textContent;
      var partes = [];
      document.querySelectorAll(".leccion-texto").forEach(function (el) {
        partes.push(el.innerText || el.textContent);
      });
      copiarTexto(titulo + "\n\n" + partes.join("\n\n"), btnCopiarCurso);
    });
  }

  /* Avance general (sidebar) y página Mi progreso. */
  var datosCursosEl = document.getElementById("datos-cursos");
  if (datosCursosEl) {
    var dc = [];
    try { dc = JSON.parse(datosCursosEl.textContent); } catch (e) { dc = []; }
    var tot = 0, hec = 0, ptsTot = 0;
    dc.forEach(function (c) { tot += c.total; hec += contarHechas(c.slug); ptsTot += puntosDe(c.slug); });
    var sb = document.getElementById("progreso-general");
    if (sb) {
      var pctG = calcularPorcentaje(hec, tot);
      var rG = sb.querySelector(".relleno");
      if (rG) rG.style.width = pctG + "%";
      var tG = sb.querySelector(".progreso-texto");
      if (tG) tG.textContent = hec + " de " + tot + " pasos (" + pctG + "%) · " + ptsTot + " puntos";
    }
    var pg = document.getElementById("pagina-progreso");
    if (pg) {
      var resumen = document.getElementById("resumen-progreso");
      if (resumen) resumen.textContent = "Llevas " + hec + " de " + tot + " pasos en " + dc.length + " cursos (" + calcularPorcentaje(hec, tot) + "%) y " + ptsTot + " puntos.";
      var lista = document.getElementById("lista-progreso");
      if (lista) {
        dc.forEach(function (c) {
          var n = contarHechas(c.slug);
          var pctC = calcularPorcentaje(n, c.total);
          var fila = document.createElement("div");
          fila.className = "fila-progreso";
          var a = document.createElement("a");
          a.href = c.slug;
          a.textContent = c.titulo;
          fila.appendChild(a);
          var bar = document.createElement("div");
          bar.className = "barra";
          var rel = document.createElement("div");
          rel.className = "relleno";
          rel.style.width = pctC + "%";
          bar.appendChild(rel);
          fila.appendChild(bar);
          var pc = document.createElement("span");
          pc.className = "pct";
          pc.textContent = pctC + "%";
          fila.appendChild(pc);
          lista.appendChild(fila);
        });
      }
    }
  }

  /* Barra inferior / sidebar: marca la sección activa. */
  var ruta = "";
  if (window.location && window.location.pathname) ruta = window.location.pathname;
  var hash = "";
  if (window.location && window.location.hash) hash = window.location.hash;
  var pagina = "cursos";
  if (ruta.indexOf("estudio") !== -1) pagina = "estudio";
  else if (ruta.indexOf("progreso") !== -1) pagina = "progreso";
  else if (ruta.indexOf("mis-compras") !== -1) pagina = "compras";
  else if (ruta.indexOf("index.html") !== -1 || ruta === "/" || ruta === "") pagina = (hash === "#lo-nuevo" ? "blog" : "inicio");
  document.querySelectorAll("[data-nav]").forEach(function (a) {
    if (a.getAttribute("data-nav") === pagina) a.classList.add("activo");
  });

  /* Sidebar: acordeón de categorías. */
  document.querySelectorAll(".cat-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var cat = btn.parentElement;
      var lista = cat.querySelector(".cat-cursos");
      var abierta = cat.classList.toggle("abierta");
      btn.setAttribute("aria-expanded", abierta ? "true" : "false");
      if (lista) lista.hidden = !abierta;
    });
  });
})();
}
/* CAMPUS_LOADER */

/* Carga la capa común del campus en portada, progreso y páginas de curso. */
if (typeof document !== "undefined" && !document.querySelector("[data-ac-campus-loader]")) {
  var campusScript = document.createElement("script");
  campusScript.src = "/campus.js?v=20261208-1";
  campusScript.setAttribute("data-ac-campus-loader", "true");
  document.head.appendChild(campusScript);
}
 + (stats.promoCents / 100).toFixed(2) + '</strong><span>Crédito para cursos · MXN</span></div></div>' +
        '<div class="ac-profile-progress"><span style="width:' + stats.percent + '%"></span></div>' +
        '<label class="ac-presence-setting"><input id="ac-profile-online" type="checkbox" ' + (online ? "checked" : "") + '><span><strong>Aparecer en línea en el chat</strong><small>Desactivado por defecto. Puedes cambiarlo cuando quieras.</small></span></label>' +
        '<p class="ac-profile-points-note">Cada actividad completada suma 10 puntos de Aula Conjunta. Los puntos son progreso educativo y no equivalen a efectivo ni a saldo retirable de la Wallet.</p>' +
        '<div class="ac-sheet-actions"><a href="/estudio" class="ac-sheet-primary"><i class="fa-solid fa-graduation-cap"></i> Mi estudio</a><button type="button" class="ac-sheet-secondary" id="ac-profile-feedback"><i class="fa-regular fa-comment-dots"></i> Sugerencias o comentarios</button><button type="button" class="ac-sheet-logout" id="ac-profile-logout">Cerrar sesión</button></div>' +
      '</section>';
    overlay.classList.add("is-open");
    document.body.classList.add("ac-native-modal-open");
    overlay.querySelector("[data-sheet-close]").addEventListener("click", closeNativeSheet);
    overlay.addEventListener("click", function (event) { if (event.target === overlay) closeNativeSheet(); }, { once: true });
    overlay.querySelector("#ac-profile-online").addEventListener("change", function () {
      try { if (emailKey) localStorage.setItem(onlineKey, this.checked ? "true" : "false"); } catch (_) {}
      this.closest("label").classList.toggle("is-enabled", this.checked);
    });
    overlay.querySelector("#ac-profile-feedback").addEventListener("click", openFeedbackSheet);
    overlay.querySelector("#ac-profile-logout").addEventListener("click", function () { closeNativeSheet(); if (salir) salir.click(); });
  }

  function escapeFloat(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function closeNativeSheet() {
    var overlay = document.getElementById("ac-profile-sheet");
    if (overlay) overlay.classList.remove("is-open");
    var feedback = document.getElementById("ac-feedback-sheet");
    if (feedback) feedback.classList.remove("is-open");
    document.body.classList.remove("ac-native-modal-open");
  }

  function openFeedbackSheet() {
    closeNativeSheet();
    var user = leer(LS_USUARIO) || {};
    var overlay = document.getElementById("ac-feedback-sheet");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "ac-feedback-sheet";
      overlay.className = "ac-native-overlay";
      document.body.appendChild(overlay);
    }
    overlay.innerHTML =
      '<section class="ac-native-sheet-card ac-feedback-card" role="dialog" aria-modal="true" aria-labelledby="ac-feedback-title">' +
        '<button type="button" class="ac-sheet-close" data-feedback-close aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button>' +
        '<p class="ac-sheet-eyebrow">RTK HELP CENTER</p><h2 id="ac-feedback-title">Cuéntanos qué podemos mejorar</h2><p class="ac-feedback-lead">Tus sugerencias y comentarios llegan al equipo de soporte de Aula Conjunta.</p>' +
        '<form id="ac-feedback-form" class="ac-feedback-form">' +
          '<label>Nombre<input name="name" maxlength="100" required value="' + escapeFloat(user.nombre || "") + '"></label>' +
          '<label>Correo<input name="email" type="email" maxlength="180" required value="' + escapeFloat(user.correo || "") + '"></label>' +
          '<label>Tipo de comentario<select name="category"><option>Sugerencia</option><option>Problema o error</option><option>Contenido de un curso</option><option>Diseño y navegación</option><option>Otro comentario</option></select></label>' +
          '<label>Asunto<input name="subject" maxlength="160" required placeholder="¿Qué te gustaría compartir?"></label>' +
          '<label>Mensaje<textarea name="message" rows="5" minlength="15" maxlength="5000" required placeholder="Cuéntanos con detalle qué funciona o qué podemos mejorar…"></textarea></label>' +
          '<p class="ac-feedback-status" id="ac-feedback-status" role="status" aria-live="polite"></p>' +
          '<button class="ac-sheet-primary" type="submit"><i class="fa-regular fa-paper-plane"></i> Enviar al Help Center</button>' +
        '</form></section>';
    overlay.classList.add("is-open");
    document.body.classList.add("ac-native-modal-open");
    overlay.querySelector("[data-feedback-close]").addEventListener("click", closeNativeSheet);
    overlay.addEventListener("click", function (event) { if (event.target === overlay) closeNativeSheet(); }, { once: true });
    overlay.querySelector("#ac-feedback-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var feedbackForm = event.currentTarget;
      var formData = new FormData(feedbackForm);
      var status = overlay.querySelector("#ac-feedback-status");
      var submit = feedbackForm.querySelector('button[type="submit"]');
      submit.disabled = true;
      status.textContent = "Enviando tu comentario…";
      fetch("https://rtk-help-center.vercel.app/api/tickets", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          project_slug: "aulaconjunta", name: formData.get("name"), email: formData.get("email"),
          phone: "No proporcionado", category: formData.get("category"), subject: formData.get("subject"),
          message: formData.get("message"), source_url: window.location.href,
          source_title: document.title, priority: "normal"
        })
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok || !data.ticket || !data.ticket.ticket_code) throw new Error(data.error || "No se pudo registrar el comentario.");
          status.textContent = "¡Gracias! Tu comentario quedó registrado como " + data.ticket.ticket_code + ".";
          feedbackForm.reset();
          submit.disabled = false;
        });
      }).catch(function (error) {
        status.textContent = error.message || "No se pudo enviar. Inténtalo de nuevo.";
        submit.disabled = false;
      });
    });
  }

  function addLearningRewardsBanner() {
    var hero = document.querySelector("main .hero");
    var banner = document.getElementById("ac-learning-rewards");
    if (!banner) {
      if (!hero || !hero.parentNode) return;
      banner = document.createElement("section");
      banner.id = "ac-learning-rewards";
      banner.className = "ac-learning-rewards";
      hero.insertAdjacentElement("afterend", banner);
    }
    banner.innerHTML = '<div><i class="fa-solid fa-gift"></i><span><strong>$200 MXN de crédito de bienvenida</strong><small>Usa este crédito en cursos piloto elegibles de $10 MXN antes de recurrir a tu Wallet real.</small></span></div><div><i class="fa-solid fa-star"></i><span><strong>Gana 5 puntos por lección y 10 por actividad</strong><small>Estudia cursos gratis, completa lecciones y actividades, y sube de nivel. Son puntos educativos de Aula Conjunta, no efectivo.</small></span></div>';
    document.querySelectorAll("#catalogo .card").forEach(function (card) {
      var chips = card.querySelector(".chips");
      if (!chips || card.querySelector(".ac-course-reward-chip")) return;
      var free = Array.from(chips.querySelectorAll("span")).some(function (span) { return /^Gratis$/i.test(span.textContent.trim()); });
      if (free) {
        var reward = document.createElement("span");
        reward.className = "ac-course-reward-chip";
        reward.textContent = "Gana puntos al estudiar";
        chips.appendChild(reward);
      }
    });
    if (!document.getElementById("ac-learning-rewards-style")) {
      var style = document.createElement("style");
      style.id = "ac-learning-rewards-style";
      style.textContent = ".ac-learning-rewards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:16px 0 22px;padding:15px;border:1px solid #dfe8d2;border-radius:18px;background:linear-gradient(135deg,#f5faed,#fff);color:#14213a}.ac-learning-rewards>div{display:flex;align-items:flex-start;gap:12px;padding:7px}.ac-learning-rewards>div>i{display:grid;place-items:center;width:40px;height:40px;flex:0 0 40px;border-radius:13px;background:#e7f2d7;color:#4c7020;font-size:18px}.ac-learning-rewards span{display:grid;gap:3px}.ac-learning-rewards strong{font-size:14px}.ac-learning-rewards small{font-size:12px;line-height:1.45;color:#59677c}.ac-course-reward-chip{background:#eaf5d9!important;color:#42651a!important;border:1px solid #d7e9bd!important;border-radius:999px!important;padding:4px 10px!important;font-size:11px!important;font-weight:700!important}@media(max-width:640px){.ac-learning-rewards{grid-template-columns:1fr;gap:3px;padding:11px}.ac-learning-rewards>div{padding:5px}}html[data-ac-theme=\"dark\"] .ac-learning-rewards{background:#1f2937;color:#f3f6fa;border-color:#374151}html[data-ac-theme=\"dark\"] .ac-learning-rewards small{color:#c7d0de}";
      document.head.appendChild(style);
    }
  }

  function setupFloatingActions() {
    if (!document.getElementById("ac-native-sheet-style")) {
      var style = document.createElement("style");
      style.id = "ac-native-sheet-style";
      style.textContent =
        ".ac-native-overlay{position:fixed;inset:0;z-index:1300;display:flex;align-items:flex-end;justify-content:center;padding:18px;background:rgba(9,17,32,.52);backdrop-filter:blur(7px);opacity:0;visibility:hidden;transition:opacity .24s,visibility .24s}.ac-native-overlay.is-open{opacity:1;visibility:visible}.ac-native-sheet-card{position:relative;width:min(100%,520px);max-height:min(88vh,780px);overflow:auto;padding:26px;border:1px solid rgba(255,255,255,.55);border-radius:26px 26px 20px 20px;background:#fff;color:#15213a;box-shadow:0 25px 80px rgba(0,0,0,.28);transform:translateY(28px) scale(.985);transition:transform .28s cubic-bezier(.2,.8,.2,1)}.ac-native-overlay.is-open .ac-native-sheet-card{transform:translateY(0) scale(1)}.ac-sheet-close{position:absolute;right:15px;top:14px;width:38px;height:38px;border:0;border-radius:12px;background:#f0f3f7;color:#33415b;font-size:18px;cursor:pointer}.ac-sheet-eyebrow{margin:0 0 5px;color:#6d8d32;font-size:10px;font-weight:800;letter-spacing:.11em}.ac-profile-heading{display:flex;align-items:center;gap:14px;padding:10px 42px 20px 0}.ac-profile-heading>img,.ac-profile-placeholder{width:66px;height:66px;flex:0 0 66px;border-radius:22px;object-fit:cover;background:#eaf3dc}.ac-profile-placeholder{display:grid;place-items:center;color:#5b7a25;font-size:25px}.ac-profile-heading h2{margin:0 0 4px;font-size:21px;line-height:1.2}.ac-profile-heading p:last-child{margin:0;color:#68758a;font-size:13px;overflow-wrap:anywhere}.ac-profile-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}.ac-profile-stats>div{display:grid;gap:4px;min-width:0;padding:13px 10px;border:1px solid #e6ebdf;border-radius:15px;background:#f8faf5}.ac-profile-stats strong{font-size:18px;line-height:1.15;color:#243753;overflow-wrap:anywhere}.ac-profile-stats span{font-size:10px;color:#67758a}.ac-profile-progress{height:8px;margin:13px 0 18px;overflow:hidden;border-radius:9px;background:#e8edf1}.ac-profile-progress span{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#97ca3f,#00a9af);transition:width .4s}.ac-presence-setting{display:flex;align-items:center;gap:11px;padding:14px;border:1px solid #e1e8d9;border-radius:15px;background:#f7faef;cursor:pointer}.ac-presence-setting input{width:20px;height:20px;accent-color:#6d9628;flex:0 0 20px}.ac-presence-setting span{display:grid;gap:3px}.ac-presence-setting strong{font-size:13px}.ac-presence-setting small{font-size:11px;color:#6a768a}.ac-profile-points-note{font-size:11px;line-height:1.45;color:#68758a}.ac-sheet-actions{display:grid;gap:9px;margin-top:15px}.ac-sheet-primary,.ac-sheet-secondary,.ac-sheet-logout{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:46px;padding:11px 14px;border-radius:13px;font:700 13px/1.2 system-ui,sans-serif;text-decoration:none;cursor:pointer}.ac-sheet-primary{border:0;background:#172542;color:#fff}.ac-sheet-secondary{border:1px solid #dce5d4;background:#edf5e3;color:#36531a}.ac-sheet-logout{border:1px solid #e7e9ee;background:#fff;color:#677286}.ac-feedback-lead{margin:0 0 16px;color:#647187;font-size:13px;line-height:1.45}.ac-feedback-form{display:grid;gap:11px}.ac-feedback-form label{display:grid;gap:5px;color:#38465e;font-size:12px;font-weight:700}.ac-feedback-form input,.ac-feedback-form select,.ac-feedback-form textarea{width:100%;min-width:0;padding:11px 12px;border:1px solid #dce3ec;border-radius:11px;background:#fff;color:#1c2940;font:13px system-ui,sans-serif;outline:0}.ac-feedback-form input:focus,.ac-feedback-form select:focus,.ac-feedback-form textarea:focus{border-color:#80a83f;box-shadow:0 0 0 3px #97ca3f25}.ac-feedback-form textarea{resize:vertical}.ac-feedback-status{min-height:18px;margin:0;color:#4b6827;font-size:12px;line-height:1.4}body.ac-native-modal-open{overflow:hidden}@media(min-width:680px){.ac-native-overlay{align-items:center}.ac-native-sheet-card{border-radius:24px}}@media(max-width:430px){.ac-native-sheet-card{padding:22px 18px 18px;border-radius:22px 22px 16px 16px}.ac-profile-stats>div{padding:11px 7px}.ac-profile-stats strong{font-size:16px}}@media(prefers-reduced-motion:reduce){.ac-native-overlay,.ac-native-sheet-card,.ac-profile-progress span{transition:none}}";
      document.head.appendChild(style);
    }
    renderFloatingActions();
    document.addEventListener("keydown", function (event) { if (event.key === "Escape") closeNativeSheet(); });
    document.addEventListener("ac-promo-balance-updated", function () { addLearningRewardsBanner(); });
  }

  setupFloatingActions();
  pintarUsuario();


  function mostrarSesion(user) {
    if (!user || !user.id) return;
    var name = user.nombre || user.usuario || user.email || "usuario";
    var cuentaCambio = activarCuentaPorCorreo(user.email);
    var photo = String(user.foto || user.photo || user.avatar || "");
    if (!/^https:\/\//i.test(photo)) photo = "";
    guardar(LS_USUARIO, { nombre: name, correo: user.email || "", foto: photo, proveedor: "routicket" });
    pintarUsuario();
    /* C4: wallet + pro + sync en paralelo, un solo repintado al final. Los
       cargadores pintan de inicio el estado en caché (o neutro) y devuelven
       su estado final sin pintarlo; aquí se pinta todo junto una sola vez. */
    var walletP = cargarWalletRouticket({ pintarAlFinal: false });
    var proP = cargarProRouticket({ pintarAlFinal: false });
    window.dispatchEvent(new CustomEvent("ac-routicket-session-ready"));
    if (loginLink) { loginLink.hidden = true; loginLink.removeAttribute("aria-busy"); }
    var cloudStatus = document.getElementById("ac-cloud-status");
    if (!cloudStatus && document.getElementById("area-usuario")) {
      cloudStatus = document.createElement("span");
      cloudStatus.id = "ac-cloud-status";
      cloudStatus.className = "ac-cloud-status";
      cloudStatus.setAttribute("role", "status");
      document.getElementById("area-usuario").appendChild(cloudStatus);
    }
    if (cloudStatus) cloudStatus.textContent = "Sincronizando…";
    if (cuentaCambio) {
      if (!goToSavedReturnPath()) window.location.reload();
      return;
    }
    var syncP = queueCloudSync(true);
    Promise.all([walletP, proP, syncP]).then(function (resultados) {
      pintarWalletEstado(resultados[0]);
      pintarProEstado(resultados[1]);
    }).catch(function () {});
  }
  function actualizarNodoWallet(node, label, ariaLabel, title, needsScope, needsLogin) {
    if (!node) return;
    var text = node.querySelector("span");
    if (text && text.textContent !== label) text.textContent = label;
    node.setAttribute("aria-label", ariaLabel);
    node.title = title;
    node.dataset.needsScope = needsScope ? "true" : "false";
    node.dataset.needsLogin = needsLogin ? "true" : "false";
  }
  var WALLET_HIDE_KEY = "ac-wallet-hide-balance";
  function walletBalanceHidden() {
    try { return localStorage.getItem(WALLET_HIDE_KEY) === "true"; } catch (_) { return false; }
  }
  function actualizarWalletVisibilityToggle(toggle) {
    if (!toggle) return;
    var hidden = walletBalanceHidden();
    toggle.innerHTML = '<i class="fa-solid ' + (hidden ? "fa-eye" : "fa-eye-slash") + '" aria-hidden="true"></i>';
    toggle.setAttribute("aria-label", hidden ? "Mostrar saldo de Wallet" : "Ocultar saldo de Wallet");
    toggle.title = hidden ? "Mostrar saldo" : "Ocultar saldo";
    toggle.setAttribute("aria-pressed", hidden ? "true" : "false");
  }
  function mostrarSaldoWalletSidebar(balance) {
    var button = document.getElementById("ac-wallet-sidebar");
    if (!button) return;
    var text = button.querySelector("span");
    var labelSidebar = walletBalanceHidden() ? "Wallet · ••••••" : "Wallet · " + balance;
    if (text && text.textContent !== labelSidebar) text.textContent = labelSidebar;
    button.setAttribute("aria-label", walletBalanceHidden() ? "Saldo de Routicket oculto. Mostrarlo con el botón junto a Wallet." : "Saldo de Routicket: " + balance + ". Solo lectura.");
    button.title = walletBalanceHidden() ? "Saldo oculto" : "Saldo Routicket · solo lectura";
    button.dataset.balance = balance;
    var topbarChip = document.getElementById("ac-wallet-chip");
    if (topbarChip) {
      topbarChip.setAttribute("aria-label", walletBalanceHidden() ? "Saldo de Routicket oculto" : "Saldo de Routicket: " + balance + ". Solo lectura.");
      topbarChip.title = walletBalanceHidden() ? "Saldo oculto" : "Saldo Routicket · solo lectura";
    }
  }
  function crearWalletSidebar() {
    var nav = document.querySelector(".sidebar nav");
    if (!nav) return null;
    var button = document.getElementById("ac-wallet-sidebar");
    if (!button) {
      var wallet = document.createElement("div");
      wallet.className = "ac-wallet-sidebar-wrap";
      button = document.createElement("button");
      button.id = "ac-wallet-sidebar";
      button.className = "ac-wallet-sidebar";
      button.type = "button";
      button.innerHTML = '<i class="fa-solid fa-wallet" aria-hidden="true"></i><span>Wallet Routicket</span>';
      button.addEventListener("click", function () {
        if (button.dataset.needsScope === "true" || button.dataset.needsLogin === "true") {
          window.startRouticketLogin().catch(function () { window.alert("No se pudo conectar con Routicket. Inténtalo otra vez."); });
        } else {
          window.location.assign("https://routicket.com/plugins/bank2/user/fondos.php");
        }
      });
      var toggle = document.createElement("button");
      toggle.id = "ac-wallet-visibility";
      toggle.className = "ac-wallet-visibility";
      toggle.type = "button";
      toggle.addEventListener("click", function () {
        try { localStorage.setItem(WALLET_HIDE_KEY, walletBalanceHidden() ? "false" : "true"); } catch (_) {}
        actualizarWalletVisibilityToggle(toggle);
        if (button.dataset.balance) mostrarSaldoWalletSidebar(button.dataset.balance);
      });
      actualizarWalletVisibilityToggle(toggle);
      wallet.append(button, toggle);
      var brand = document.querySelector(".sidebar > .brand");
      if (brand && brand.nextSibling) brand.parentNode.insertBefore(wallet, brand.nextSibling);
      else nav.parentNode.insertBefore(wallet, nav);
    }
    return button;
  }
  /* C4: pinta el chip de Wallet (topbar + sidebar) desde un estado. Solo
     escribe en el DOM si el texto cambió, para no repintar por oleadas. */
  function pintarWalletEstado(estado) {
    if (!estado) return;
    var chip = document.getElementById("ac-wallet-chip");
    var sidebarChip = document.getElementById("ac-wallet-sidebar");
    var html = '<i class="fa-solid ' + estado.icon + '" aria-hidden="true"></i><span>' + estado.label + "</span>";
    [chip, sidebarChip].forEach(function (node) {
      pintarNodoSiCambia(node, html, estado.aria, estado.title);
      actualizarNodoWallet(node, estado.label, estado.aria, estado.title, estado.needsScope, estado.needsLogin);
    });
    if (estado.balance) mostrarSaldoWalletSidebar(estado.balance);
  }
  function cargarWalletRouticket(opciones) {
    var pintarAlFinal = !(opciones && opciones.pintarAlFinal === false);
    var area = document.getElementById("area-usuario");
    var sidebarChip = crearWalletSidebar();
    if (!area && !sidebarChip) return Promise.resolve(null);
    var chip = document.getElementById("ac-wallet-chip");
    if (area && !chip) {
      chip = document.createElement("button");
      chip.id = "ac-wallet-chip";
      chip.className = "ac-wallet-chip";
      chip.type = "button";
      chip.setAttribute("aria-live", "polite");
      chip.addEventListener("click", function () {
        if (chip.dataset.needsScope === "true" || chip.dataset.needsLogin === "true") window.startRouticketLogin().catch(function () {
          window.alert("No se pudo actualizar el permiso de Wallet. Inténtalo otra vez.");
        });
        else window.location.assign("https://routicket.com/plugins/bank2/user/fondos.php");
      });
      area.appendChild(chip);
    }
    /* Estado inicial: el último conocido en caché, o neutro estable ("Wallet",
       sin "consultando"). El texto final solo cambia si el fetch responde
       con un valor distinto al guardado. */
    var walletCache = leerCacheJSON(LS_WALLET_CACHE);
    var estadoInicialWallet = walletCache || { icon: "fa-wallet", label: "Wallet", aria: "Wallet de Routicket", title: "Wallet de Routicket", needsScope: false, needsLogin: false, balance: null };
    pintarWalletEstado(estadoInicialWallet);
    var tokens;
    try { tokens = JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { tokens = {}; }
    if (!tokens.access_token) {
      var estadoSinSesion = { icon: "fa-link", label: "Conectar Wallet", aria: "Conectar Routicket para consultar tu Wallet", title: "Conectar Routicket para consultar tu Wallet", needsScope: false, needsLogin: true, balance: null };
      guardarCacheJSONSiCambia(LS_WALLET_CACHE, estadoSinSesion);
      if (pintarAlFinal) pintarWalletEstado(estadoSinSesion);
      return Promise.resolve(estadoSinSesion);
    }
    return fetch("/api/aula-conjunta?action=wallet", {
      headers: { Authorization: "Bearer " + tokens.access_token, Accept: "application/json" }, cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        var estado;
        if (response.status === 403 && data.error === "wallet_scope_required") {
          estado = { icon: "fa-link", label: "Autorizar Wallet", aria: "Autorizar consulta de Wallet", title: "Autorizar Wallet", needsScope: true, needsLogin: false, balance: null };
        } else if (response.status === 401) {
          estado = { icon: "fa-link", label: "Conectar Wallet", aria: "Conectar Routicket para consultar tu Wallet", title: "La sesión venció. Vuelve a conectar Wallet.", needsScope: false, needsLogin: true, balance: null };
        } else if (!response.ok || !data.ok) {
          throw new Error("wallet_unavailable");
        } else {
          var balance = new Intl.NumberFormat("es-MX", { style: "currency", currency: data.currency || "MXN" }).format(data.balance);
          estado = { icon: "fa-wallet", label: "Wallet · " + balance, aria: "Saldo de Routicket: " + balance + ". Solo lectura.", title: "Saldo Routicket · solo lectura", needsScope: false, needsLogin: false, balance: balance };
        }
        guardarCacheJSONSiCambia(LS_WALLET_CACHE, estado);
        if (pintarAlFinal) pintarWalletEstado(estado);
        return estado;
      });
    }).catch(function () {
      var estadoError = { icon: "fa-wallet", label: "Wallet Routicket", aria: "Wallet Routicket no disponible", title: "No se pudo consultar el saldo. Intenta de nuevo más tarde.", needsScope: false, needsLogin: false, balance: null };
      if (pintarAlFinal) pintarWalletEstado(estadoError);
      return estadoError;
    });
  }
  cargarWalletRouticket();
  var PILOT_COURSES = {
    "de-cero-a-vender": "De cero a vender con tu negocio",
    "muse-de-0-a-100": "Tu asistente de IA de 0 a 100",
    "automatizacion-con-muse": "Automatización con tu asistente de IA",
    "marketing-redes-sociales": "Marketing en redes sociales",
    "campanas-publicitarias": "Campañas publicitarias",
    "ventas-whatsapp-marketplace": "Ventas por WhatsApp y compraventa",
    "routicket-para-negocios": "Negocios locales: menús, reservas y mapa",
    "contabilidad-basica": "Contabilidad básica para empezar un negocio",
    "excel-desde-cero": "Excel desde cero",
    "integraciones-mercado-pago-libre": "Integraciones con Mercado Pago y Mercado Libre"
  };
  function currentTokens() {
    try { return JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { return {}; }
  }
  function purchaseRequestKey(slug) {
    var keyName = "ac-course-purchase-key-" + slug;
    var value = sessionStorage.getItem(keyName);
    if (!value) {
      value = window.crypto && crypto.randomUUID ? crypto.randomUUID() : (String(Date.now()) + Math.random().toString(36).slice(2));
      value = value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 80);
      sessionStorage.setItem(keyName, value);
    }
    return value;
  }
  function purchaseNote(button, message, kind) {
    var parent = button && button.parentElement;
    if (!parent) return;
    var note = parent.querySelector(".ac-buy-note");
    if (!note) {
      note = document.createElement("small");
      note.className = "ac-buy-note";
      parent.appendChild(note);
    }
    note.textContent = message;
    note.dataset.state = kind || "";
  }
  function setPurchaseButton(button, label, state, disabled) {
    button.textContent = label;
    button.dataset.accessState = state;
    button.disabled = Boolean(disabled);
    button.setAttribute("aria-label", label + " · " + (PILOT_COURSES[button.dataset.courseSlug] || "curso"));
  }
  function ensurePurchaseButton(slug) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "btn ac-buy-button";
    button.dataset.courseSlug = slug;
    setPurchaseButton(button, "Comprar · $10 MXN", "unverified", false);
    button.addEventListener("click", function () { iniciarCompraCurso(button); });
    return button;
  }
  function ensurePurchaseHistory() {
    var panel = document.getElementById("ac-purchase-history");
    if (panel) return panel;
    var catalog = document.getElementById("catalogo");
    if (!catalog || !catalog.hasAttribute("data-historial-compras")) return null;
    panel = document.createElement("section");
    panel.id = "ac-purchase-history";
    panel.className = "ac-purchase-history";
    panel.setAttribute("aria-labelledby", "ac-purchase-history-title");
    var heading = document.createElement("h2");
    heading.id = "ac-purchase-history-title";
    heading.textContent = "Mis compras";
    var content = document.createElement("div");
    content.className = "ac-purchase-history-list";
    content.setAttribute("aria-live", "polite");
    var message = document.createElement("p");
    message.className = "ac-purchase-history-message";
    message.textContent = "Conecta tu cuenta Routicket para consultar tus cursos comprados.";
    panel.append(heading, content, message);
    var priceNote = catalog.querySelector(".ac-price-note");
    if (priceNote && priceNote.nextSibling) catalog.insertBefore(panel, priceNote.nextSibling);
    else catalog.insertBefore(panel, catalog.firstChild);
    return panel;
  }
  function renderPurchaseHistory(history) {
    var panel = ensurePurchaseHistory();
    if (!panel) return;
    var list = panel.querySelector(".ac-purchase-history-list");
    var message = panel.querySelector(".ac-purchase-history-message");
    list.replaceChildren();
    if (!Array.isArray(history) || !history.length) {
      message.textContent = "Aún no hay cursos comprados en esta cuenta.";
      return;
    }
    message.textContent = "Acceso permanente · pagos verificados en Wallet Routicket.";
    history.forEach(function (purchase) {
      if (!purchase || !PILOT_COURSES[purchase.courseSlug]) return;
      var row = document.createElement("article");
      row.className = "ac-purchase-history-item";
      var details = document.createElement("div");
      var title = document.createElement("strong");
      title.textContent = purchase.title || PILOT_COURSES[purchase.courseSlug];
      details.appendChild(title);
      var meta = document.createElement("small");
      var purchasedDate = purchase.purchasedAt ? new Date(purchase.purchasedAt) : null;
      var dateLabel = purchasedDate && !Number.isNaN(purchasedDate.getTime())
        ? new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" }).format(purchasedDate)
        : "Fecha registrada";
      meta.textContent = dateLabel + " · $" + (Number(purchase.price) || 10).toFixed(2) + " MXN · " + (purchase.purchaseId || "Compra confirmada");
      details.appendChild(meta);
      var open = document.createElement("button");
      open.type = "button";
      open.className = "btn ac-history-open";
      open.textContent = "Abrir curso";
      open.addEventListener("click", function () {
        var auth = currentTokens();
        if (!auth.access_token) { window.location.assign("/oauth-login"); return; }
        open.disabled = true;
        open.textContent = "Verificando acceso…";
        verificarVistaCurso(purchase.courseSlug, auth.access_token).then(function () {
          window.location.assign("/" + purchase.courseSlug);
        }).catch(function () {
          open.disabled = false;
          open.textContent = "Reintentar apertura";
          message.textContent = "No pudimos cargar el curso. Tu compra sigue guardada; vuelve a intentar en unos segundos.";
        });
      });
      row.append(details, open);
      list.appendChild(row);
    });
  }
  function verificarVistaCurso(slug, accessToken) {
    return fetch("/api/aula-conjunta?action=course-access", {
      headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
      credentials: "same-origin", cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error(data.error || "course_access_unavailable");
        var owned = Array.isArray(data.purchasedCourses) && data.purchasedCourses.indexOf(slug) !== -1;
        if (!data.active && !owned) throw new Error("course_access_not_saved");
        return fetch("/api/aula-conjunta?action=course-content&page=" + encodeURIComponent(slug + ".html"), {
          credentials: "same-origin", cache: "no-store", headers: { Accept: "text/html" }
        });
      });
    }).then(function (response) {
      if (!response.ok || !(response.headers.get("content-type") || "").toLowerCase().includes("text/html")) {
        throw new Error("course_content_unavailable");
      }
      return response.text();
    }).then(function (html) {
      if (html.length < 1000 || !/<body\b/i.test(html) || !/<\/html>/i.test(html)) throw new Error("course_content_invalid");
      return true;
    });
  }
  function actualizarEstadoCompras() {
    var buttons = Array.from(document.querySelectorAll(".ac-buy-button[data-course-slug]"));
    var auth = currentTokens();
    if (!auth.access_token) {
      buttons.forEach(function (button) { setPurchaseButton(button, "Comprar · $10 MXN", "unverified", false); });
      return;
    }
    fetch("/api/aula-conjunta?action=course-access", {
      headers: { Authorization: "Bearer " + auth.access_token, Accept: "application/json" }, cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error(data.error || "course_access_unavailable");
        var owned = new Set(Array.isArray(data.purchasedCourses) ? data.purchasedCourses : []);
        renderPurchaseHistory(data.purchaseHistory || []);
        buttons.forEach(function (button) {
          var slug = button.dataset.courseSlug;
          if (data.active || owned.has(slug)) {
            setPurchaseButton(button, data.active ? "Abrir con acceso Premium" : "Comprado · Abrir curso", "owned", false);
            purchaseNote(button, data.active ? "Tu acceso activo incluye este curso." : "Compra confirmada en tu Wallet.", "success");
          } else {
            setPurchaseButton(button, "Comprar · $10 MXN", "unowned", false);
            purchaseNote(button, "Acceso permanente · cargo único de $10 MXN.", "");
          }
        });
      });
    }).catch(function () {
      renderPurchaseHistory([]);
      var panel = ensurePurchaseHistory();
      if (panel) {
        var historyMessage = panel.querySelector(".ac-purchase-history-message");
        if (historyMessage) historyMessage.textContent = "No se pudo consultar el historial. Pulsa un botón para reintentar la verificación; no se realizará ningún cobro.";
      }
      buttons.forEach(function (button) {
        setPurchaseButton(button, "Reintentar verificación", "verify", false);
        purchaseNote(button, "Estamos comprobando el acceso con Routicket. Este botón no cobrará.", "error");
      });
    });
  }
  function iniciarCompraCurso(button) {
    var slug = button.dataset.courseSlug;
    if (!PILOT_COURSES[slug] || button.disabled) return;
    if (button.dataset.accessState === "owned") {
      var ownedAuth = currentTokens();
      if (!ownedAuth.access_token) { window.location.assign("/oauth-login"); return; }
      setPurchaseButton(button, "Verificando acceso…", "owned", true);
      verificarVistaCurso(slug, ownedAuth.access_token).then(function () {
        window.location.assign("/" + slug);
      }).catch(function () {
        setPurchaseButton(button, "Reintentar apertura", "owned", false);
        purchaseNote(button, "Tu compra está confirmada, pero el contenido no respondió. Intenta abrirlo de nuevo; no se hará otro cobro.", "error");
      });
      return;
    }
    if (button.dataset.accessState === "verify") {
      actualizarEstadoCompras();
      return;
    }
    var auth = currentTokens();
    if (!auth.access_token) {
      if (window.startRouticketLogin) window.startRouticketLogin().catch(function () { window.alert("No se pudo iniciar sesión con Routicket."); });
      else window.location.assign("/oauth-login");
      return;
    }
    if (!window.confirm("Comprar “" + PILOT_COURSES[slug] + "” por $10 MXN desde tu Wallet Routicket? El acceso al curso será permanente.")) return;

    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    purchaseNote(button, "Confirmando el cargo de $10 MXN…", "pending");
    fetch("/api/aula-conjunta?action=course-purchase", {
      method: "POST", headers: {
        Authorization: "Bearer " + auth.access_token,
        "Content-Type": "application/json", Accept: "application/json"
      },
      body: JSON.stringify({ courseSlug: slug, idempotencyKey: purchaseRequestKey(slug) }),
      credentials: "same-origin", cache: "no-store"
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) { return { response: response, data: data }; });
    }).then(function (result) {
      var data = result.data;
      if (result.response.ok && data.ok && (data.purchaseId || data.alreadyAccessible || data.alreadyPurchased)) {
        sessionStorage.removeItem("ac-course-purchase-key-" + slug);
        cargarWalletRouticket();
        setPurchaseButton(button, "Pago confirmado · verificando curso…", "owned", true);
        purchaseNote(button, data.alreadyAccessible ? "Tu plan ya incluye este curso." : "Pago confirmado. Verificando que la vista individual esté lista…", "pending");
        verificarVistaCurso(slug, auth.access_token).then(function () {
          sessionStorage.removeItem("ac-course-purchase-key-" + slug);
          purchaseNote(button, data.alreadyAccessible ? "Acceso verificado. Abriendo curso…" : "Pago y contenido verificados. Acceso permanente activado.", "success");
          window.location.assign("/" + slug);
        }).catch(function () {
          setPurchaseButton(button, "Abrir curso · compra confirmada", "owned", false);
          purchaseNote(button, "El pago quedó registrado, pero la vista aún no respondió. No vuelvas a pagar; pulsa aquí para intentar abrirla de nuevo.", "error");
        });
        return;
      }
      if (data.error === "insufficient_funds") {
        var balance = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(Number(data.balance) || 0);
        purchaseNote(button, "Saldo disponible " + balance + ". Agrega fondos en Routicket y vuelve a intentar.", "error");
        return;
      }
      if (data.error === "wallet_scope_required" || data.error === "oauth_session_expired") {
        purchaseNote(button, "Vuelve a conectar Routicket y autoriza Wallet para comprar.", "error");
        return;
      }
      purchaseNote(button, "No se pudo confirmar. Puedes reintentar; la misma solicitud no duplicará el cargo.", "error");
    }).catch(function () {
      purchaseNote(button, "No hubo confirmación del servidor. Reintenta con seguridad; se consultará la misma compra.", "error");
    }).finally(function () {
      button.removeAttribute("aria-busy");
      if (button.dataset.accessState !== "owned") button.disabled = false;
    });
  }
  function mostrarCursoRequerido() {
    var params = new URLSearchParams(window.location.search);
    var slug = params.get("curso-requerido");
    var catalog = document.getElementById("catalogo");
    if (!slug || !PILOT_COURSES[slug] || !catalog || catalog.querySelector(".ac-course-required")) return;
    var note = document.createElement("p");
    note.className = "ac-course-required";
    note.setAttribute("role", "status");
    note.textContent = "“" + PILOT_COURSES[slug] + "” requiere compra individual por $10 MXN o acceso Aula Premium. Puedes comprarlo aquí.";
    catalog.insertBefore(note, catalog.firstChild);
  }
  function agregarComprasPiloto() {
    document.querySelectorAll("#catalogo .mini-progreso[data-curso]").forEach(function (progress) {
      var slug = progress.getAttribute("data-curso");
      if (!PILOT_COURSES[slug]) return;
      var card = progress.closest(".card");
      if (!card) return;
      var actions = card.querySelector(".btn") && card.querySelector(".btn").parentElement;
      if (!actions) return;
      actions.classList.add("ac-card-actions");
      if (!card.querySelector(".ac-buy-button")) actions.appendChild(ensurePurchaseButton(slug));
    });
    var courseContent = document.querySelector("#actividades[data-curso], #examen[data-curso]");
    var slug = courseContent && courseContent.getAttribute("data-curso");
    if (!PILOT_COURSES[slug] || document.querySelector(".ac-buy-detail")) return;
    var main = document.querySelector("main");
    if (!main) return;
    var panel = document.createElement("section");
    panel.className = "ac-buy-detail";
    panel.setAttribute("aria-label", "Compra del curso");
    var heading = document.createElement("strong");
    heading.textContent = "Compra individual · $10 MXN · acceso permanente";
    panel.append(heading, ensurePurchaseButton(slug));
    var progress = main.querySelector(".progreso");
    if (progress) main.insertBefore(panel, progress);
    else main.insertBefore(panel, main.firstChild);
  }
  agregarComprasPiloto();
  ensurePurchaseHistory();
  mostrarCursoRequerido();
  actualizarEstadoCompras();
  window.addEventListener("ac-routicket-session-ready", actualizarEstadoCompras);
  /* C4: pinta el chip de Pro desde un estado. Solo escribe si el texto cambió. */
  function pintarProEstado(estado) {
    if (!estado) return;
    var chip = document.getElementById("ac-pro-chip");
    pintarNodoSiCambia(chip, '<i class="' + estado.iconClass + '" aria-hidden="true"></i><span>' + estado.label + "</span>", estado.aria, estado.title);
  }
  function cargarProRouticket(opciones) {
    var pintarAlFinal = !(opciones && opciones.pintarAlFinal === false);
    var area = document.getElementById("area-usuario");
    if (!area) return Promise.resolve(null);
    var chip = document.getElementById("ac-pro-chip");
    if (!chip) {
      chip = document.createElement("button");
      chip.id = "ac-pro-chip";
      chip.className = "ac-pro-chip";
      chip.type = "button";
      chip.setAttribute("aria-live", "polite");
      chip.addEventListener("click", function () { window.location.assign("https://routicket.com/pro"); });
      area.appendChild(chip);
    }
    /* Estado inicial: el último conocido en caché, o neutro estable
       ("Routicket Pro", sin "verificando"). */
    var proCache = leerCacheJSON(LS_PRO_CACHE);
    var estadoInicialPro = proCache || { iconClass: "fa-solid fa-star", label: "Routicket Pro", aria: "Routicket Pro", title: "Routicket Pro", active: null, expiresAt: null };
    pintarProEstado(estadoInicialPro);
    var tokens;
    try { tokens = JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { tokens = {}; }
    if (!tokens.access_token) return Promise.resolve(estadoInicialPro);
    return fetch("/api/aula-conjunta?action=pro-status", {
      headers: { Authorization: "Bearer " + tokens.access_token, Accept: "application/json" }, cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error("pro_status_unavailable");
        var estado;
        if (data.active) {
          estado = { iconClass: "fa-solid fa-star", label: "Routicket Pro activo", aria: "Suscripción Routicket Pro activa", title: data.expiresAt ? "Vigente hasta " + new Date(data.expiresAt).toLocaleDateString("es-MX") : "Suscripción Routicket Pro activa", active: true, expiresAt: data.expiresAt || null };
        } else {
          estado = { iconClass: "fa-regular fa-star", label: "Activar Routicket Pro", aria: "Ver planes Routicket Pro", title: "Una suscripción Routicket Pro vigente habilita los cursos y sus salas.", active: false, expiresAt: null };
        }
        guardarCacheJSONSiCambia(LS_PRO_CACHE, estado);
        if (pintarAlFinal) pintarProEstado(estado);
        return estado;
      });
    }).catch(function () {
      var estadoError = { iconClass: "fa-solid fa-star", label: "Pro · estado no disponible", aria: "Routicket Pro", title: "No se pudo verificar la suscripción con Routicket.", active: null, expiresAt: null };
      if (pintarAlFinal) pintarProEstado(estadoError);
      return estadoError;
    });
  }
  var cloudSyncTimer = null;
  var cloudSyncBusy = false;
  var cloudSyncAgain = false;
  function queueCloudSync(immediate) {
    if (!sessionStorage.getItem("ac-oauth-tokens")) return Promise.resolve(false);
    if (!immediate) {
      window.clearTimeout(cloudSyncTimer);
      cloudSyncTimer = window.setTimeout(function () { queueCloudSync(true); }, 900);
      return Promise.resolve(false);
    }
    if (cloudSyncBusy) { cloudSyncAgain = true; return Promise.resolve(false); }
    var tokens;
    try { tokens = JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { return Promise.resolve(false); }
    if (!tokens.access_token) return Promise.resolve(false);
    cloudSyncBusy = true;
    var localProgress = leer(LS_PROGRESO) || {};
    var localProgressEvents = leer(LS_PROGRESS_EVENTS) || {};
    Object.keys(localProgress).forEach(function (key) {
      if (localProgress[key] === true && !localProgressEvents[key]) {
        localProgressEvents[key] = { done: true, updatedAt: 1 };
      }
    });
    escribirLocalSiCambia(LS_PROGRESS_EVENTS, JSON.stringify(localProgressEvents));
    var localPoints = leer(LS_PUNTOS) || {};
    var localExams = leer(LS_EXAMS) || [];
    var beforeSnapshot = JSON.stringify({ p: localProgress, pts: localPoints, exams: localExams });
    var lastStep = leer(LS_LAST_STEP);
    var courseData = [];
    try { courseData = JSON.parse((document.getElementById("datos-cursos") || {}).textContent || "[]"); } catch (_) { courseData = []; }
    var totals = {};
    var courseTitles = {};
    courseData.forEach(function (course) {
      if (course && course.slug) {
        totals[course.slug] = Number(course.total) || 0;
        courseTitles[course.slug] = course.titulo || course.title || course.slug;
      }
    });
    var currentProgressBar = document.getElementById("progreso-curso");
    if (currentProgressBar) {
      var currentCourseSlug = currentProgressBar.getAttribute("data-curso") || "";
      var currentCourseTotal = Number(currentProgressBar.getAttribute("data-total")) || 0;
      var currentHeading = document.querySelector("main h1") || document.querySelector("h1");
      if (currentCourseSlug && currentCourseTotal) totals[currentCourseSlug] = currentCourseTotal;
      if (currentCourseSlug && currentHeading) courseTitles[currentCourseSlug] = currentHeading.textContent.trim();
    }
    return fetch("/api/aula-conjunta?action=sync", {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + tokens.access_token },
      body: JSON.stringify({
        progress: localProgress, progressEvents: localProgressEvents, points: localPoints,
        exams: localExams, lastStep: lastStep,
        remindersEnabled: localStorage.getItem("ac-reminders-enabled") === "true", progressEmailsEnabled: localStorage.getItem("ac-progress-emails-enabled") !== "false", courseTitles: courseTitles, totals: totals
      })
    }).then(function (response) {
      return response.json().then(function (data) {
        if (response.status === 409 && data.error === "capacity_reached") {
          throw new Error("Se completaron los 200 lugares de Aula Conjunta Premium.");
        }
        if (!response.ok || !data.ok) throw new Error(data.error || "No se pudo sincronizar.");
        var remote = data.student || {};
        if (Number.isInteger(remote.promoBalanceCents)) {
          /* C4: solo escribir y avisar si el saldo promocional cambió. */
          var promoCambio = false;
          try {
            if (localStorage.getItem("ac-promo-balance-cents") !== String(remote.promoBalanceCents)) promoCambio = true;
            if (localStorage.getItem("ac-promo-granted-at") !== String(remote.promoGrantedAt || "")) promoCambio = true;
          } catch (_) { promoCambio = true; }
          escribirLocalSiCambia("ac-promo-balance-cents", String(remote.promoBalanceCents));
          escribirLocalSiCambia("ac-promo-granted-at", String(remote.promoGrantedAt || ""));
          if (promoCambio) window.dispatchEvent(new CustomEvent("ac-promo-balance-updated", { detail: { balanceCents: remote.promoBalanceCents } }));
        }
        var mergedPoints = Object.assign({}, remote.points || {});
        Object.keys(localPoints).forEach(function (key) {
          mergedPoints[key] = Math.max(Number(mergedPoints[key]) || 0, Number(localPoints[key]) || 0);
        });
        var remoteExams = Array.isArray(remote.exams) ? remote.exams : [];
        var mergedProgress = remote.progress || {};
        /* C4: escribir en localStorage solo si el valor cambió, para no
           repintar el progreso si nada cambió. */
        escribirLocalSiCambia(LS_PROGRESO, JSON.stringify(mergedProgress));
        escribirLocalSiCambia(LS_PROGRESS_EVENTS, JSON.stringify(remote.progressEvents || localProgressEvents));
        escribirLocalSiCambia(LS_PUNTOS, JSON.stringify(mergedPoints));
        escribirLocalSiCambia(LS_EXAMS, JSON.stringify(remoteExams));
        var status = document.getElementById("ac-cloud-status");
        if (status && status.textContent !== "Sincronizado") status.textContent = "Sincronizado";
        var snapshot = JSON.stringify({ p: mergedProgress, pts: mergedPoints, exams: remoteExams });
        sessionStorage.setItem("ac-cloud-snapshot", snapshot);
        if (beforeSnapshot !== snapshot && sessionStorage.getItem("ac-cloud-refresh") !== "done") {
          sessionStorage.setItem("ac-cloud-refresh", "done");
          window.location.reload();
        }
      });
    }).catch(function (error) {
      var status = document.getElementById("ac-cloud-status");
      if (status) status.textContent = error.message.indexOf("200 lugares") !== -1 ? error.message : "Sin conexión · avance guardado en este dispositivo";
    }).finally(function () {
      cloudSyncBusy = false;
      if (cloudSyncAgain) { cloudSyncAgain = false; queueCloudSync(true); }
    });
  }
  window.queueAulaCloudSync = queueCloudSync;
  function pedirUsuario(accessToken, refreshToken, refreshTokenExpiresIn) {
    return fetch("/oauth/userinfo.php", {
      headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
      cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error("La sesión de Routicket venció.");
        return fetch("/api/aula-conjunta?action=login-session", {
          method: "POST", credentials: "same-origin",
          headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            refresh_token: refreshToken || "",
            refresh_token_expires_in: Number(refreshTokenExpiresIn) || undefined
          }), cache: "no-store"
        }).then(function (sessionResponse) {
          if (!sessionResponse.ok) throw new Error("No se pudo asegurar la sesión para tus cursos.");
          return sessionResponse.json().catch(function () { return {}; }).then(function (sessionData) {
            if (Number.isInteger(sessionData.student && sessionData.student.promoBalanceCents)) {
              try { localStorage.setItem("ac-promo-balance-cents", String(sessionData.student.promoBalanceCents)); } catch (_) {}
              window.dispatchEvent(new CustomEvent("ac-promo-balance-updated", { detail: { balanceCents: sessionData.student.promoBalanceCents } }));
            }
            mostrarSesion(data.user);
            return data.user;
          });
        });
      });
    });
  }

  function guardarTokens(tokens) {
    var saved = Object.assign({}, tokens, { expires_at: Date.now() + Number(tokens.expires_in || 0) * 1000 });
    sessionStorage.setItem("ac-oauth-tokens", JSON.stringify(saved));
    return saved;
  }

  function renovarSesionEnServidor(previousTokens) {
    return fetch("/api/aula-conjunta?action=session-refresh", {
      method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: "{}", cache: "no-store"
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        if (response.ok && data.access_token) {
          var nextTokens = guardarTokens(data);
          return pedirUsuario(nextTokens.access_token, nextTokens.refresh_token, nextTokens.refresh_token_expires_in);
        }
        if (response.status === 401 && data.error === "persistent_session_missing" && previousTokens && previousTokens.refresh_token) {
          return fetch("/oauth/token.php", {
            method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
              grant_type: "refresh_token", client_id: "rtk_60a42bedb5fd0081c46bdafb8cbd6bdf",
              refresh_token: previousTokens.refresh_token
            }), cache: "no-store"
          }).then(function (legacyResponse) {
            return legacyResponse.json().then(function (legacyData) {
              if (!legacyResponse.ok || !legacyData.access_token) throw new Error("La sesión de Routicket venció.");
              var nextTokens = guardarTokens(Object.assign({}, previousTokens, legacyData));
              return pedirUsuario(nextTokens.access_token, nextTokens.refresh_token, nextTokens.refresh_token_expires_in);
            });
          });
        }
        if (response.status === 401 && data.error !== "persistent_session_missing") {
          sessionStorage.removeItem("ac-oauth-tokens");
          sessionStorage.removeItem("ac-cloud-refresh");
          borrar(LS_USUARIO);
          pintarUsuario();
          return null;
        }
        if (response.status === 401 && data.error === "persistent_session_missing") return null;
        throw new Error(data.error || "No se pudo recuperar la sesión.");
      });
    });
  }

  function cargarSesion() {
    var raw = sessionStorage.getItem("ac-oauth-tokens");
    var tokens = null;
    try { tokens = raw ? JSON.parse(raw) : null; } catch (_) { sessionStorage.removeItem("ac-oauth-tokens"); }
    if (!tokens || !tokens.access_token) return renovarSesionEnServidor(null).catch(function () { return null; });
    var pendingLoginLink = document.querySelector(".link-routicket");
    if (pendingLoginLink) {
      pendingLoginLink.hidden = true;
      pendingLoginLink.setAttribute("aria-busy", "true");
    }
    var tokenStillFresh = Number(tokens.expires_at) > Date.now() + 30_000;
    if (tokenStillFresh) {
      return pedirUsuario(tokens.access_token, tokens.refresh_token, tokens.refresh_token_expires_in)
        .catch(function () { return renovarSesionEnServidor(tokens); })
        .catch(function () { return null; });
    }
    return renovarSesionEnServidor(tokens).catch(function () { return null; });
  }
  window.acSessionReady = cargarSesion();
  window.acSessionReady.catch(function () {});
  
  window.addEventListener("online", function () { queueCloudSync(true); });

  /* El callback se procesa una sola vez y se limpia de la barra de dirección. */
  var callback = new URLSearchParams(window.location.search);
  var authCode = callback.get("code");
  var authError = callback.get("error");
  if (authCode || authError || callback.has("state")) {
    var returnedState = callback.get("state");
    var expectedState = sessionStorage.getItem("ac-oauth-state");
    var verifier = sessionStorage.getItem("ac-oauth-verifier");
    var createdAt = Number(sessionStorage.getItem("ac-oauth-created"));
    sessionStorage.removeItem("ac-oauth-state");
    sessionStorage.removeItem("ac-oauth-verifier");
    sessionStorage.removeItem("ac-oauth-created");
    history.replaceState(null, "", window.location.pathname + window.location.hash);
    if (authError) {
      window.alert("Routicket canceló el acceso. Puedes intentarlo de nuevo.");
    } else if (!authCode || !expectedState || returnedState !== expectedState || !verifier || !createdAt || Date.now() - createdAt > 5 * 60 * 1000) {
      window.alert("La solicitud de acceso venció o no coincide. Inicia sesión de nuevo.");
    } else {
      fetch("/oauth/token.php", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          client_id: "rtk_60a42bedb5fd0081c46bdafb8cbd6bdf",
          code: authCode,
          redirect_uri: "https://aulaconjunta.vercel.app/",
          code_verifier: verifier
        })
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok || !data.access_token) throw new Error(data.error || "No se pudo completar el acceso.");
          var tokens = Object.assign({}, data, { expires_at: Date.now() + Number(data.expires_in || 0) * 1000 });
          sessionStorage.setItem("ac-oauth-tokens", JSON.stringify(tokens));
          return pedirUsuario(tokens.access_token, tokens.refresh_token, tokens.refresh_token_expires_in);
        });
      }).then(function () {
        goToSavedReturnPath();
      }).catch(function (error) {
        sessionStorage.removeItem("ac-oauth-return-path");
        window.alert(error.message || "No se pudo completar el acceso con Routicket.");
      });
    }
  }

  /* Progreso: lecciones + actividades cuentan como pasos. */
  function progreso() { return leer(LS_PROGRESO) || {}; }
  function puntos() { return leer(LS_PUNTOS) || {}; }
  function contarHechas(curso) {
    var p = progreso();
    var n = 0;
    for (var k in p) { if (p[k] && k.indexOf(curso + "-") === 0) n++; }
    return n;
  }
  function contarActividadesHechas(curso) {
    var p = progreso();
    var n = 0;
    for (var k in p) { if (p[k] && k.indexOf(curso + "-act-") === 0) n++; }
    return n;
  }
  function puntosDe(curso) { return (puntos()[curso] || 0); }

  function setLastStep(course, anchor) {
    if (!course || !anchor) return;
    var step = { course: course, anchor: anchor, updatedAt: Date.now() };
    guardar(LS_LAST_STEP, step);
    history.replaceState(null, "", location.pathname + location.search + "#" + encodeURIComponent(anchor));
  }

  /* Bloqueo secuencial: una lección solo se abre si todas las anteriores
     están terminadas. La primera lección siempre se puede abrir y las ya
     terminadas se pueden repasar. Es un bloqueo de experiencia (el texto
     sigue en el HTML); no es un bloqueo de pago. */
  function idsLecciones() {
    var ids = [];
    document.querySelectorAll(".camino details[data-leccion]").forEach(function (d) { ids.push(d.getAttribute("data-leccion")); });
    return ids;
  }
  function leccionBloqueada(id) {
    var ids = idsLecciones();
    var i = ids.indexOf(id);
    if (i < 0) return false;
    var p = progreso();
    if (p[id]) return false;
    for (var j = 0; j < i; j++) { if (!p[ids[j]]) return true; }
    return false;
  }
  function mostrarAvisoBloqueo() {
    var aviso = document.getElementById("ac-aviso-bloqueo");
    if (!aviso) {
      aviso = document.createElement("p");
      aviso.id = "ac-aviso-bloqueo";
      aviso.className = "ac-aviso-bloqueo";
      aviso.setAttribute("role", "status");
      var camino = document.querySelector(".camino");
      if (!camino || !camino.parentNode) return;
      camino.parentNode.insertBefore(aviso, camino);
    }
    aviso.textContent = "Primero termina la lección anterior para abrir esta.";
    aviso.hidden = false;
    if (aviso._acTimer) window.clearTimeout(aviso._acTimer);
    aviso._acTimer = window.setTimeout(function () { aviso.hidden = true; }, 5000);
  }

  /* Barra del curso + botones "Marcar como terminada". */
  var barra = document.getElementById("progreso-curso");
  var cursoActual = barra ? barra.getAttribute("data-curso") : null;
  var totalActual = barra ? (parseInt(barra.getAttribute("data-total"), 10) || 0) : 0;
  function pintarBarraCurso() {
    if (!barra) return;
    var n = contarHechas(cursoActual);
    var pct = calcularPorcentaje(n, totalActual);
    var relleno = barra.querySelector(".relleno");
    var texto = barra.querySelector(".progreso-texto");
    if (relleno) relleno.style.width = pct + "%";
    if (texto) texto.textContent = n + " de " + totalActual + " pasos terminados (" + pct + "%) · " + puntosDe(cursoActual) + " puntos";
  }
  function pintarBoton(b) {
    var hecho = !!progreso()[b.getAttribute("data-leccion")];
    b.textContent = hecho ? "\u2713 Terminada" : "Marcar como terminada";
    b.classList.toggle("hecha", hecho);
    b.disabled = hecho;
    var des = b.parentNode ? b.parentNode.querySelector('.btn-desmarcar[data-leccion="' + b.getAttribute("data-leccion") + '"]') : null;
    if (des) des.hidden = !hecho;
  }
  function avanzarALeccionSiguiente(idActual) {
    var detalles = Array.from(document.querySelectorAll(".camino details[data-leccion]"));
    var idx = -1;
    detalles.forEach(function (d, i) { if (d.getAttribute("data-leccion") === idActual) idx = i; });
    var siguiente = idx >= 0 ? detalles[idx + 1] : null;
    if (siguiente) {
      siguiente.open = true;
      setLastStep(cursoActual, siguiente.id);
      window.setTimeout(function () { siguiente.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
    } else {
      var acts = document.getElementById("actividades");
      if (acts) window.setTimeout(function () { acts.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
    }
  }
  if (barra) {
    document.querySelectorAll(".camino details[data-leccion]").forEach(function (detail) {
      var key = detail.getAttribute("data-leccion");
      detail.id = "leccion-" + key;
      detail.addEventListener("toggle", function () {
        if (!detail.open) return;
        if (leccionBloqueada(key)) { detail.open = false; mostrarAvisoBloqueo(); return; }
        setLastStep(cursoActual, detail.id);
      });
      var summary = detail.querySelector("summary");
      if (summary) summary.addEventListener("click", function (e) {
        if (!detail.open && leccionBloqueada(key)) { e.preventDefault(); mostrarAvisoBloqueo(); }
      });
    });
    document.querySelectorAll(".btn-leccion").forEach(function (b) {
      var idBtn = b.getAttribute("data-leccion");
      var des = document.createElement("button");
      des.type = "button";
      des.className = "btn-desmarcar";
      des.setAttribute("data-leccion", idBtn);
      des.textContent = "Desmarcar";
      des.title = "Quitar la marca de terminada de esta lección";
      des.hidden = true;
      des.addEventListener("click", function () {
        var p = progreso();
        delete p[idBtn];
        guardar(LS_PROGRESO, p);
        pintarBoton(b);
        pintarBarraCurso();
        pintarCamino();
      });
      if (b.parentNode) b.parentNode.insertBefore(des, b.nextSibling);
      pintarBoton(b);
      b.addEventListener("click", function () {
        var p = progreso();
        var id = b.getAttribute("data-leccion");
        if (p[id]) return;
        p[id] = true;
        guardar(LS_PROGRESO, p);
        setLastStep(cursoActual, "leccion-" + id);
        pintarBoton(b);
        pintarBarraCurso();
        pintarCamino();
        avanzarALeccionSiguiente(id);
      });
    });
    pintarBarraCurso();
  }

  /* Mini progreso en las tarjetas del índice. */
  document.querySelectorAll(".mini-progreso").forEach(function (el) {
    var c = el.getAttribute("data-curso");
    var t = parseInt(el.getAttribute("data-total"), 10) || 0;
    var n = contarHechas(c);
    var pct = calcularPorcentaje(n, t);
    var r = el.querySelector(".mini-relleno");
    if (r) r.style.width = pct + "%";
    var tx = el.parentElement.querySelector(".mini-texto");
    if (tx) {
      tx.textContent = n > 0
        ? ("Tu avance: " + n + " de " + t + " pasos (" + pct + "%)")
        : "Aún no empezado";
    }
  });

  /* Camino de lecciones: hecha / actual / bloqueada. La bloqueada no se
     puede abrir hasta terminar las anteriores (bloqueo de experiencia:
     el texto sigue en el HTML; no es un bloqueo de pago). */
  function pintarCamino() {
    var pasos = document.querySelectorAll(".camino details");
    if (!pasos.length) return;
    var p = progreso();
    var ids = [];
    pasos.forEach(function (d) { ids.push(d.getAttribute("data-leccion")); });
    var primero = -1;
    for (var i = 0; i < ids.length; i++) { if (!p[ids[i]]) { primero = i; break; } }
    pasos.forEach(function (d, i) {
      var icono = d.querySelector(".nodo i");
      var hecho = !!p[ids[i]];
      var estado = hecho ? "hecha" : (i === primero ? "actual" : "bloqueada");
      d.classList.remove("hecha", "actual", "bloqueada");
      d.classList.add(estado);
      var sum = d.querySelector("summary");
      if (sum) {
        if (estado === "bloqueada") { sum.setAttribute("aria-disabled", "true"); sum.title = "Bloqueada: termina primero la lección anterior."; }
        else { sum.removeAttribute("aria-disabled"); sum.removeAttribute("title"); }
      }
      if (icono) icono.className = estado === "hecha" ? "fa-solid fa-check" : (estado === "actual" ? "fa-solid fa-play" : "fa-solid fa-lock");
    });
  }
  pintarCamino();

  /* Actividades estilo Duolingo. */
  var contAct = document.getElementById("actividades");
  var datosActEl = document.getElementById("datos-actividades");
  if (contAct && datosActEl) {
    var slugAct = contAct.getAttribute("data-curso");
    var acts = [];
    try { acts = JSON.parse(datosActEl.textContent); } catch (e) { acts = []; }
    var racha = 0;
    var primerIntento = {};
    var puntosEl = document.getElementById("puntos-curso");
    var rachaEl = document.getElementById("racha-curso");
    var hechosActEl = document.getElementById("hechos-actividades");
    function pintarPuntos() {
      if (puntosEl) puntosEl.textContent = puntosDe(slugAct) + " puntos";
      if (rachaEl) rachaEl.textContent = "Racha: " + racha;
      if (hechosActEl) hechosActEl.textContent = contarActividadesHechas(slugAct) + " de " + acts.length + " actividades";
    }
    function completarActividad(id, aciertoPrimerIntento) {
      var p = progreso();
      var clave = slugAct + "-act-" + id;
      var nuevo = !p[clave];
      if (nuevo) {
        p[clave] = true;
        guardar(LS_PROGRESO, p);
        var pts = puntos();
        pts[slugAct] = (pts[slugAct] || 0) + PUNTOS_POR_ACTIVIDAD;
        guardar(LS_PUNTOS, pts);
      }
      setLastStep(slugAct, "act-" + id);
      if (aciertoPrimerIntento) { racha += 1; } else { racha = 0; }
      pintarPuntos();
      pintarBarraCurso();
      return nuevo;
    }
    function registrarEvaluacion(id, correcta) {
      var all = leer(LS_EXAMS) || [];
      if (!Array.isArray(all)) all = [];
      var item = all.find(function (entry) { return entry.course === slugAct && entry.activity === id; });
      if (!item) { item = { course: slugAct, activity: id, attempts: 0, completed: false, firstTry: false }; all.push(item); }
      item.attempts = Math.min(1000, (Number(item.attempts) || 0) + 1);
      if (correcta) { item.firstTry = item.attempts === 1; item.completed = true; }
      item.updatedAt = Date.now();
      guardar(LS_EXAMS, all.slice(-300));
    }
    function feedback(card, bien, titulo, explicacion) {
      var f = card.querySelector(".feedback");
      if (!f) return;
      registrarEvaluacion(card.id.replace(/^act-/, ""), bien);
      f.className = "feedback " + (bien ? "bien" : "mal");
      f.textContent = titulo;
      if (explicacion) {
        var e = document.createElement("span");
        e.className = "explicacion";
        e.textContent = explicacion;
        f.appendChild(e);
      }
    }
    function crearTarjeta(act) {
      var card = document.createElement("div");
      card.className = "actividad";
      card.id = "act-" + act.id;
      var tipoNombres = { opcion: "Opción múltiple", vf: "Verdadero o falso", completar: "Completa la palabra", ordenar: "Ordena los pasos", relacionar: "Relaciona" };
      var tipoIconos = { opcion: "fa-list-check", vf: "fa-circle-check", completar: "fa-pen", ordenar: "fa-list-ol", relacionar: "fa-link" };
      var tipo = document.createElement("span");
      tipo.className = "tipo";
      var icono = document.createElement("i");
      icono.className = "fa-solid " + (tipoIconos[act.tipo] || "fa-question");
      tipo.appendChild(icono);
      tipo.appendChild(document.createTextNode(" " + (tipoNombres[act.tipo] || act.tipo)));
      card.appendChild(tipo);
      /* Nivel de la actividad (solo si el dato lo trae): Básico,
         Intermedio, Avanzado o Reto. Las actividades viejas, sin nivel,
         no muestran chip. */
      var nivelNombres = { basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado", reto: "Reto" };
      if (act.nivel && nivelNombres[act.nivel]) {
        var chipNivel = document.createElement("span");
        chipNivel.className = "nivel nivel-" + act.nivel;
        chipNivel.textContent = nivelNombres[act.nivel];
        card.appendChild(chipNivel);
      }
      var h = document.createElement("h3");
      h.textContent = act.pregunta;
      card.appendChild(h);
      var fb = document.createElement("div");
      fb.className = "feedback";
      if (act.tipo === "opcion" || act.tipo === "vf") {
        var textos = act.tipo === "opcion" ? act.opciones : ["Verdadero", "Falso"];
        var correcta = act.tipo === "opcion" ? act.correcta : (act.correcta ? 0 : 1);
        /* La correcta se mezcla en cada carga: no siempre es la primera. */
        var opciones = ordenOpciones(textos, correcta);
        var caja = document.createElement("div");
        caja.className = "opciones";
        var botones = [];
        opciones.forEach(function (op) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = op.texto;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            if (op.correcta) {
              b.classList.add("bien");
              botones.forEach(function (x) { x.disabled = true; });
              var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
              card.classList.add("completada");
              feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
            } else {
              primerIntento[act.id] = false;
              b.classList.add("mal");
              b.disabled = true;
              feedback(card, false, "No es esa. Inténtalo de nuevo.", null);
            }
          });
          botones.push(b);
          caja.appendChild(b);
        });
        card.appendChild(caja);
      } else if (act.tipo === "completar") {
        var partes = act.pregunta.split("___");
        var frase = document.createElement("p");
        frase.appendChild(document.createTextNode(partes[0] || ""));
        var hueco = document.createElement("span");
        hueco.className = "hueco";
        hueco.textContent = "___";
        frase.appendChild(hueco);
        frase.appendChild(document.createTextNode(partes[1] || ""));
        card.appendChild(frase);
        var cajaC = document.createElement("div");
        cajaC.className = "opciones";
        var botonesC = [];
        /* La palabra correcta también se mezcla en cada carga. */
        var opcionesC = ordenOpciones(act.opciones, act.correcta);
        opcionesC.forEach(function (op) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = op.texto;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            if (op.correcta) {
              hueco.textContent = op.texto;
              b.classList.add("bien");
              botonesC.forEach(function (x) { x.disabled = true; });
              var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
              card.classList.add("completada");
              feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
            } else {
              primerIntento[act.id] = false;
              b.classList.add("mal");
              b.disabled = true;
              feedback(card, false, "Esa palabra no encaja. Prueba otra.", null);
            }
          });
          botonesC.push(b);
          cajaC.appendChild(b);
        });
        card.appendChild(cajaC);
      } else if (act.tipo === "ordenar") {
        var orden = mezclar(act.pasos);
        var respuesta = [];
        var area = document.createElement("div");
        area.className = "pasos-respuesta";
        area.textContent = "Toca los pasos en el orden correcto:";
        var pool = document.createElement("div");
        pool.className = "opciones";
        orden.forEach(function (paso) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "btn-actividad";
          b.textContent = paso;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            b.disabled = true;
            respuesta.push(paso);
            var s = document.createElement("span");
            s.className = "paso";
            s.textContent = respuesta.length + ". " + paso;
            area.appendChild(s);
          });
          pool.appendChild(b);
        });
        card.appendChild(pool);
        card.appendChild(area);
        var btnQuitar = document.createElement("button");
        btnQuitar.type = "button";
        btnQuitar.className = "btn-actividad";
        btnQuitar.textContent = "Quitar último";
        btnQuitar.addEventListener("click", function () {
          var ultimo = respuesta.pop();
          if (ultimo === undefined) return;
          var hijos = area.querySelectorAll(".paso");
          if (hijos.length) area.removeChild(hijos[hijos.length - 1]);
          pool.querySelectorAll("button").forEach(function (b) {
            if (b.textContent === ultimo && b.disabled) b.disabled = false;
          });
        });
        card.appendChild(btnQuitar);
        var btnComprobar = document.createElement("button");
        btnComprobar.type = "button";
        btnComprobar.className = "btn-actividad";
        btnComprobar.textContent = "Comprobar orden";
        btnComprobar.addEventListener("click", function () {
          if (respuesta.length !== act.pasos.length) {
            feedback(card, false, "Toca todos los pasos en orden y luego comprueba.", null);
            return;
          }
          if (verificarOrden(respuesta, act.pasos)) {
            var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
            card.classList.add("completada");
            feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
          } else {
            primerIntento[act.id] = false;
            feedback(card, false, "Ese no es el orden. El orden correcto es: " + act.pasos.join(" → "), act.explicacion);
            respuesta = [];
            var hijos2 = area.querySelectorAll(".paso");
            for (var i = hijos2.length - 1; i >= 0; i--) area.removeChild(hijos2[i]);
            pool.querySelectorAll("button").forEach(function (b) { b.disabled = false; });
          }
        });
        card.appendChild(btnComprobar);
      } else if (act.tipo === "relacionar") {
        var terminos = act.pares.map(function (p) { return p[0]; });
        var significados = mezclar(act.pares.map(function (p) { return p[1]; }));
        var pares = document.createElement("div");
        pares.className = "pares";
        var colT = document.createElement("div");
        colT.className = "opciones";
        var colS = document.createElement("div");
        colS.className = "opciones";
        var selT = null, selS = null, hechosPares = 0;
        function botonPar(texto, lado) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = texto;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            if (lado === "t") { if (selT) selT.classList.remove("sel"); selT = b; b.classList.add("sel"); }
            else { if (selS) selS.classList.remove("sel"); selS = b; b.classList.add("sel"); }
            if (selT && selS) {
              var esPar = false;
              for (var i = 0; i < act.pares.length; i++) {
                if (act.pares[i][0] === selT.textContent && act.pares[i][1] === selS.textContent) esPar = true;
              }
              if (esPar) {
                selT.classList.remove("sel"); selS.classList.remove("sel");
                selT.classList.add("bien"); selS.classList.add("bien");
                selT.disabled = true; selS.disabled = true;
                selT = null; selS = null;
                hechosPares++;
                if (hechosPares === act.pares.length) {
                  var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
                  card.classList.add("completada");
                  feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
                }
              } else {
                primerIntento[act.id] = false;
                var bt = selT, bs = selS;
                bt.classList.add("mal"); bs.classList.add("mal");
                selT = null; selS = null;
                setTimeout(function () { bt.classList.remove("mal"); bs.classList.remove("mal"); }, 600);
                feedback(card, false, "Esa pareja no va junta. Prueba otra combinación.", null);
              }
            }
          });
          return b;
        }
        terminos.forEach(function (t) { colT.appendChild(botonPar(t, "t")); });
        significados.forEach(function (s) { colS.appendChild(botonPar(s, "s")); });
        pares.appendChild(colT);
        pares.appendChild(colS);
        card.appendChild(pares);
      }
      card.appendChild(fb);
      if (progreso()[slugAct + "-act-" + act.id]) card.classList.add("completada");
      card.addEventListener("focusin", function () { setLastStep(slugAct, card.id); });
      card.addEventListener("click", function () { setLastStep(slugAct, card.id); }, { once: true });
      return card;
    }
    acts.forEach(function (act) { contAct.appendChild(crearTarjeta(act)); });
    function openResumeTarget() {
      var anchor = decodeURIComponent(location.hash.slice(1));
      if (!anchor) return;
      var target = document.getElementById(anchor);
      if (target && target.tagName.toLowerCase() === "details") {
        var clave = target.getAttribute("data-leccion");
        if (clave && leccionBloqueada(clave)) {
          var p0 = progreso();
          var candidato = null;
          document.querySelectorAll(".camino details[data-leccion]").forEach(function (d) {
            if (!candidato && !p0[d.getAttribute("data-leccion")]) candidato = d;
          });
          target = candidato;
        }
        if (target) target.open = true;
      }
      if (target) window.setTimeout(function () { target.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80);
    }
    openResumeTarget();
    pintarPuntos();
  }

  /* Copiar al portapapeles (API moderna con alternativa). */
  function copiarTexto(texto, boton) {
    function listo() {
      var original = boton.innerHTML;
      boton.innerHTML = '<i class="fa-solid fa-check"></i> ¡Copiado!';
      boton.classList.add("copiado");
      setTimeout(function () { boton.innerHTML = original; boton.classList.remove("copiado"); }, 2000);
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = texto;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      listo();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(listo, fallback);
    } else { fallback(); }
  }
  document.querySelectorAll("[data-copy-url]").forEach(function (b) {
    b.addEventListener("click", function () { copiarTexto(b.getAttribute("data-copy-url"), b); });
  });
  document.querySelectorAll("[data-copy-text]").forEach(function (b) {
    b.addEventListener("click", function () { copiarTexto(b.getAttribute("data-copy-text"), b); });
  });
  var btnCopiarCurso = document.getElementById("btn-copiar-curso");
  if (btnCopiarCurso) {
    btnCopiarCurso.addEventListener("click", function () {
      var titulo = "";
      var h1 = document.querySelector("h1");
      if (h1) titulo = h1.textContent;
      var partes = [];
      document.querySelectorAll(".leccion-texto").forEach(function (el) {
        partes.push(el.innerText || el.textContent);
      });
      copiarTexto(titulo + "\n\n" + partes.join("\n\n"), btnCopiarCurso);
    });
  }

  /* Avance general (sidebar) y página Mi progreso. */
  var datosCursosEl = document.getElementById("datos-cursos");
  if (datosCursosEl) {
    var dc = [];
    try { dc = JSON.parse(datosCursosEl.textContent); } catch (e) { dc = []; }
    var tot = 0, hec = 0, ptsTot = 0;
    dc.forEach(function (c) { tot += c.total; hec += contarHechas(c.slug); ptsTot += puntosDe(c.slug); });
    var sb = document.getElementById("progreso-general");
    if (sb) {
      var pctG = calcularPorcentaje(hec, tot);
      var rG = sb.querySelector(".relleno");
      if (rG) rG.style.width = pctG + "%";
      var tG = sb.querySelector(".progreso-texto");
      if (tG) tG.textContent = hec + " de " + tot + " pasos (" + pctG + "%) · " + ptsTot + " puntos";
    }
    var pg = document.getElementById("pagina-progreso");
    if (pg) {
      var resumen = document.getElementById("resumen-progreso");
      if (resumen) resumen.textContent = "Llevas " + hec + " de " + tot + " pasos en " + dc.length + " cursos (" + calcularPorcentaje(hec, tot) + "%) y " + ptsTot + " puntos.";
      var lista = document.getElementById("lista-progreso");
      if (lista) {
        dc.forEach(function (c) {
          var n = contarHechas(c.slug);
          var pctC = calcularPorcentaje(n, c.total);
          var fila = document.createElement("div");
          fila.className = "fila-progreso";
          var a = document.createElement("a");
          a.href = c.slug;
          a.textContent = c.titulo;
          fila.appendChild(a);
          var bar = document.createElement("div");
          bar.className = "barra";
          var rel = document.createElement("div");
          rel.className = "relleno";
          rel.style.width = pctC + "%";
          bar.appendChild(rel);
          fila.appendChild(bar);
          var pc = document.createElement("span");
          pc.className = "pct";
          pc.textContent = pctC + "%";
          fila.appendChild(pc);
          lista.appendChild(fila);
        });
      }
    }
  }

  /* Barra inferior / sidebar: marca la sección activa. */
  var ruta = "";
  if (window.location && window.location.pathname) ruta = window.location.pathname;
  var hash = "";
  if (window.location && window.location.hash) hash = window.location.hash;
  var pagina = "cursos";
  if (ruta.indexOf("estudio") !== -1) pagina = "estudio";
  else if (ruta.indexOf("progreso") !== -1) pagina = "progreso";
  else if (ruta.indexOf("mis-compras") !== -1) pagina = "compras";
  else if (ruta.indexOf("index.html") !== -1 || ruta === "/" || ruta === "") pagina = (hash === "#lo-nuevo" ? "blog" : "inicio");
  document.querySelectorAll("[data-nav]").forEach(function (a) {
    if (a.getAttribute("data-nav") === pagina) a.classList.add("activo");
  });

  /* Sidebar: acordeón de categorías. */
  document.querySelectorAll(".cat-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var cat = btn.parentElement;
      var lista = cat.querySelector(".cat-cursos");
      var abierta = cat.classList.toggle("abierta");
      btn.setAttribute("aria-expanded", abierta ? "true" : "false");
      if (lista) lista.hidden = !abierta;
    });
  });
})();
}
/* CAMPUS_LOADER */

/* Carga la capa común del campus en portada, progreso y páginas de curso. */
if (typeof document !== "undefined" && !document.querySelector("[data-ac-campus-loader]")) {
  var campusScript = document.createElement("script");
  campusScript.src = "/campus.js?v=20261208-1";
  campusScript.setAttribute("data-ac-campus-loader", "true");
  document.head.appendChild(campusScript);
}
