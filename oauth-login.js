(function () {
  "use strict";
  var status = document.getElementById("status");
  var error = document.getElementById("error");
  var spinner = document.getElementById("spinner");

  function fail(message) {
    status.textContent = "No se pudo iniciar el acceso seguro.";
    error.textContent = message;
    error.hidden = false;
    spinner.hidden = true;
  }

  async function iniciar() {
    if (!window.isSecureContext || !window.crypto || !window.crypto.subtle || !window.crypto.getRandomValues) {
      throw new Error("Abre Aula Conjunta desde su dirección HTTPS actualizada y vuelve a intentarlo.");
    }

    var verifierBytes = new Uint8Array(64);
    window.crypto.getRandomValues(verifierBytes);
    var verifier = Array.from(verifierBytes, function (value) { return value.toString(16).padStart(2, "0"); }).join("");
    var stateBytes = new Uint8Array(32);
    window.crypto.getRandomValues(stateBytes);
    var state = Array.from(stateBytes, function (value) { return value.toString(16).padStart(2, "0"); }).join("");
    var digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    var challenge = btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(digest))))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

    try {
      sessionStorage.setItem("ac-oauth-verifier", verifier);
      sessionStorage.setItem("ac-oauth-state", state);
      sessionStorage.setItem("ac-oauth-created", String(Date.now()));
    } catch (_) {
      throw new Error("El navegador bloqueó el almacenamiento temporal que protege el acceso. Habilítalo para este sitio y vuelve a intentarlo.");
    }

    var params = new URLSearchParams({
      client_id: "rtk_60a42bedb5fd0081c46bdafb8cbd6bdf",
      redirect_uri: "https://aulaconjunta.vercel.app/",
      response_type: "code",
      scope: "profile email wallet",
      code_challenge: challenge,
      code_challenge_method: "S256",
      state: state
    });
    window.location.replace("https://routicket.com/oauth/authorize.php?" + params.toString());
  }

  iniciar().catch(fail);
}());
