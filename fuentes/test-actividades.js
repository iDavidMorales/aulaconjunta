// Prueba de la lógica del cuestionario (app.js) en Node con DOM simulado.
// Uso: node test-actividades.js
// Cubre: funciones puras, responder bien y mal en los 5 tipos, puntos,
// progreso en localStorage y el botón de copiar (ruta alternativa).
const fs = require('fs');
const path = require('path');
const assert = require('assert');

// ---------- DOM mínimo ----------
class ClassList {
  constructor() { this.set = new Set(); }
  add(...c) { c.forEach((x) => this.set.add(x)); }
  remove(...c) { c.forEach((x) => this.set.delete(x)); }
  toggle(c, force) {
    if (force === undefined) { if (this.set.has(c)) this.set.delete(c); else this.set.add(c); }
    else if (force) this.set.add(c); else this.set.delete(c);
  }
  contains(c) { return this.set.has(c); }
}
class El {
  constructor(tag) {
    this.tagName = String(tag || 'div').toUpperCase();
    this.children = [];
    this.parentElement = null;
    this.classList = new ClassList();
    this.dataset = {};
    this.style = {};
    this.attributes = {};
    this.listeners = {};
    this._text = '';
    this._innerHTML = '';
    this.disabled = false;
    this.hidden = false;
    this.value = '';
  }
  get className() { return [...this.classList.set].join(' '); }
  set className(v) { this.classList.set = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get textContent() {
    // Como en el navegador: texto propio + texto de los hijos, en orden.
    return this._text + this.children.map((c) => c.textContent).join('');
  }
  set textContent(v) { this.children = []; this._text = String(v); }
  get innerHTML() { return this._innerHTML; }
  set innerHTML(v) { this._innerHTML = String(v); this.children = []; this._text = ''; }
  get innerText() { return this.textContent; }
  setAttribute(k, v) {
    this.attributes[k] = String(v);
    if (k.startsWith('data-')) {
      const key = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      this.dataset[key] = String(v);
    }
  }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null; }
  appendChild(c) { c.parentElement = this; this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentElement = null; return c; }
  addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); }
  click() { (this.listeners.click || []).forEach((fn) => fn({ preventDefault() {} })); }
  select() {}
  querySelector(sel) { const r = this.querySelectorAll(sel); return r.length ? r[0] : null; }
  querySelectorAll(sel) {
    const out = [];
    const parts = sel.trim().split(/\s+/);
    const matchOne = (el, part) => {
      if (part.startsWith('.')) return el.classList.contains(part.slice(1));
      if (part.startsWith('[')) {
        const m = part.match(/^\[([^\]=]+)(?:="([^"]*)")?\]$/);
        if (!m) return false;
        const v = el.getAttribute(m[1]);
        return m[2] === undefined ? v !== null : v === m[2];
      }
      if (part.includes('.')) {
        const [t, c] = part.split('.');
        return el.tagName === t.toUpperCase() && el.classList.contains(c);
      }
      return el.tagName === part.toUpperCase();
    };
    const walk = (el, pi) => {
      for (const ch of el.children) {
        if (matchOne(ch, parts[pi])) {
          if (pi === parts.length - 1) out.push(ch);
          else walk(ch, pi + 1);
        }
        walk(ch, pi);
      }
    };
    walk(this, 0);
    return out;
  }
}

// ---------- localStorage simulado ----------
const store = {};
const localStorageStub = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};

// ---------- raíz del documento ----------
const root = new El('body');
const byId = {};
function reg(id, el) { byId[id] = el; root.appendChild(el); return el; }

// Datos reales de un curso generado (marketing, 12 actividades).
const html = fs.readFileSync(path.join(__dirname, 'sitio', 'marketing-redes-sociales.html'), 'utf8');
const mActs = html.match(/<script type="application\/json" id="datos-actividades">(.*?)<\/script>/s);
assert(mActs, 'no hay JSON de actividades en el HTML generado');
const acts = JSON.parse(mActs[1]);
assert.strictEqual(acts.length, 17, 'marketing debe tener 17 actividades');

