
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
/* Etapas del examen, en orden. Las actividades viejas sin nivel van
   primero, como etapa "General"; las nuevas ya traen su nivel. */
var ORDEN_NIVEL = { sin: 0, basico: 1, intermedio: 2, avanzado: 3, reto: 4 };
var NOMBRE_NIVEL = { sin: "General", basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado", reto: "Reto" };
function nivelDe(act) {
  return (act.nivel && ORDEN_NIVEL[act.nivel] !== undefined) ? act.nivel : "sin";
}
function ordenarPorNivel(acts) {
  return acts.map(function (a, i) { return { a: a, i: i }; })
    .sort(function (x, y) {
      var d = ORDEN_NIVEL[nivelDe(x.a)] - ORDEN_NIVEL[nivelDe(y.a)];
      return d !== 0 ? d : x.i - y.i;
    })
    .map(function (x) { return x.a; });
}
function etapasDe(acts) {
  var vistas = [];
  acts.forEach(function (a) {
    var n = nivelDe(a);
    if (vistas.indexOf(n) === -1) vistas.push(n);
  });
  /* Siempre en orden de nivel, aunque el arreglo venga desordenado
     (a13 intermedio aparece antes que a14 básico en el dato). */
  vistas.sort(function (x, y) { return ORDEN_NIVEL[x] - ORDEN_NIVEL[y]; });
  return vistas;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    mezclar: mezclar,
    ordenOpciones: ordenOpciones,
    verificarOrden: verificarOrden,
    calcularPorcentaje: calcularPorcentaje,
    PUNTOS_POR_ACTIVIDAD: PUNTOS_POR_ACTIVIDAD,
    nivelDe: nivelDe,
    ordenarPorNivel: ordenarPorNivel,
    etapasDe: etapasDe,
    NOMBRE_NIVEL: NOMBRE_NIVEL
  };
}

