/* Prueba de humo: renderiza todas las vistas y ejecuta acciones clave
   sobre un DOM simulado mínimo, para detectar errores en ejecución. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const mkEl = (tag = 'div') => {
  const el = {
    tagName: tag.toUpperCase(), children: [], _html: '', textContent: '', value: '', checked: false,
    dataset: {}, style: { setProperty() {}, removeProperty() {} }, offsetWidth: 100, clientWidth: 320,
    classList: { _s: new Set(), add(...c) { c.forEach(x => this._s.add(x)); }, remove(...c) { c.forEach(x => this._s.delete(x)); },
      toggle(c, f) { f === undefined ? (this._s.has(c) ? this._s.delete(c) : this._s.add(c)) : (f ? this._s.add(c) : this._s.delete(c)); },
      contains(c) { return this._s.has(c); } },
    set innerHTML(v) { this._html = String(v); }, get innerHTML() { return this._html; },
    appendChild(c) { this.children.push(c); return c; }, remove() {}, removeChild() {},
    addEventListener() {}, removeEventListener() {}, setAttribute() {}, getAttribute() { return null; },
    querySelector() { return null; }, querySelectorAll() { return []; }, closest() { return null; },
    focus() {}, click() {}, cloneNode() { return mkEl(tag); },
    getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 40 }; },
    getContext() { return null; }, scrollIntoView() {}
  };
  return el;
};

const registry = new Map();
const doc = {
  readyState: 'complete', title: '',
  documentElement: { dataset: {} },
  body: mkEl('body'),
  createElement: (t) => mkEl(t),
  addEventListener() {}, removeEventListener() {},
  querySelector(sel) { if (!registry.has(sel)) registry.set(sel, mkEl()); return registry.get(sel); },
  querySelectorAll() { return []; },
  getElementById() { return null; },
  elementFromPoint() { return null; }
};

const store = new Map();
const win = {
  innerWidth: 1440, innerHeight: 900, devicePixelRatio: 1, scrollTo() {},
  addEventListener() {}, removeEventListener() {},
  matchMedia: () => ({ matches: false }),
  localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) },
  setTimeout: () => 0, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0
};

const sandbox = {
  window: win, document: doc, console,
  localStorage: win.localStorage, setTimeout: win.setTimeout, setInterval: win.setInterval,
  requestAnimationFrame: win.requestAnimationFrame, Blob: class {}, URL: { createObjectURL: () => '', revokeObjectURL() {} },
  Math, Date, JSON, Number, String, Object, Array, Set, Map, Boolean, Error, isNaN, parseInt, parseFloat
};
sandbox.globalThis = sandbox;
sandbox.window.document = doc;

const code = readFileSync('app.js', 'utf8')
  + '\nglobalThis.__T = { VIEWS, state, actions, toggleTask, gradeCard, autoClassify, levelOf, filteredTasks, dayItems, ui, checkAchievements, pomoComplete, taskItem, lastDays, render };';

vm.createContext(sandbox);
vm.runInContext(code, sandbox);

const T = sandbox.__T;
let fails = 0;
const ok = (name, fn) => {
  try { fn(); console.log('  ✓', name); }
  catch (e) { fails++; console.log('  ✗', name, '→', e.message); }
};

console.log('\nVistas:');
for (const [id, fn] of Object.entries(T.VIEWS)) {
  ok(id, () => {
    const html = fn();
    if (typeof html !== 'string' || html.length < 50) throw new Error('salida vacía');
    if (html.includes('undefined')) throw new Error('contiene "undefined"');
    if (html.includes('NaN')) throw new Error('contiene "NaN"');
  });
}

console.log('\nAcciones:');
ok('completar y descompletar tarea', () => {
  const t = T.state.tasks.find(x => !x.done);
  const before = T.state.profile.tasksDone;
  T.toggleTask(t.id);
  if (T.state.profile.tasksDone !== before + 1) throw new Error('no sumó al contador');
  T.toggleTask(t.id);
});
ok('clasificación automática de la matriz', () => {
  T.autoClassify();
  if (T.state.tasks.some(x => x.quadrant === 'sin')) throw new Error('quedaron tareas sin clasificar');
});
ok('calificar tarjeta programa el siguiente repaso', () => {
  const c = T.state.cards[0];
  const box = c.box;
  T.gradeCard('sabia');
  if (c.box !== Math.min(box + 1, 4)) throw new Error('la caja no subió');
  if (!c.next) throw new Error('sin fecha de repaso');
});
ok('olvidar devuelve la tarjeta a la caja 1', () => {
  T.ui.cardIndex = 0; T.gradeCard('olvide');
  if (T.state.cards[0].box !== 0) throw new Error('no reinició la caja');
});
ok('pomodoro suma minutos de enfoque', () => {
  const min = T.state.profile.focusMin;
  T.pomoComplete();
  if (T.state.profile.focusMin <= min) throw new Error('no registró el enfoque');
});
ok('niveles crecen de forma monótona', () => {
  let prev = 0;
  for (let xp = 0; xp < 20000; xp += 137) {
    const l = T.levelOf(xp).level;
    if (l < prev) throw new Error('el nivel bajó');
    prev = l;
  }
});
ok('filtros y búsqueda de tareas', () => {
  T.ui.q = 'javascript'; T.ui.status = 'todas'; T.ui.cat = 'todas'; T.ui.prio = 'todas';
  const r = T.filteredTasks();
  if (!r.every(t => (t.title + t.desc).toLowerCase().includes('javascript'))) throw new Error('la búsqueda no filtra');
  T.ui.q = '';
});
ok('acciones de la interfaz declaradas', () => {
  const used = new Set();
  for (const fn of Object.values(T.VIEWS)) {
    const html = fn();
    for (const m of html.matchAll(/data-act="([^"]+)"/g)) used.add(m[1]);
  }
  const missing = [...used].filter(a => !T.actions[a]);
  if (missing.length) throw new Error('sin manejador: ' + missing.join(', '));
  console.log('    (' + used.size + ' acciones verificadas)');
});
ok('estadísticas de 7 días', () => {
  const d = T.lastDays(7);
  if (d.length !== 7) throw new Error('rango incorrecto');
});
ok('vistas se re-renderizan tras cambios', () => { for (const fn of Object.values(T.VIEWS)) fn(); });

console.log(fails ? `\n${fails} prueba(s) fallaron\n` : '\nTodo en verde\n');
process.exit(fails ? 1 : 0);