// Contenedor de actividades + JSON.
const contAct = reg('actividades', new El('div'));
contAct.setAttribute('data-curso', 'marketing-redes-sociales');
const datosActEl = reg('datos-actividades', new El('script'));
datosActEl.textContent = JSON.stringify(acts);
// Marcadores de puntos/racha/hechos.
const puntosEl = reg('puntos-curso', new El('span'));
const rachaEl = reg('racha-curso', new El('span'));
const hechosEl = reg('hechos-actividades', new El('span'));
// Barra del curso (24 lecciones + 17 actividades = 41 pasos).
const barra = reg('progreso-curso', new El('div'));
barra.setAttribute('data-curso', 'marketing-redes-sociales');
barra.setAttribute('data-total', '41');
const relleno = new El('div'); relleno.className = 'relleno'; barra.appendChild(relleno);
const textoBarra = new El('p'); textoBarra.className = 'progreso-texto'; barra.appendChild(textoBarra);
// Datos de cursos (sidebar / progreso).
const datosCursosEl = reg('datos-cursos', new El('script'));
datosCursosEl.textContent = JSON.stringify([{ slug: 'marketing-redes-sociales', titulo: 'Marketing', lecciones: 24, actividades: 17, total: 41 }]);
// Botón de copiar enlace (ruta alternativa, sin Clipboard API).
const btnCopiar = new El('button');
btnCopiar.setAttribute('data-copy-url', 'https://aulaconjunta.vercel.app/marketing-redes-sociales');
btnCopiar.textContent = 'Copiar enlace';
root.appendChild(btnCopiar);

global.window = { localStorage: localStorageStub, location: { pathname: 'marketing-redes-sociales.html', hash: '' }, navigator: {} };
global.navigator = {};
global.document = {
  getElementById: (id) => byId[id] || null,
  querySelectorAll: (sel) => root.querySelectorAll(sel),
  querySelector: (sel) => root.querySelector(sel),
  createElement: (tag) => new El(tag),
  createTextNode: (t) => { const e = new El('#text'); e._text = String(t); return e; },
  execCommand: () => true,
  body: root,
};

// ---------- cargar app.js ----------
const app = require('./sitio/app.js');

// ---------- 1. funciones puras ----------
assert.strictEqual(app.PUNTOS_POR_ACTIVIDAD, 10, '10 puntos por actividad');
assert.strictEqual(app.calcularPorcentaje(6, 12), 50);
assert.strictEqual(app.calcularPorcentaje(0, 0), 0);
assert.strictEqual(app.verificarOrden([1, 2, 3], [1, 2, 3]), true);
assert.strictEqual(app.verificarOrden([2, 1, 3], [1, 2, 3]), false);
assert.strictEqual(app.verificarOrden([1, 2], [1, 2, 3]), false);
const mezclada = app.mezclar([1, 2, 3, 4, 5]);
assert.strictEqual(mezclada.length, 5);
assert.deepStrictEqual([...mezclada].sort(), [1, 2, 3, 4, 5]);
// ordenOpciones: la correcta se reparte entre posiciones, sin patrón fijo.
const ops = ['A', 'B', 'C', 'D'];
const conteo = [0, 0, 0, 0];
for (let i = 0; i < 2000; i++) {
  const orden = app.ordenOpciones(ops, 0);
  assert.strictEqual(orden.length, 4);
  assert.strictEqual(orden.filter((o) => o.correcta).length, 1, 'una sola correcta');
  assert.deepStrictEqual(orden.map((o) => o.texto).sort(), ['A', 'B', 'C', 'D']);
  assert.deepStrictEqual(ops, ['A', 'B', 'C', 'D'], 'no modifica el arreglo original');
  conteo[orden.findIndex((o) => o.correcta)]++;
}
console.log('Reparto de la correcta en 2000 mezclas (4 opciones):', conteo.join('/'));
conteo.forEach((n, i) => {
  assert(n > 300 && n < 700, 'posición ' + i + ' con reparto equilibrado: ' + n);
});
console.log('OK ordenOpciones: correcta repartida entre posiciones');
console.log('OK funciones puras');

