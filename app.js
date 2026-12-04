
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

  function leer(clave) {
    try {
      var v = window.localStorage.getItem(clave);
      return v ? JSON.parse(v) : null;
    } catch (e) { return null; }
  }
  function guardar(clave, valor) {
    try { window.localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) {}
  }
  function borrar(clave) {
    try { window.localStorage.removeItem(clave); } catch (e) {}
  }

  /* Entrar / Registrarme (solo en este navegador, sin servidor). */
  var form = document.getElementById("form-usuario");
  var saludo = document.getElementById("saludo-usuario");
  var salir = document.getElementById("boton-salir");
  function pintarUsuario() {
    var u = leer(LS_USUARIO);
    if (!form || !saludo || !salir) return;
    if (u && u.nombre) {
      form.hidden = true;
      saludo.hidden = false;
      salir.hidden = false;
      saludo.textContent = "Hola, " + u.nombre;
    } else {
      form.hidden = false;
      saludo.hidden = true;
      salir.hidden = true;
    }
  }
  if (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var nombre = document.getElementById("campo-nombre").value.trim();
      var correo = document.getElementById("campo-correo").value.trim();
      if (!nombre || !correo) return;
      guardar(LS_USUARIO, { nombre: nombre, correo: correo });
      pintarUsuario();
    });
  }
  if (salir) {
    salir.addEventListener("click", function () {
      borrar(LS_USUARIO);
      pintarUsuario();
    });
  }
  pintarUsuario();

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
    b.textContent = hecho ? "Terminada — tocar para desmarcar" : "Marcar como terminada";
    b.classList.toggle("hecha", hecho);
  }
  if (barra) {
    document.querySelectorAll(".btn-leccion").forEach(function (b) {
      pintarBoton(b);
      b.addEventListener("click", function () {
        var p = progreso();
        var id = b.getAttribute("data-leccion");
        if (p[id]) { delete p[id]; } else { p[id] = true; }
        guardar(LS_PROGRESO, p);
        pintarBoton(b);
        pintarBarraCurso();
        pintarCamino();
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

  /* Camino de lecciones: hecha / actual / bloqueada. La bloqueada es
     solo visual: leer sigue abierto para poder repasar cualquier lección. */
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
      if (aciertoPrimerIntento) { racha += 1; } else { racha = 0; }
      pintarPuntos();
      pintarBarraCurso();
      return nuevo;
    }
    function feedback(card, bien, titulo, explicacion) {
      var f = card.querySelector(".feedback");
      if (!f) return;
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
      return card;
    }
    acts.forEach(function (act) { contAct.appendChild(crearTarjeta(act)); });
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
          a.href = c.slug + ".html";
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
  campusScript.src = "/campus.js";
  campusScript.setAttribute("data-ac-campus-loader", "true");
  document.head.appendChild(campusScript);
}
