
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

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    mezclar: mezclar,
    ordenOpciones: ordenOpciones,
    verificarOrden: verificarOrden,
    calcularPorcentaje: calcularPorcentaje,
    PUNTOS_POR_ACTIVIDAD: PUNTOS_POR_ACTIVIDAD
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
      ".camino details.bloqueada summary{cursor:not-allowed;}";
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
    if ([LS_PROGRESO, LS_PUNTOS, LS_EXAMS, LS_LAST_STEP, "ac-reminders-enabled"].indexOf(clave) !== -1) queueCloudSync(false);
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
  var ACCOUNT_KEYS = [LS_PROGRESO, LS_PROGRESS_EVENTS, LS_PUNTOS, LS_EXAMS, LS_LAST_STEP, "ac-reminders-enabled"];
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
      if (autenticado) { saludo.replaceChildren(); var greetingIcon = document.createElement("i"); greetingIcon.className = "fa-solid fa-circle-user"; greetingIcon.setAttribute("aria-hidden", "true"); var greetingText = document.createElement("span"); greetingText.textContent = "Hola, " + u.nombre; saludo.append(greetingIcon, greetingText); saludo.setAttribute("title", "Sesión iniciada: " + u.nombre); }
    }
    if (salir) { salir.hidden = !autenticado; salir.innerHTML = '<i class="fa-solid fa-arrow-right-from-bracket" aria-hidden="true"></i>'; salir.setAttribute("aria-label", "Cerrar sesión"); salir.title = "Cerrar sesión"; }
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

  function mostrarSesion(user) {
    if (!user || !user.id) return;
    var name = user.nombre || user.usuario || user.email || "usuario";
    var cuentaCambio = activarCuentaPorCorreo(user.email);
    guardar(LS_USUARIO, { nombre: name, correo: user.email || "", proveedor: "routicket" });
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
    setPurchaseButton(button, "Comprar con Wallet · $10 MXN", "unverified", false);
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
      buttons.forEach(function (button) { setPurchaseButton(button, "Comprar con Wallet · $10 MXN", "unverified", false); });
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
            setPurchaseButton(button, "Comprar con Wallet · $10 MXN", "unowned", false);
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
  function pedirUsuario(accessToken) {
    return fetch("/oauth/userinfo.php", {
      headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
      cache: "no-store"
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error("La sesión de Routicket venció.");
        return fetch("/api/aula-conjunta?action=login-session", {
          method: "POST", credentials: "same-origin",
          headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json", Accept: "application/json" },
          body: "{}", cache: "no-store"
        }).then(function (sessionResponse) {
          if (!sessionResponse.ok) throw new Error("No se pudo asegurar la sesión para tus cursos.");
          mostrarSesion(data.user);
          return data.user;
        });
      });
    });
  }

  function cargarSesion() {
    var raw = sessionStorage.getItem("ac-oauth-tokens");
    if (!raw) return;
    var tokens;
    try { tokens = JSON.parse(raw); } catch (_) { sessionStorage.removeItem("ac-oauth-tokens"); return; }
    if (!tokens || !tokens.access_token) return;
    var pendingLoginLink = document.querySelector(".link-routicket");
    if (pendingLoginLink) {
      pendingLoginLink.hidden = true;
      pendingLoginLink.setAttribute("aria-busy", "true");
    }
    var renovar = Number(tokens.expires_at) < Date.now() + 30_000;
    var ready = renovar && tokens.refresh_token
      ? fetch("/oauth/token.php", {
        method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ grant_type: "refresh_token", client_id: "rtk_60a42bedb5fd0081c46bdafb8cbd6bdf", refresh_token: tokens.refresh_token })
      }).then(function (response) { return response.json(); }).then(function (data) {
        if (!data.access_token) throw new Error("La sesión de Routicket venció.");
        tokens = Object.assign({}, tokens, data, { expires_at: Date.now() + Number(data.expires_in || 0) * 1000 });
        sessionStorage.setItem("ac-oauth-tokens", JSON.stringify(tokens));
      })
      : Promise.resolve();
    ready.then(function () { return pedirUsuario(tokens.access_token); }).catch(function () {
      sessionStorage.removeItem("ac-oauth-tokens");
      sessionStorage.removeItem("ac-cloud-refresh");
      borrar(LS_USUARIO);
      pintarUsuario();
    });
  }
  cargarSesion();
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
          return pedirUsuario(tokens.access_token);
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