// ---------- 2. se renderizan las 17 tarjetas ----------
assert.strictEqual(contAct.children.length, 17, '17 tarjetas renderizadas');
console.log('OK 17 tarjetas renderizadas');

// ---------- 3. opción múltiple: bien a la primera ----------
// La correcta ya no está siempre en la primera posición: se busca por texto.
const cardOpcion = contAct.children[0]; // a1, correcta según el dato
assert.strictEqual(acts[0].tipo, 'opcion');
const btnsOpcion = cardOpcion.querySelectorAll('button');
assert.strictEqual(btnsOpcion.length, 4);
const textoBienOpcion = acts[0].opciones[acts[0].correcta];
const btnBienOpcion = btnsOpcion.find((x) => x.textContent === textoBienOpcion);
assert(btnBienOpcion, 'botón de la respuesta correcta: ' + textoBienOpcion);
btnBienOpcion.click(); // correcta
let fb = cardOpcion.querySelector('.feedback');
assert(fb.textContent.includes('¡Correcto!'), 'feedback correcto: ' + fb.textContent);
assert(fb.textContent.includes('+10 puntos'), 'suma 10 puntos la primera vez');
assert.strictEqual(JSON.parse(store['ac-progreso'])['marketing-redes-sociales-act-a1'], true);
assert.strictEqual(JSON.parse(store['ac-puntos'])['marketing-redes-sociales'], 10);
assert(puntosEl.textContent.includes('10 puntos'), 'marcador de puntos: ' + puntosEl.textContent);
assert(rachaEl.textContent.includes('Racha: 1'), 'racha 1: ' + rachaEl.textContent);
console.log('OK opción múltiple correcta (+10, racha 1)');

// ---------- 4. verdadero/falso: mal y luego bien ----------
const cardVf = contAct.children[1]; // a2, vf; correcta según el dato
assert.strictEqual(acts[1].tipo, 'vf');
const btnsVf = cardVf.querySelectorAll('button');
const textoBienVf = acts[1].correcta ? 'Verdadero' : 'Falso';
const textoMalVf = acts[1].correcta ? 'Falso' : 'Verdadero';
const btnBienVf = btnsVf.find((x) => x.textContent === textoBienVf);
const btnMalVf = btnsVf.find((x) => x.textContent === textoMalVf);
assert(btnBienVf && btnMalVf, 'botones Verdadero/Falso presentes');
btnMalVf.click(); // respuesta incorrecta
fb = cardVf.querySelector('.feedback');
assert(fb.textContent.includes('No es esa'), 'feedback mal: ' + fb.textContent);
assert.strictEqual(JSON.parse(store['ac-puntos'])['marketing-redes-sociales'], 10, 'mal no suma puntos');
assert(btnMalVf.disabled, 'la opción mala queda deshabilitada');
btnBienVf.click(); // respuesta correcta, segundo intento
fb = cardVf.querySelector('.feedback');
assert(fb.textContent.includes('¡Correcto!'), 'feedback correcto tras fallo');
assert.strictEqual(JSON.parse(store['ac-puntos'])['marketing-redes-sociales'], 20);
assert(rachaEl.textContent.includes('Racha: 0'), 'la racha se reinicia al fallar: ' + rachaEl.textContent);
console.log('OK verdadero/falso mal y luego bien (+10, racha 0)');