if (typeof document !== "undefined") {
(function () {
  var LS_PROGRESO = "ac-progreso";
  var LS_PUNTOS = "ac-puntos";
  var LS_EXAMEN = "ac-examen";

  function leer(clave) {
    try {
      var v = window.localStorage.getItem(clave);
      return v ? JSON.parse(v) : null;
    } catch (e) { return null; }
  }
  function guardar(clave, valor) {
    try { window.localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) {}
  }
  function progreso() { return leer(LS_PROGRESO) || {}; }
  function puntos() { return leer(LS_PUNTOS) || {}; }

  var cont = document.getElementById("examen");
  var datosEl = document.getElementById("datos-examen");
  if (!cont || !datosEl) return;
  var slug = cont.getAttribute("data-curso");
  var tituloCurso = cont.getAttribute("data-titulo") || "";
  var acts = [];
  try { acts = JSON.parse(datosEl.textContent); } catch (e) { acts = []; }
  if (!acts.length) return;

  var vistaInicio = document.getElementById("vista-inicio");
  var vistaPregunta = document.getElementById("vista-pregunta");
  var vistaFinal = document.getElementById("vista-final");

  /* Modo desde ?modo=examen|practica; por defecto examen. */
  var modo = "examen";
  if (window.location && window.location.search) {
    var m = window.location.search.match(/[?&]modo=(examen|practica)/);
    if (m) modo = m[1];
  }

  var ordenadas = ordenarPorNivel(acts);
  var etapas = etapasDe(ordenadas);
  var indice = 0;
  var aciertos = 0;
  var puntosSesion = 0;
  var racha = 0;
  var mejorRacha = 0;
  var resuelta = false;
  var primerIntento = true;

  function mejorGuardado() {
    var todos = leer(LS_EXAMEN) || {};
    return todos[slug] || null;
  }
  function guardarMejor() {
    var todos = leer(LS_EXAMEN) || {};
    var anterior = todos[slug];
    if (!anterior || aciertos > anterior.aciertos ||
        (aciertos === anterior.aciertos && puntosSesion > anterior.puntos)) {
      todos[slug] = { aciertos: aciertos, puntos: puntosSesion,
        mejorRacha: mejorRacha, total: ordenadas.length,
        fecha: new Date().toISOString().slice(0, 10) };
      guardar(LS_EXAMEN, todos);
    }
  }

  function mostrar(vista) {
    [vistaInicio, vistaPregunta, vistaFinal].forEach(function (v) {
      if (v) v.hidden = (v !== vista);
    });
    if (window.scrollTo) window.scrollTo(0, 0);
  }

  function pintarInicio() {
    var mejor = mejorGuardado();
    var el = document.getElementById("mejor-examen");
    if (el) {
      el.textContent = mejor
        ? ("Tu mejor puntaje: " + mejor.aciertos + " de " + mejor.total +
           " aciertos · " + mejor.puntos + " puntos · mejor racha " +
           mejor.mejorRacha + " (" + mejor.fecha + ")")
        : "Aún no has hecho este examen.";
    }
    var totalEl = document.getElementById("total-examen");
    if (totalEl) totalEl.textContent = ordenadas.length + " preguntas";
    var etapasEl = document.getElementById("etapas-examen");
    if (etapasEl) {
      etapasEl.textContent = "";
      etapas.forEach(function (n) {
        var s = document.createElement("span");
        s.className = "etapa";
        s.textContent = NOMBRE_NIVEL[n];
        etapasEl.appendChild(s);
      });
    }
    var tituloEl = document.getElementById("titulo-examen");
    if (tituloEl) tituloEl.textContent = "Modo examen — " + tituloCurso;
    mostrar(vistaInicio);
  }

  function pintarTop() {
    var act = ordenadas[indice];
    var num = document.getElementById("examen-num");
    if (num) num.textContent = "Pregunta " + (indice + 1) + " de " + ordenadas.length;
    var barra = document.getElementById("examen-barra");
    if (barra) {
      var rel = barra.querySelector(".relleno");
      if (rel) rel.style.width = calcularPorcentaje(indice, ordenadas.length) + "%";
    }
    var pts = document.getElementById("examen-puntos");
    if (pts) pts.textContent = puntosSesion + " puntos";
    var rch = document.getElementById("examen-racha");
    if (rch) rch.textContent = "Racha: " + racha;
    var etapasEl = document.getElementById("examen-etapas");
    if (etapasEl) {
      etapasEl.textContent = "";
      etapas.forEach(function (n) {
        var s = document.createElement("span");
        var pos = etapas.indexOf(n);
        var posActual = etapas.indexOf(nivelDe(act));
        s.className = "etapa" + (pos === posActual ? " actual" : (pos < posActual ? " hecha" : ""));
        s.textContent = NOMBRE_NIVEL[n];
        etapasEl.appendChild(s);
      });
    }
  }

  /* Marca la actividad como hecha en el progreso compartido (misma
     clave que app.js): solo suma 10 puntos la primera vez que se
     completa; repetirla no duplica puntos. */
  function completarActividad(id, aciertoPrimerIntento) {
    var p = progreso();
    var clave = slug + "-act-" + id;
    var nuevo = !p[clave];
    if (nuevo) {
      p[clave] = true;
      guardar(LS_PROGRESO, p);
      var pts = puntos();
      pts[slug] = (pts[slug] || 0) + PUNTOS_POR_ACTIVIDAD;
      guardar(LS_PUNTOS, pts);
      puntosSesion += PUNTOS_POR_ACTIVIDAD;
    }
    if (aciertoPrimerIntento) {
      aciertos += 1;
      racha += 1;
      if (racha > mejorRacha) mejorRacha = racha;
    } else {
      racha = 0;
    }
    pintarTop();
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

  function mostrarSiguiente(card) {
    resuelta = true;
    var btn = document.getElementById("btn-siguiente");
    if (btn) {
      btn.hidden = false;
      btn.textContent = (indice + 1 < ordenadas.length)
        ? "Siguiente pregunta" : "Ver mi resultado";
    }
  }

  function crearPregunta(act) {
    var card = document.createElement("div");
    card.className = "actividad examen-pregunta";
    card.id = "ex-" + act.id;
    var tipoNombres = { opcion: "Opción múltiple", vf: "Verdadero o falso", completar: "Completa la palabra", ordenar: "Ordena los pasos", relacionar: "Relaciona" };
    var tipoIconos = { opcion: "fa-list-check", vf: "fa-circle-check", completar: "fa-pen", ordenar: "fa-list-ol", relacionar: "fa-link" };
    var tipo = document.createElement("span");
    tipo.className = "tipo";
    var icono = document.createElement("i");
    icono.className = "fa-solid " + (tipoIconos[act.tipo] || "fa-question");
    tipo.appendChild(icono);
    tipo.appendChild(document.createTextNode(" " + (tipoNombres[act.tipo] || act.tipo)));
    card.appendChild(tipo);
    var niv = nivelDe(act);
    var chipNivel = document.createElement("span");
    chipNivel.className = "nivel nivel-" + niv;
    chipNivel.textContent = NOMBRE_NIVEL[niv];
    card.appendChild(chipNivel);
    var h = document.createElement("h3");
    h.textContent = act.pregunta;
    card.appendChild(h);
    var fb = document.createElement("div");
    fb.className = "feedback";
    if (act.tipo === "opcion" || act.tipo === "vf") {
      var textos = act.tipo === "opcion" ? act.opciones : ["Verdadero", "Falso"];
      var correcta = act.tipo === "opcion" ? act.correcta : (act.correcta ? 0 : 1);
      var opciones = ordenOpciones(textos, correcta);
      var caja = document.createElement("div");
      caja.className = "opciones";
      var botones = [];
      opciones.forEach(function (op) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = op.texto;
        b.addEventListener("click", function () {
          if (b.disabled || resuelta) return;
          if (op.correcta) {
            b.classList.add("bien");
            botones.forEach(function (x) { x.disabled = true; });
            completarActividad(act.id, primerIntento);
            card.classList.add("completada");
            feedback(card, true, "¡Correcto! +10 puntos", act.explicacion);
            mostrarSiguiente(card);
          } else {
            primerIntento = false;
            b.classList.add("mal");
            b.disabled = true;
            if (modo === "examen") {
              botones.forEach(function (x) { x.disabled = true; });
              var bien = botones.filter(function (x) { return x.textContent === textos[correcta]; })[0];
              if (bien) bien.classList.add("bien");
              completarActividadFallo();
              feedback(card, false, "No es esa. La correcta es: " + textos[correcta], act.explicacion);
              mostrarSiguiente(card);
            } else {
              feedback(card, false, "No es esa. Inténtalo de nuevo.", null);
            }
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
      var opcionesC = ordenOpciones(act.opciones, act.correcta);
      opcionesC.forEach(function (op) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = op.texto;
        b.addEventListener("click", function () {
          if (b.disabled || resuelta) return;
          if (op.correcta) {
            hueco.textContent = op.texto;
            b.classList.add("bien");
            botonesC.forEach(function (x) { x.disabled = true; });
            completarActividad(act.id, primerIntento);
            card.classList.add("completada");
            feedback(card, true, "¡Correcto! +10 puntos", act.explicacion);
            mostrarSiguiente(card);
          } else {
            primerIntento = false;
            b.classList.add("mal");
            b.disabled = true;
            if (modo === "examen") {
              botonesC.forEach(function (x) { x.disabled = true; });
              var bienC = botonesC.filter(function (x) { return x.textContent === act.opciones[act.correcta]; })[0];
              if (bienC) bienC.classList.add("bien");
              hueco.textContent = act.opciones[act.correcta];
              completarActividadFallo();
              feedback(card, false, "Esa palabra no encaja. La correcta es: " + act.opciones[act.correcta], act.explicacion);
              mostrarSiguiente(card);
            } else {
              feedback(card, false, "Esa palabra no encaja. Prueba otra.", null);
            }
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
          if (b.disabled || resuelta) return;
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
        if (resuelta) return;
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
        if (resuelta) return;
        if (respuesta.length !== act.pasos.length) {
          feedback(card, false, "Toca todos los pasos en orden y luego comprueba.", null);
          return;
        }
        if (verificarOrden(respuesta, act.pasos)) {
          completarActividad(act.id, primerIntento);
          card.classList.add("completada");
          feedback(card, true, "¡Correcto! +10 puntos", act.explicacion);
          mostrarSiguiente(card);
        } else {
          primerIntento = false;
          if (modo === "examen") {
            pool.querySelectorAll("button").forEach(function (b) { b.disabled = true; });
            completarActividadFallo();
            feedback(card, false, "Ese no es el orden. El orden correcto es: " + act.pasos.join(" → "), act.explicacion);
            mostrarSiguiente(card);
          } else {
            feedback(card, false, "Ese no es el orden. El orden correcto es: " + act.pasos.join(" → "), act.explicacion);
            respuesta = [];
            var hijos2 = area.querySelectorAll(".paso");
            for (var i = hijos2.length - 1; i >= 0; i--) area.removeChild(hijos2[i]);
            pool.querySelectorAll("button").forEach(function (b) { b.disabled = false; });
          }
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
          if (b.disabled || resuelta) return;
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
                completarActividad(act.id, primerIntento);
                card.classList.add("completada");
                feedback(card, true, "¡Correcto! +10 puntos", act.explicacion);
                mostrarSiguiente(card);
              }
            } else {
              primerIntento = false;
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
    return card;
  }

  /* Fallo en modo examen: la racha se corta, no suma acierto ni puntos.
     No marca la actividad como hecha: se puede repasar en la página del
     curso o repetir el examen. */
  function completarActividadFallo() {
    racha = 0;
    pintarTop();
  }

  function pintarPregunta() {
    resuelta = false;
    primerIntento = true;
    var act = ordenadas[indice];
    pintarTop();
    var caja = document.getElementById("examen-pregunta");
    if (caja) {
      caja.textContent = "";
      caja.appendChild(crearPregunta(act));
    }
    var btn = document.getElementById("btn-siguiente");
    if (btn) btn.hidden = true;
    var modoEl = document.getElementById("examen-modo");
    if (modoEl) modoEl.textContent = modo === "examen" ? "Modo examen" : "Modo práctica";
    mostrar(vistaPregunta);
  }

  function pintarFinal() {
    guardarMejor();
    var mejor = mejorGuardado();
    var pct = calcularPorcentaje(aciertos, ordenadas.length);
    var num = document.getElementById("final-aciertos");
    if (num) num.textContent = aciertos + " de " + ordenadas.length;
    var det = document.getElementById("final-detalle");
    if (det) det.textContent = pct + "% de aciertos · " + puntosSesion + " puntos ganados · mejor racha " + mejorRacha;
    var msg = document.getElementById("final-mensaje");
    if (msg) {
      msg.textContent = pct === 100 ? "¡Perfecto! Dominas este curso."
        : pct >= 70 ? "Muy bien. Repasa las que fallaste y repítelo."
        : pct >= 40 ? "Buen intento. Repasa las lecciones y vuelve a intentarlo."
        : "No te rindas: repasa el curso y vuelve a intentarlo.";
    }
    var mejorEl = document.getElementById("final-mejor");
    if (mejorEl) {
      mejorEl.textContent = mejor
        ? ("Tu mejor puntaje en este curso: " + mejor.aciertos + " de " + mejor.total +
           " aciertos · " + mejor.puntos + " puntos · mejor racha " + mejor.mejorRacha +
           " (" + mejor.fecha + ")")
        : "";
    }
    var nota = document.getElementById("final-nota");
    if (nota) {
      nota.textContent = "Tu avance y tus puntos se guardaron en este navegador, "
        + "junto con el resto de tu progreso. Sincronizar este puntaje con tu "
        + "cuenta de Routicket queda pendiente.";
    }
    mostrar(vistaFinal);
  }

  function empezar(nuevoModo) {
    if (nuevoModo) modo = nuevoModo;
    indice = 0;
    aciertos = 0;
    puntosSesion = 0;
    racha = 0;
    mejorRacha = 0;
    pintarPregunta();
  }

  var btnExamen = document.getElementById("btn-modo-examen");
  if (btnExamen) btnExamen.addEventListener("click", function () { empezar("examen"); });
  var btnPractica = document.getElementById("btn-modo-practica");
  if (btnPractica) btnPractica.addEventListener("click", function () { empezar("practica"); });
  var btnSig = document.getElementById("btn-siguiente");
  if (btnSig) btnSig.addEventListener("click", function () {
    if (!resuelta) return;
    if (indice + 1 < ordenadas.length) { indice += 1; pintarPregunta(); }
    else { pintarFinal(); }
  });
  var btnRepetir = document.getElementById("btn-repetir");
  if (btnRepetir) btnRepetir.addEventListener("click", function () { empezar(modo); });
  var btnCambiar = document.getElementById("btn-cambiar-modo");
  if (btnCambiar) btnCambiar.addEventListener("click", function () {
    empezar(modo === "examen" ? "practica" : "examen");
  });
  pintarInicio();
})();
}
