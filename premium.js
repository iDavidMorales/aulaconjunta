(function () {
  "use strict";
  var buy = document.getElementById("premium-buy");
  var refreshButton = document.getElementById("premium-refresh");
  var status = document.getElementById("premium-status");
  if (!buy || !status) return;

  function tokens() {
    try { return JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}"); } catch (_) { return {}; }
  }
  function say(message, kind) {
    status.textContent = message;
    status.className = "status" + (kind ? " " + kind : "");
  }
  function nextPath() {
    var raw = new URLSearchParams(location.search).get("next") || "/estudio.html";
    try {
      var target = new URL(raw, location.origin);
      if (target.origin === location.origin && target.pathname.charAt(0) === "/") return target.pathname + target.search + target.hash;
    } catch (_) {}
    return "/estudio.html";
  }
  function ensureKey() {
    var key = sessionStorage.getItem("ac-premium-purchase-key");
    if (!key) {
      key = (window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9_-]/g, "");
      sessionStorage.setItem("ac-premium-purchase-key", key);
    }
    return key;
  }
  function fetchJson(url, options) {
    return fetch(url, options).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) { return { response: response, data: data }; });
    });
  }
  function renderWallet(balance) {
    var formatted = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(Number(balance) || 0);
    say("Saldo disponible: " + formatted + ". Necesitas $250 MXN para activar 30 días; si falta saldo, deposita SPEI y valida el fondeo en Routicket.");
  }
  function refresh() {
    var auth = tokens();
    if (!auth.access_token) {
      say("Conecta tu cuenta Routicket para consultar tu saldo.");
      buy.disabled = false;
      return Promise.resolve();
    }
    buy.disabled = true;
    say("Consultando saldo y membresía…");
    return Promise.all([
      fetchJson("/api/aula-conjunta?action=wallet", { headers: { Authorization: "Bearer " + auth.access_token, Accept: "application/json" }, cache: "no-store" }),
      fetchJson("/api/aula-conjunta?action=premium-access", { headers: { Authorization: "Bearer " + auth.access_token, Accept: "application/json" }, cache: "no-store" })
    ]).then(function (results) {
      var wallet = results[0];
      var membership = results[1];
      if (membership.response.ok && membership.data.active) {
        var expiry = new Date(membership.data.expiresAt).toLocaleDateString("es-MX", { dateStyle: "long" });
        buy.innerHTML = '<i class="fa-solid fa-circle-check"></i><span>Continuar estudiando</span>';
        buy.dataset.active = "true";
        say((membership.data.provider === "routicket-pro" ? "Tu Routicket Pro habilita los cursos hasta el " : "Aula Premium está activo hasta el ") + expiry + ".", "success");
      } else {
        buy.dataset.active = "false";
        if (!wallet.response.ok && wallet.data.error === "wallet_scope_required") {
          buy.dataset.authorize = "true";
          buy.innerHTML = '<i class="fa-solid fa-key"></i><span>Autorizar Wallet</span>';
          say("Tu sesión necesita permiso de Wallet para consultar el saldo y pagar.");
          return;
        }
        buy.dataset.authorize = "false";
        buy.innerHTML = '<i class="fa-solid fa-lock-open"></i><span>Activar con Wallet · $250 MXN</span>';
        if (!wallet.response.ok || !wallet.data.ok) throw new Error("No pudimos consultar la Wallet. Vuelve a intentarlo.");
        renderWallet(wallet.data.balance);
      }
    }).catch(function (error) {
      say(error.message || "No se pudo consultar tu cuenta. Intenta de nuevo.", "error");
      buy.dataset.active = "false";
    }).finally(function () { buy.disabled = false; });
  }

  buy.addEventListener("click", function () {
    var auth = tokens();
    if (!auth.access_token) {
      if (window.startRouticketLogin) window.startRouticketLogin();
      else location.href = "/oauth-login.html";
      return;
    }
    if (buy.dataset.authorize === "true") {
      if (window.startRouticketLogin) window.startRouticketLogin();
      else location.href = "/oauth-login.html";
      return;
    }
    if (buy.dataset.active === "true") { location.assign(nextPath()); return; }
    buy.disabled = true;
    say("Confirmando el cargo de $250 MXN en tu Wallet…");
    fetchJson("/api/aula-conjunta?action=premium-purchase", {
      method: "POST", headers: { Authorization: "Bearer " + auth.access_token, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ idempotencyKey: ensureKey() }), cache: "no-store"
    }).then(function (result) {
      if (result.response.ok && result.data.ok && result.data.active) {
        sessionStorage.removeItem("ac-premium-purchase-key");
        say(result.data.alreadyActive ? "Tu acceso ya está activo. Abriendo tu curso…" : "Pago confirmado. Abriendo tu curso…", "success");
        location.assign(nextPath());
        return;
      }
      if (result.data.error === "insufficient_funds") {
        var available = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(Number(result.data.balance) || 0);
        say("Tu saldo es " + available + ". Agrega saldo SPEI, valida el depósito en Routicket y después actualízalo aquí.", "error");
        return;
      }
      if (result.data.error === "wallet_scope_required") {
        buy.dataset.authorize = "true";
        buy.innerHTML = '<i class="fa-solid fa-key"></i><span>Autorizar Wallet</span>';
        say("Falta autorizar el permiso Wallet. Vuelve a iniciar sesión con Routicket.", "error");
        return;
      }
      if (result.data.error === "idempotency_key_expired") {
        sessionStorage.removeItem("ac-premium-purchase-key");
        say("La referencia anterior ya venció y no generó un cargo nuevo. Pulsa Activar para iniciar otra operación segura.", "error");
        return;
      }
      say("No se pudo confirmar la compra. No vuelvas a pagar; intenta de nuevo para consultar la misma operación.", "error");
    }).catch(function () {
      say("No se pudo conectar para confirmar el pago. Reintenta para consultar la misma operación.", "error");
    }).finally(function () { buy.disabled = false; });
  });

  if (refreshButton) refreshButton.addEventListener("click", refresh);
  window.addEventListener("ac-routicket-session-ready", refresh);
  refresh();
})();