// ---------- 5. completar: mal y luego bien ----------
const cardComp = contAct.children[2]; // a3, tipo completar
assert.strictEqual(acts[2].tipo, 'completar');
const btnsComp = cardComp.querySelectorAll('button');
const palabraBien = acts[2].opciones[acts[2].correcta];
const btnBienComp = btnsComp.find((x) => x.textContent === palabraBien);
const btnMalComp = btnsComp.find((x) => x.textContent !== palabraBien);
assert(btnBienComp && btnMalComp, 'botones de completar presentes');
btnMalComp.click(); // palabra incorrecta
fb = cardComp.querySelector('.feedback');
assert(fb.textContent.includes('no encaja'), 'feedback completar mal: ' + fb.textContent);
btnBienComp.click(); // palabra correcta
fb = cardComp.querySelector('.feedback');
assert(fb.textContent.includes('¡Correcto!'), 'feedback completar bien');
assert.strictEqual(JSON.parse(store['ac-puntos'])['marketing-redes-sociales'], 30);
console.log('OK completar mal y luego bien (+10)');

// ---------- 6. ordenar: orden correcto ----------
const idxOrdenar = acts.findIndex((a) => a.tipo === 'ordenar');
assert(idxOrdenar >= 0, 'hay actividad de ordenar');
const cardOrd = contAct.children[idxOrdenar];
const actOrd = acts[idxOrdenar];
const btnsOrd = cardOrd.querySelectorAll('button');
// Tocar los pasos en el orden correcto (los botones están mezclados).
for (const paso of actOrd.pasos) {
  const b = btnsOrd.find((x) => x.textContent === paso);
  assert(b, 'botón del paso: ' + paso);
  b.click();
}
const btnComprobar = btnsOrd.find((x) => x.textContent === 'Comprobar orden');
assert(btnComprobar, 'existe Comprobar orden');
btnComprobar.click();
fb = cardOrd.querySelector('.feedback');
assert(fb.textContent.includes('¡Correcto!'), 'feedback ordenar bien: ' + fb.textContent);
assert.strictEqual(JSON.parse(store['ac-puntos'])['marketing-redes-sociales'], 40);
console.log('OK ordenar en el orden correcto (+10)');

// ---------- 7. relacionar: todas las parejas ----------
const idxRel = acts.findIndex((a) => a.tipo === 'relacionar');
assert(idxRel >= 0, 'hay actividad de relacionar');
const cardRel = contAct.children[idxRel];
const actRel = acts[idxRel];
const btnsRel = cardRel.querySelectorAll('button');
for (const [termino, significado] of actRel.pares) {
  const bt = btnsRel.find((x) => x.textContent === termino && !x.disabled);
  const bs = btnsRel.find((x) => x.textContent === significado && !x.disabled);
  assert(bt, 'botón término: ' + termino);
  assert(bs, 'botón significado: ' + significado);
  bt.click();
  bs.click();
}
fb = cardRel.querySelector('.feedback');
assert(fb.textContent.includes('¡Correcto!'), 'feedback relacionar bien: ' + fb.textContent);
assert.strictEqual(JSON.parse(store['ac-puntos'])['marketing-redes-sociales'], 50);
console.log('OK relacionar todas las parejas (+10)');

// ---------- 8. progreso y barra ----------
assert.strictEqual(hechosEl.textContent, '5 de 17 actividades', 'hechos: ' + hechosEl.textContent);
assert(textoBarra.textContent.includes('5 de 41 pasos'), 'barra: ' + textoBarra.textContent);
assert(textoBarra.textContent.includes('50 puntos'), 'barra con puntos: ' + textoBarra.textContent);
console.log('OK progreso: ' + textoBarra.textContent);

// ---------- 9. copiar enlace (ruta alternativa) ----------
btnCopiar.click();
assert(btnCopiar.innerHTML.includes('¡Copiado!'), 'confirmación visual de copiado: ' + btnCopiar.innerHTML);
console.log('OK copiar enlace con confirmación visual (fallback)');

console.log('\nTODAS LAS PRUEBAS PASARON: 5 tipos, puntos, racha, progreso y copiar.');
process.exit(0);
