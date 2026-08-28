"use strict";
/* =========================================================
   MI KIT DE PRODUCTIVIDAD PERSONAL
   Aplicación de productividad para estudiantes y devs.
   TypeScript · sin frameworks · persistencia local
   ========================================================= */
/* ---------------------------------------------------------
   2. UTILIDADES
--------------------------------------------------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const pad = (n) => String(n).padStart(2, '0');
function iso(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function parseISO(s) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
}
const today = () => iso(new Date());
function addDays(s, n) {
    const d = parseISO(s);
    d.setDate(d.getDate() + n);
    return iso(d);
}
function daysBetween(a, b) {
    return Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86400000);
}
const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DOWS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
function prettyDate(s) {
    if (!s)
        return '';
    const d = parseISO(s);
    const diff = daysBetween(today(), s);
    if (diff === 0)
        return 'Hoy';
    if (diff === 1)
        return 'Mañana';
    if (diff === -1)
        return 'Ayer';
    return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3).toLowerCase()}`;
}
function clock(sec) {
    const m = Math.floor(Math.max(0, sec) / 60);
    const s = Math.max(0, sec) % 60;
    return `${pad(m)}:${pad(s)}`;
}
function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
/* Almacenamiento: usa localStorage y, si el entorno lo bloquea
   (por ejemplo una vista previa en sandbox), cae a memoria para que
   la aplicación siga funcionando en la sesión actual. */
const memoryStore = new Map();
let persistent = true;
const storage = {
    get(key) {
        var _a;
        try {
            return window.localStorage.getItem(key);
        }
        catch {
            persistent = false;
            return (_a = memoryStore.get(key)) !== null && _a !== void 0 ? _a : null;
        }
    },
    set(key, val) {
        try {
            window.localStorage.setItem(key, val);
        }
        catch {
            persistent = false;
            memoryStore.set(key, val);
        }
    },
    del(key) {
        try {
            window.localStorage.removeItem(key);
        }
        catch {
            memoryStore.delete(key);
        }
    }
};
const KEY = 'kit-productividad-v1';
/* ---------------------------------------------------------
   3. CATÁLOGOS
--------------------------------------------------------- */
const CATS = {
    estudio: { icon: '📚', label: 'Estudio' },
    desarrollo: { icon: '💻', label: 'Desarrollo' },
    academico: { icon: '📝', label: 'Académico' },
    personal: { icon: '🏠', label: 'Personal' },
    proyecto: { icon: '🚀', label: 'Proyecto' }
};
const PRIOS = {
    alta: { icon: '🔴', label: 'Alta' },
    media: { icon: '🟠', label: 'Media' },
    baja: { icon: '🟢', label: 'Baja' }
};
const QUADS = [
    { id: 'hacer', icon: '🔴', name: 'Hacer', sub: 'Urgente + Importante' },
    { id: 'planificar', icon: '🟠', name: 'Planificar', sub: 'No urgente + Importante' },
    { id: 'delegar', icon: '🟡', name: 'Delegar', sub: 'Urgente + No importante' },
    { id: 'reducir', icon: '⚪', name: 'Reducir', sub: 'No urgente + No importante' }
];
const KCOLS = [
    { id: 'ideas', icon: '💡', name: 'Ideas' },
    { id: 'porhacer', icon: '📋', name: 'Por hacer' },
    { id: 'progreso', icon: '🔨', name: 'En progreso' },
    { id: 'revision', icon: '👀', name: 'En revisión' },
    { id: 'listo', icon: '✅', name: 'Completado' }
];
const ETYPES = {
    tarea: { icon: '📋', label: 'Tarea' },
    estudio: { icon: '📚', label: 'Sesión de estudio' },
    repaso: { icon: '🧠', label: 'Repaso' },
    pomodoro: { icon: '⏱️', label: 'Sesión Pomodoro' }
};
/* Intervalos de repetición espaciada: día 1 → 2 → 4 → 7 → 14 */
const INTERVALS = [1, 2, 4, 7, 14];
const BOX_NAMES = ['Aprender', 'Repasar', 'Repasar', 'Repasar', 'Comprobar'];
const ACHIEVEMENTS = [
    { id: 'first-task', icon: '🏆', name: 'Primera tarea', desc: 'Completa tu primera tarea', test: (s) => s.profile.tasksDone >= 1 },
    { id: 'streak-3', icon: '🔥', name: '3 días seguidos', desc: 'Mantén una racha de 3 días', test: (s) => s.profile.streak >= 3 },
    { id: 'pomo-10', icon: '⏱️', name: '10 Pomodoros', desc: 'Completa 10 sesiones de enfoque', test: (s) => s.profile.pomodoros >= 10 },
    { id: 'recall-50', icon: '🧠', name: '50 preguntas', desc: 'Responde 50 preguntas de Active Recall', test: (s) => s.profile.cardsAnswered >= 50 },
    { id: 'tasks-100', icon: '🚀', name: '100 tareas', desc: 'Completa 100 tareas', test: (s) => s.profile.tasksDone >= 100 },
    { id: 'matrix', icon: '🎯', name: 'Mente ordenada', desc: 'Clasifica 5 tareas en la matriz', test: (s) => s.tasks.filter((t) => t.quadrant !== 'sin').length >= 5 },
    { id: 'focus-300', icon: '🌙', name: '5 horas de enfoque', desc: 'Acumula 300 minutos concentrado', test: (s) => s.profile.focusMin >= 300 },
    { id: 'shipper', icon: '📦', name: 'Entregado', desc: 'Mueve 3 tarjetas a Completado', test: (s) => s.kanban.filter((k) => k.column === 'listo').length >= 3 },
    { id: 'level-5', icon: '⭐', name: 'Nivel 5', desc: 'Alcanza el nivel 5', test: (s) => levelOf(s.profile.xp).level >= 5 },
    { id: 'deck-builder', icon: '🗂️', name: 'Coleccionista', desc: 'Crea 10 tarjetas de estudio', test: (s) => s.cards.length >= 10 }
];
/* ---------------------------------------------------------
   4. ESTADO INICIAL Y DATOS DE EJEMPLO
--------------------------------------------------------- */
function demoState(name) {
    const t = today();
    const mk = (title, cat, prio, q, dueOffset, done, desc = '') => ({
        id: uid(), title, desc, priority: prio, category: cat,
        due: addDays(t, dueOffset), done, quadrant: q,
        createdAt: Date.now() - Math.random() * 3e8, doneAt: done ? Date.now() : null
    });
    const card = (question, answer, deck, box, nextOffset) => ({
        id: uid(), question, answer, deck, box,
        next: addDays(t, nextOffset), asked: box * 2, correct: box * 2 - (box > 1 ? 1 : 0), lastResult: null
    });
    const kc = (title, column, priority, desc = '', dueOffset = 5) => ({ id: uid(), title, desc, column, priority, due: addDays(t, dueOffset) });
    const daily = {};
    for (let i = 6; i >= 1; i--) {
        daily[addDays(t, -i)] = {
            focus: [50, 95, 40, 110, 75, 25][i % 6],
            tasks: [2, 4, 1, 5, 3, 2][i % 6],
            pomos: [2, 4, 2, 4, 3, 1][i % 6],
            cards: [6, 10, 4, 12, 8, 3][i % 6]
        };
    }
    daily[t] = { focus: 75, tasks: 5, pomos: 3, cards: 4 };
    return {
        v: 1,
        started: false,
        theme: 'dark',
        profile: {
            name, xp: 720, streak: 3, lastActive: t,
            focusMin: 420, pomodoros: 17, tasksDone: 5, cardsAnswered: 20, cardsCorrect: 16
        },
        tasks: [
            mk('Repasar closures y scope en JavaScript', 'estudio', 'alta', 'hacer', 0, false, 'Cerrar con 5 preguntas de Active Recall.'),
            mk('Entregar informe de bases de datos', 'academico', 'alta', 'hacer', 1, false, 'Faltan las conclusiones y la bibliografía.'),
            mk('Maquetar el dashboard del proyecto', 'desarrollo', 'media', 'planificar', 2, false, 'Grid responsive + modo oscuro.'),
            mk('Preparar preguntas de la exposición', 'academico', 'media', 'planificar', 4, false),
            mk('Contestar correos del semillero', 'personal', 'baja', 'delegar', 0, false),
            mk('Configurar el repositorio del equipo', 'proyecto', 'media', 'hacer', -1, true),
            mk('Leer sobre repetición espaciada', 'estudio', 'baja', 'reducir', -2, true),
            mk('Ordenar apuntes de la semana', 'personal', 'baja', 'sin', -1, true)
        ],
        cards: [
            card('¿Qué es un Array en JavaScript?', 'Una estructura que permite almacenar múltiples valores en una sola variable, indexados desde 0 y con métodos como map, filter o reduce.', 'JavaScript', 2, 0),
            card('¿Qué diferencia hay entre let y const?', 'Ambas tienen ámbito de bloque. const no permite reasignar el enlace, aunque el contenido de un objeto sí puede mutar.', 'JavaScript', 1, 0),
            card('¿Qué es el DOM?', 'La representación en árbol del documento HTML que el navegador expone para leer y modificar la página desde JavaScript.', 'Web', 0, 0),
            card('¿Para qué sirve una clave primaria?', 'Identifica de forma única cada fila de una tabla y no admite valores nulos ni repetidos.', 'Bases de datos', 3, 2),
            card('¿Qué hace el método fetch?', 'Realiza una petición HTTP asíncrona y devuelve una promesa que resuelve en un objeto Response.', 'Web', 1, 1),
            card('¿Qué es la complejidad O(n)?', 'El tiempo de ejecución crece de forma proporcional al tamaño de la entrada.', 'Algoritmos', 0, 0)
        ],
        kanban: [
            kc('Modo colaborativo entre estudiantes', 'ideas', 'baja', 'Compartir tableros con el grupo.'),
            kc('Exportar tareas a PDF', 'ideas', 'baja'),
            kc('Vista de calendario semanal', 'porhacer', 'media', 'Con eventos arrastrables.'),
            kc('Formulario de nueva tarea', 'porhacer', 'alta', 'Validación y categorías.', 2),
            kc('Persistencia con LocalStorage', 'progreso', 'alta', 'Guardar tareas, tarjetas y estadísticas.', 1),
            kc('Diseño responsive del sidebar', 'revision', 'media', 'Falta probar en tablet.', 3),
            kc('Definir paleta y tipografías', 'listo', 'baja', '')
        ],
        events: [
            { id: uid(), date: t, title: 'Estudiar JavaScript', type: 'estudio' },
            { id: uid(), date: t, title: 'Proyecto web', type: 'tarea' },
            { id: uid(), date: t, title: 'Repaso Active Recall', type: 'repaso' },
            { id: uid(), date: addDays(t, 1), title: 'Sesión Pomodoro doble', type: 'pomodoro' },
            { id: uid(), date: addDays(t, 3), title: 'Tutoría de bases de datos', type: 'estudio' }
        ],
        pomo: {
            mode: 'focus', remaining: 25 * 60, running: false, sessions: 2,
            settings: { focus: 25, short: 5, long: 15, auto: false }
        },
        daily,
        achievements: ['first-task', 'streak-3', 'pomo-10'],
        notes: []
    };
}
let state = demoState('Sergio');
function save() {
    storage.set(KEY, JSON.stringify(state));
}
function load() {
    const raw = storage.get(KEY);
    if (!raw)
        return;
    try {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.v === 1)
            state = { ...state, ...parsed };
    }
    catch {
        /* datos corruptos: se conserva el estado por defecto */
    }
}
/* ---------------------------------------------------------
   5. NIVELES, XP Y LOGROS
--------------------------------------------------------- */
function levelOf(xp) {
    let level = 1;
    let rest = xp;
    let need = 300;
    while (rest >= need) {
        rest -= need;
        level++;
        need = 300 + (level - 1) * 100;
    }
    return { level, into: rest, need };
}
function grantXP(amount, reason) {
    const before = levelOf(state.profile.xp).level;
    state.profile.xp += amount;
    const after = levelOf(state.profile.xp).level;
    toast(`+${amount} XP · ${reason}`, 'win');
    if (after > before) {
        toast(`🎉 ¡Subiste al nivel ${after}!`, 'win');
        celebrate();
    }
    checkAchievements();
}
function checkAchievements() {
    ACHIEVEMENTS.forEach((a) => {
        if (!state.achievements.includes(a.id) && a.test(state)) {
            state.achievements.push(a.id);
            toast(`${a.icon} Logro desbloqueado: ${a.name}`, 'win');
            notify(`${a.icon} Nuevo logro: ${a.name}`);
            celebrate();
        }
    });
}
function touchStreak() {
    const t = today();
    const last = state.profile.lastActive;
    if (last === t)
        return;
    const gap = daysBetween(last, t);
    state.profile.streak = gap === 1 ? state.profile.streak + 1 : 1;
    state.profile.lastActive = t;
}
function logToday(patch) {
    var _a, _b, _c, _d, _e;
    const t = today();
    const cur = (_a = state.daily[t]) !== null && _a !== void 0 ? _a : { focus: 0, tasks: 0, pomos: 0, cards: 0 };
    state.daily[t] = {
        focus: cur.focus + ((_b = patch.focus) !== null && _b !== void 0 ? _b : 0),
        tasks: cur.tasks + ((_c = patch.tasks) !== null && _c !== void 0 ? _c : 0),
        pomos: cur.pomos + ((_d = patch.pomos) !== null && _d !== void 0 ? _d : 0),
        cards: cur.cards + ((_e = patch.cards) !== null && _e !== void 0 ? _e : 0)
    };
}
/* ---------------------------------------------------------
   6. NOTIFICACIONES Y MICROINTERACCIONES
--------------------------------------------------------- */
function toast(text, kind = 'info') {
    const box = $('#toasts');
    if (!box)
        return;
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.innerHTML = `<span>${kind === 'win' ? '✨' : kind === 'warn' ? '⚠️' : '🔔'}</span><div>${esc(text)}</div>`;
    box.appendChild(el);
    window.setTimeout(() => {
        el.classList.add('out');
        window.setTimeout(() => el.remove(), 320);
    }, 3600);
}
function notify(text) {
    state.notes.unshift({ id: uid(), text, time: Date.now(), read: false });
    state.notes = state.notes.slice(0, 30);
    paintBell();
    save();
}
function paintBell() {
    const dot = $('#bellDot');
    if (dot)
        dot.classList.toggle('hidden', !state.notes.some((n) => !n.read));
}
function celebrate() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        return;
    const colors = ['#7c6bff', '#35e0e8', '#b6f36a', '#ffb454', '#ff6b8b'];
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2.4;
    for (let i = 0; i < 26; i++) {
        const p = document.createElement('i');
        p.className = 'confetti';
        p.style.left = `${cx}px`;
        p.style.top = `${cy}px`;
        p.style.background = colors[i % colors.length];
        p.style.setProperty('--dx', `${(Math.random() - 0.5) * 460}px`);
        p.style.setProperty('--dy', `${Math.random() * 420 + 90}px`);
        p.style.setProperty('--rot', `${Math.random() * 900}deg`);
        p.style.animation = `conf ${0.9 + Math.random() * 0.7}s cubic-bezier(.2,.7,.3,1) forwards`;
        document.body.appendChild(p);
        window.setTimeout(() => p.remove(), 1700);
    }
}
function burstAt(el) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        return;
    const r = el.getBoundingClientRect();
    const colors = ['#b6f36a', '#35e0e8', '#7c6bff'];
    for (let i = 0; i < 10; i++) {
        const p = document.createElement('i');
        p.className = 'confetti';
        p.style.width = '6px';
        p.style.height = '6px';
        p.style.borderRadius = '50%';
        p.style.left = `${r.left + r.width / 2}px`;
        p.style.top = `${r.top + r.height / 2}px`;
        p.style.background = colors[i % 3];
        p.style.setProperty('--dx', `${(Math.random() - 0.5) * 130}px`);
        p.style.setProperty('--dy', `${(Math.random() - 0.7) * 120}px`);
        p.style.setProperty('--rot', `${Math.random() * 360}deg`);
        p.style.animation = 'conf .7s ease-out forwards';
        document.body.appendChild(p);
        window.setTimeout(() => p.remove(), 800);
    }
}
let drag = null;
const dropHandlers = {};
function registerDrop(group, fn) {
    dropHandlers[group] = fn;
}
function onPointerDown(ev) {
    const target = ev.target;
    if (target.closest('button, input, textarea, select, a'))
        return;
    const item = target.closest('.drag-item');
    if (!item || ev.button !== 0)
        return;
    const group = item.dataset.group || '';
    const id = item.dataset.id || '';
    const rect = item.getBoundingClientRect();
    const clone = item.cloneNode(true);
    clone.classList.add('drag-clone');
    clone.style.setProperty('--w', `${rect.width}px`);
    clone.style.left = `${rect.left}px`;
    clone.style.top = `${rect.top}px`;
    clone.style.display = 'none';
    document.body.appendChild(clone);
    drag = { id, group, el: item, clone, zone: null };
    const startX = ev.clientX, startY = ev.clientY;
    let active = false;
    const move = (e) => {
        var _a;
        if (!drag)
            return;
        const dx = e.clientX - startX, dy = e.clientY - startY;
        if (!active && Math.hypot(dx, dy) < 6)
            return;
        if (!active) {
            active = true;
            drag.clone.style.display = '';
            drag.el.classList.add('drag-ghost');
            document.body.style.userSelect = 'none';
        }
        e.preventDefault();
        drag.clone.style.left = `${rect.left + dx}px`;
        drag.clone.style.top = `${rect.top + dy}px`;
        drag.clone.style.display = 'none';
        const under = document.elementFromPoint(e.clientX, e.clientY);
        drag.clone.style.display = '';
        const zone = under ? under.closest(`[data-drop][data-group="${drag.group}"]`) : null;
        if (zone !== drag.zone) {
            (_a = drag.zone) === null || _a === void 0 ? void 0 : _a.classList.remove('over');
            zone === null || zone === void 0 ? void 0 : zone.classList.add('over');
            drag.zone = zone;
        }
    };
    const up = () => {
        var _a;
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        document.body.style.userSelect = '';
        if (!drag)
            return;
        const { zone, group: g, id: i } = drag;
        drag.el.classList.remove('drag-ghost');
        drag.clone.remove();
        zone === null || zone === void 0 ? void 0 : zone.classList.remove('over');
        drag = null;
        if (active && zone && zone.dataset.drop) {
            (_a = dropHandlers[g]) === null || _a === void 0 ? void 0 : _a.call(dropHandlers, i, zone.dataset.drop);
        }
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
}
const NAV = [
    { id: 'dashboard', icon: '🏠', label: 'Dashboard' },
    { id: 'tasks', icon: '📋', label: 'Mis tareas' },
    { id: 'matrix', icon: '🎯', label: 'Eisenhower' },
    { id: 'pomodoro', icon: '⏱️', label: 'Pomodoro' },
    { id: 'recall', icon: '🧠', label: 'Active Recall' },
    { id: 'spaced', icon: '🔄', label: 'Repetición espaciada' },
    { id: 'calendar', icon: '📅', label: 'Calendario' },
    { id: 'project', icon: '💻', label: 'Mi proyecto' },
    { id: 'stats', icon: '📊', label: 'Estadísticas' },
    { id: 'achievements', icon: '🏆', label: 'Logros' },
    { id: 'settings', icon: '⚙️', label: 'Configuración' }
];
const TITLES = {
    dashboard: { title: 'Centro de control', sub: 'Tu día, en una sola pantalla' },
    tasks: { title: 'Mis tareas', sub: 'Crea, filtra y ordena lo que tienes pendiente' },
    matrix: { title: 'Matriz de Eisenhower', sub: 'Arrastra cada tarea al cuadrante que le corresponde' },
    pomodoro: { title: 'Pomodoro', sub: 'Bloques de enfoque con descansos medidos' },
    recall: { title: 'Active Recall', sub: 'Recuerda antes de mirar la respuesta' },
    spaced: { title: 'Repetición espaciada', sub: 'Repasa justo antes de olvidar' },
    calendar: { title: 'Calendario', sub: 'Planifica estudio, repasos y sesiones' },
    project: { title: 'Mi proyecto', sub: 'App web para gestionar tareas de estudiantes' },
    stats: { title: 'Estadísticas', sub: 'Lo que realmente hiciste esta semana' },
    achievements: { title: 'Logros', sub: 'Tu progreso, desbloqueado poco a poco' },
    settings: { title: 'Configuración', sub: 'Ajustes, datos y equipo' }
};
let view = 'dashboard';
const ui = {
    q: '',
    cat: 'todas',
    prio: 'todas',
    status: 'pendientes',
    sort: 'prioridad',
    calMonth: new Date().getMonth(),
    calYear: new Date().getFullYear(),
    calMode: 'mes',
    calSel: today(),
    deck: 'todos',
    cardIndex: 0,
    revealed: false,
    sessionAsked: 0,
    sessionRight: 0,
    flowNode: 'eisenhower',
    panelOpen: false
};
/* ---------------------------------------------------------
   9. MODALES
--------------------------------------------------------- */
function openModal(inner) {
    closeModal();
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.id = 'modalBg';
    bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${inner}</div>`;
    bg.addEventListener('mousedown', (e) => { if (e.target === bg)
        closeModal(); });
    document.body.appendChild(bg);
    const first = bg.querySelector('input, textarea, select, button');
    first === null || first === void 0 ? void 0 : first.focus();
}
function closeModal() {
    var _a;
    (_a = $('#modalBg')) === null || _a === void 0 ? void 0 : _a.remove();
}
function val(id) {
    const el = $(`#${id}`);
    return el ? el.value.trim() : '';
}
function selectField(id, label, options, current) {
    return `<label class="field"><span>${label}</span><select id="${id}">${options
        .map((o) => `<option value="${o.v}" ${o.v === current ? 'selected' : ''}>${esc(o.t)}</option>`)
        .join('')}</select></label>`;
}
function taskModal(id) {
    var _a, _b, _c, _d, _e;
    const t = id ? state.tasks.find((x) => x.id === id) : undefined;
    openModal(`
    <h3>${t ? 'Editar tarea' : 'Nueva tarea'}</h3>
    <p class="eyebrow">${t ? 'Cambia lo que necesites' : 'Describe qué vas a hacer'}</p>
    <div class="fields">
      <label class="field"><span>Título</span><input id="f-title" value="${t ? esc(t.title) : ''}" placeholder="Repasar promesas en JavaScript" maxlength="120"></label>
      <label class="field"><span>Descripción</span><textarea id="f-desc" placeholder="Opcional: pasos, recursos, criterios de entrega">${t ? esc(t.desc) : ''}</textarea></label>
      <div class="row">
        <div style="flex:1;min-width:140px">${selectField('f-cat', 'Categoría', Object.keys(CATS).map((c) => ({ v: c, t: `${CATS[c].icon} ${CATS[c].label}` })), (_a = t === null || t === void 0 ? void 0 : t.category) !== null && _a !== void 0 ? _a : 'estudio')}</div>
        <div style="flex:1;min-width:140px">${selectField('f-prio', 'Prioridad', Object.keys(PRIOS).map((p) => ({ v: p, t: `${PRIOS[p].icon} ${PRIOS[p].label}` })), (_b = t === null || t === void 0 ? void 0 : t.priority) !== null && _b !== void 0 ? _b : 'media')}</div>
      </div>
      <div class="row">
        <div style="flex:1;min-width:140px"><label class="field"><span>Fecha</span><input id="f-due" type="date" value="${(_c = t === null || t === void 0 ? void 0 : t.due) !== null && _c !== void 0 ? _c : today()}"></label></div>
        <div style="flex:1;min-width:140px">${selectField('f-quad', 'Cuadrante', [{ v: 'sin', t: '➖ Sin clasificar' }, ...QUADS.map((q) => ({ v: q.id, t: `${q.icon} ${q.name}` }))], (_d = t === null || t === void 0 ? void 0 : t.quadrant) !== null && _d !== void 0 ? _d : 'sin')}</div>
      </div>
    </div>
    <div class="row" style="justify-content:flex-end">
      <button class="btn ghost" data-act="close">Cancelar</button>
      <button class="btn primary" data-act="task-save" data-id="${(_e = t === null || t === void 0 ? void 0 : t.id) !== null && _e !== void 0 ? _e : ''}">${t ? 'Guardar cambios' : 'Crear tarea'}</button>
    </div>`);
}
function saveTask(id) {
    const title = val('f-title');
    if (!title) {
        toast('Escribe un título para la tarea', 'warn');
        return;
    }
    const data = {
        title,
        desc: val('f-desc'),
        category: val('f-cat'),
        priority: val('f-prio'),
        due: val('f-due'),
        quadrant: val('f-quad')
    };
    const existing = state.tasks.find((t) => t.id === id);
    if (existing) {
        Object.assign(existing, data);
        toast('Tarea actualizada');
    }
    else {
        state.tasks.unshift({ ...data, id: uid(), done: false, createdAt: Date.now(), doneAt: null });
        toast('Tarea creada');
        if (data.due)
            syncTaskEvent(state.tasks[0]);
    }
    closeModal();
    checkAchievements();
    save();
    render();
}
function syncTaskEvent(t) {
    if (!t.due)
        return;
    if (state.events.some((e) => e.title === t.title && e.date === t.due))
        return;
    state.events.push({ id: uid(), date: t.due, title: t.title, type: 'tarea' });
}
function toggleTask(id, el) {
    const t = state.tasks.find((x) => x.id === id);
    if (!t)
        return;
    t.done = !t.done;
    t.doneAt = t.done ? Date.now() : null;
    if (t.done) {
        state.profile.tasksDone++;
        logToday({ tasks: 1 });
        touchStreak();
        if (el)
            burstAt(el);
        grantXP(t.priority === 'alta' ? 15 : 10, 'tarea completada');
        const pend = state.tasks.filter((x) => !x.done && x.priority === 'alta').length;
        if (pend === 0)
            notify('🎉 ¡Completaste todas tus tareas prioritarias!');
    }
    else {
        state.profile.tasksDone = Math.max(0, state.profile.tasksDone - 1);
    }
    save();
    render();
}
function deleteTask(id) {
    state.tasks = state.tasks.filter((t) => t.id !== id);
    toast('Tarea eliminada');
    save();
    render();
}
/* ---------------------------------------------------------
   10. PIEZAS REUTILIZABLES
--------------------------------------------------------- */
function taskItem(t, opts = {}) {
    const late = !t.done && t.due && daysBetween(today(), t.due) < 0;
    return `
  <article class="task ${t.done ? 'done' : ''} ${opts.drag ? 'drag-item' : ''}" data-group="task" data-id="${t.id}">
    <button class="check ${t.done ? 'on' : ''}" data-act="toggle" data-id="${t.id}" aria-label="${t.done ? 'Marcar como pendiente' : 'Marcar como completada'}"></button>
    <div class="task-body">
      <div class="task-title">${esc(t.title)}</div>
      ${t.desc && !opts.compact ? `<div class="task-desc">${esc(t.desc)}</div>` : ''}
      <div class="task-meta">
        <span class="tag ${t.priority}">${PRIOS[t.priority].icon} ${PRIOS[t.priority].label}</span>
        <span class="tag">${CATS[t.category].icon} ${CATS[t.category].label}</span>
        ${t.due ? `<span class="tag ${late ? 'late' : ''}">📅 ${late ? 'Venció ' : ''}${prettyDate(t.due)}</span>` : ''}
      </div>
    </div>
    <div class="task-actions">
      <button class="mini" data-act="edit-task" data-id="${t.id}" aria-label="Editar tarea" title="Editar">✏️</button>
      <button class="mini" data-act="del-task" data-id="${t.id}" aria-label="Eliminar tarea" title="Eliminar">🗑️</button>
    </div>
  </article>`;
}
function progressToday() {
    const total = state.tasks.filter((t) => !t.due || daysBetween(today(), t.due) <= 0 || t.done).length || state.tasks.length;
    const done = state.tasks.filter((t) => t.done).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { done, total, pct };
}
function dueReviews() {
    return state.cards.filter((c) => daysBetween(today(), c.next) <= 0);
}
function greeting() {
    const h = new Date().getHours();
    if (h < 6)
        return 'Buenas noches';
    if (h < 12)
        return 'Buenos días';
    if (h < 19)
        return 'Buenas tardes';
    return 'Buenas noches';
}
/* ---------------------------------------------------------
   11. VISTA: DASHBOARD
--------------------------------------------------------- */
const FLOW = {
    eisenhower: {
        icon: '🎯', name: 'Eisenhower', role: 'Priorizar',
        what: 'Separa lo urgente de lo importante y te dice qué merece tu atención primero.',
        when: 'Al empezar el día o cuando la lista de pendientes te supera.',
        example: '«Entregar el informe» es urgente e importante → Hacer. «Aprender TypeScript» es importante pero no urgente → Planificar.',
        progress: () => `${state.tasks.filter((t) => t.quadrant !== 'sin').length} de ${state.tasks.length} tareas clasificadas`
    },
    pomodoro: {
        icon: '⏱️', name: 'Pomodoro', role: 'Enfocarse',
        what: 'Divide el trabajo en bloques de 25 minutos con descansos cortos entre ellos.',
        when: 'Cuando ya sabes qué hacer y necesitas empezar sin distraerte.',
        example: '25 min maquetando el dashboard, 5 de descanso, y a la cuarta ronda un descanso largo de 15.',
        progress: () => `${state.profile.pomodoros} sesiones · ${state.profile.focusMin} min de enfoque`
    },
    recall: {
        icon: '🧠', name: 'Active Recall', role: 'Aprender',
        what: 'Te obliga a recuperar la información de memoria en lugar de releerla.',
        when: 'Después de estudiar un tema nuevo, para comprobar qué quedó realmente.',
        example: '«¿Qué es un Array en JavaScript?» → respondes en voz alta y solo después miras la respuesta.',
        progress: () => {
            const p = state.profile;
            const acc = p.cardsAnswered ? Math.round((p.cardsCorrect / p.cardsAnswered) * 100) : 0;
            return `${p.cardsAnswered} preguntas · ${acc}% de precisión`;
        }
    },
    spaced: {
        icon: '🔄', name: 'Repetición espaciada', role: 'Recordar',
        what: 'Programa cada repaso justo antes de que olvides, con intervalos crecientes.',
        when: 'Para todo lo que necesitas retener semanas o meses, no solo hasta el examen.',
        example: 'Día 1 aprendes, día 2 repasas, luego día 4, día 7 y compruebas al día 14.',
        progress: () => `${dueReviews().length} repasos pendientes · ${state.cards.length} tarjetas activas`
    }
};
function viewDashboard() {
    var _a;
    const p = state.profile;
    const prog = progressToday();
    const lvl = levelOf(p.xp);
    const todayLog = (_a = state.daily[today()]) !== null && _a !== void 0 ? _a : { focus: 0, tasks: 0, pomos: 0, cards: 0 };
    const pending = state.tasks.filter((t) => !t.done);
    const priority = [...pending].sort((a, b) => rankPrio(a) - rankPrio(b)).slice(0, 4);
    const reviews = dueReviews();
    const f = FLOW[ui.flowNode];
    return `
  <section class="grid" style="gap:18px">
    <div class="card" style="background:var(--grad-soft)">
      <div class="row" style="align-items:flex-start">
        <div style="flex:1;min-width:220px">
          <p class="eyebrow">${new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h2 style="font-size:clamp(22px,3.6vw,32px);margin-top:6px">${greeting()}, ${esc(p.name)} 👋</h2>
          <p style="color:var(--ink-2);margin:8px 0 0;max-width:52ch">
            ${pending.length === 0 ? 'No te queda nada pendiente. Buen momento para repasar o adelantar el proyecto.'
        : `Tienes <b>${pending.length}</b> tareas por delante y <b>${reviews.length}</b> repasos esperando. Empieza por lo urgente.`}
          </p>
          <div class="row" style="margin-top:14px">
            <button class="btn primary" data-act="new-task">＋ Nueva tarea</button>
            <button class="btn" data-act="go" data-view="pomodoro">⏱️ Enfocarme ahora</button>
          </div>
        </div>
        <div style="text-align:right;min-width:130px">
          <div class="mono" id="liveClock" style="font-size:30px;font-weight:600">${pad(new Date().getHours())}:${pad(new Date().getMinutes())}</div>
          <div class="eyebrow">Nivel ${lvl.level} · ${p.streak} días 🔥</div>
        </div>
      </div>
    </div>

    <div class="grid g-4">
      ${statCard('Tareas', String(state.tasks.length), `${pending.length} pendientes`, '📋')}
      ${statCard('Completadas', `${prog.done} / ${prog.total}`, `${prog.pct}% del total`, '✅')}
      ${statCard('Enfoque', `${todayLog.focus} min`, `${todayLog.pomos} pomodoros hoy`, '⏱️')}
      ${statCard('Progreso', `${prog.pct}%`, `<div class="bar" style="margin-top:8px"><i style="width:${prog.pct}%"></i></div>`, '📈')}
    </div>

    <div class="grid g-2-1">
      <div class="card">
        <div class="card-h">
          <h3>Empieza por aquí</h3>
          <span class="spacer"></span>
          <button class="btn sm ghost" data-act="go" data-view="tasks">Ver todas</button>
        </div>
        <div class="list">
          ${priority.length ? priority.map((t) => taskItem(t, { compact: true })).join('')
        : `<div class="empty"><span class="big-ico">🎉</span>Nada pendiente. Crea una tarea o repasa tus tarjetas.</div>`}
        </div>
      </div>

      <div class="grid" style="gap:16px;align-content:start">
        <div class="card">
          <div class="card-h"><h3>Tu nivel</h3></div>
          <div class="row" style="justify-content:space-between">
            <b class="display" style="font-size:26px">Nivel ${lvl.level}</b>
            <span class="mono" style="color:var(--ink-2)">${lvl.into} / ${lvl.need} XP</span>
          </div>
          <div class="bar lime" style="margin-top:10px"><i style="width:${Math.round((lvl.into / lvl.need) * 100)}%"></i></div>
          <div class="row" style="margin-top:14px;gap:16px">
            <div><div class="eyebrow">Racha</div><b class="mono">${p.streak} días</b></div>
            <div><div class="eyebrow">Enfoque</div><b class="mono">${Math.round(p.focusMin / 60)} h</b></div>
            <div><div class="eyebrow">Logros</div><b class="mono">${state.achievements.length}/${ACHIEVEMENTS.length}</b></div>
          </div>
        </div>

        <div class="card">
          <div class="card-h"><h3>Repasos de hoy</h3><span class="spacer"></span><span class="tag">${reviews.length}</span></div>
          ${reviews.length ? `
            <div class="list">${reviews.slice(0, 3).map((c) => `
              <div class="task" style="animation:none">
                <div class="task-body">
                  <div class="task-title" style="font-size:13.5px">${esc(c.question)}</div>
                  <div class="task-meta"><span class="tag">🗂️ ${esc(c.deck)}</span><span class="tag">Caja ${c.box + 1}</span></div>
                </div>
              </div>`).join('')}</div>
            <button class="btn primary sm" style="margin-top:12px;width:100%" data-act="go" data-view="recall">Repasar ahora</button>`
        : `<div class="empty" style="padding:20px"><span class="big-ico">🧠</span>Sin repasos pendientes. Vuelve mañana.</div>`}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-h">
        <h3>Las cuatro técnicas trabajan juntas</h3>
        <span class="spacer"></span>
        <span class="eyebrow">Toca cada paso</span>
      </div>
      <div class="flow">
        ${Object.entries(FLOW).map(([k, v]) => `
          <button class="flow-node ${ui.flowNode === k ? 'on' : ''}" data-act="flow" data-node="${k}">
            <span class="ico">${v.icon}</span>
            <b>${v.name}</b>
            <span>${v.role}</span>
          </button>`).join('')}
      </div>
      <div class="flow-detail">
        <div class="row" style="align-items:center">
          <span style="font-size:22px">${f.icon}</span>
          <b class="display">${f.name} · ${f.role}</b>
          <span class="spacer"></span>
          <span class="tag">${f.progress()}</span>
        </div>
        <div class="grid g-3" style="margin-top:12px;gap:12px">
          <div><div class="eyebrow">Qué hace</div><p style="margin:4px 0 0;font-size:13.5px;color:var(--ink-2)">${f.what}</p></div>
          <div><div class="eyebrow">Cuándo usarla</div><p style="margin:4px 0 0;font-size:13.5px;color:var(--ink-2)">${f.when}</p></div>
          <div><div class="eyebrow">Ejemplo</div><p style="margin:4px 0 0;font-size:13.5px;color:var(--ink-2)">${f.example}</p></div>
        </div>
      </div>
      <p style="text-align:center;color:var(--ink-3);margin:16px 0 0;font-size:13px">
        🎯 Priorizar → ⏱️ Enfocarse → 🧠 Aprender → 🔄 Recordar → 🚀 Progresar
      </p>
    </div>
  </section>`;
}
function statCard(label, value, foot, icon) {
    return `
  <div class="card stat hoverable">
    <div class="stat-ico">${icon}</div>
    <div class="label">${label}</div>
    <div class="value">${value}</div>
    <div class="foot">${foot}</div>
  </div>`;
}
function rankPrio(t) {
    const order = { alta: 0, media: 1, baja: 2 };
    const late = t.due && daysBetween(today(), t.due) < 0 ? -0.5 : 0;
    return order[t.priority] + late;
}
/* ---------------------------------------------------------
   12. VISTA: TAREAS
--------------------------------------------------------- */
function filteredTasks() {
    let list = state.tasks.slice();
    if (ui.q) {
        const q = ui.q.toLowerCase();
        list = list.filter((t) => t.title.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q));
    }
    if (ui.cat !== 'todas')
        list = list.filter((t) => t.category === ui.cat);
    if (ui.prio !== 'todas')
        list = list.filter((t) => t.priority === ui.prio);
    if (ui.status === 'pendientes')
        list = list.filter((t) => !t.done);
    if (ui.status === 'completadas')
        list = list.filter((t) => t.done);
    const sorters = {
        prioridad: (a, b) => rankPrio(a) - rankPrio(b),
        fecha: (a, b) => (a.due || '9999').localeCompare(b.due || '9999'),
        creacion: (a, b) => b.createdAt - a.createdAt,
        alfabetico: (a, b) => a.title.localeCompare(b.title, 'es')
    };
    return list.sort(sorters[ui.sort]);
}
function viewTasks() {
    const list = filteredTasks();
    const done = state.tasks.filter((t) => t.done).length;
    return `
  <section class="grid" style="gap:16px">
    <div class="card">
      <div class="row">
        <div style="flex:2;min-width:210px">
          <input id="searchTask" type="search" placeholder="Buscar por título o descripción…" value="${esc(ui.q)}" data-inp="q" aria-label="Buscar tareas">
        </div>
        <div style="flex:1;min-width:150px">
          <select data-inp="sort" aria-label="Ordenar tareas">
            <option value="prioridad" ${ui.sort === 'prioridad' ? 'selected' : ''}>Ordenar: prioridad</option>
            <option value="fecha" ${ui.sort === 'fecha' ? 'selected' : ''}>Ordenar: fecha</option>
            <option value="creacion" ${ui.sort === 'creacion' ? 'selected' : ''}>Ordenar: más recientes</option>
            <option value="alfabetico" ${ui.sort === 'alfabetico' ? 'selected' : ''}>Ordenar: A → Z</option>
          </select>
        </div>
        <button class="btn primary" data-act="new-task">＋ Nueva tarea</button>
      </div>
      <div class="row tight" style="margin-top:12px">
        ${['pendientes', 'completadas', 'todas'].map((s) => `<button class="chip ${ui.status === s ? 'on' : ''}" data-act="filter" data-k="status" data-v="${s}">${s[0].toUpperCase() + s.slice(1)}</button>`).join('')}
        <span style="width:1px;height:20px;background:var(--stroke)"></span>
        <button class="chip ${ui.cat === 'todas' ? 'on' : ''}" data-act="filter" data-k="cat" data-v="todas">Todas</button>
        ${Object.keys(CATS).map((c) => `<button class="chip ${ui.cat === c ? 'on' : ''}" data-act="filter" data-k="cat" data-v="${c}">${CATS[c].icon} ${CATS[c].label}</button>`).join('')}
        <span style="width:1px;height:20px;background:var(--stroke)"></span>
        <button class="chip ${ui.prio === 'todas' ? 'on' : ''}" data-act="filter" data-k="prio" data-v="todas">Toda prioridad</button>
        ${Object.keys(PRIOS).map((p) => `<button class="chip ${ui.prio === p ? 'on' : ''}" data-act="filter" data-k="prio" data-v="${p}">${PRIOS[p].icon} ${PRIOS[p].label}</button>`).join('')}
      </div>
    </div>

    <div class="grid g-3">
      ${statCard('En la lista', String(state.tasks.length), `${state.tasks.length - done} sin terminar`, '📋')}
      ${statCard('Completadas', String(done), `${progressToday().pct}% de avance`, '✅')}
      ${statCard('Coinciden con el filtro', String(list.length), ui.q ? `Buscando “${esc(ui.q)}”` : 'Sin búsqueda activa', '🔎')}
    </div>

    <div class="card">
      <div class="card-h"><h3>Resultados</h3><span class="spacer"></span><span class="eyebrow">${list.length} tareas</span></div>
      <div class="list">
        ${list.length ? list.map((t) => taskItem(t)).join('')
        : `<div class="empty"><span class="big-ico">🗂️</span>Ninguna tarea coincide. Cambia los filtros o crea una nueva.</div>`}
      </div>
    </div>
  </section>`;
}
/* ---------------------------------------------------------
   13. VISTA: MATRIZ DE EISENHOWER
--------------------------------------------------------- */
function viewMatrix() {
    const unclassified = state.tasks.filter((t) => t.quadrant === 'sin' && !t.done);
    return `
  <section class="grid" style="gap:16px">
    <div class="card" style="background:var(--grad-soft)">
      <div class="row">
        <div style="flex:1;min-width:240px">
          <p class="eyebrow">Priorizar</p>
          <h3 style="font-size:19px;margin-top:4px">Arrastra cada tarea al cuadrante que le corresponde</h3>
          <p style="color:var(--ink-2);margin:6px 0 0;font-size:13.5px">
            Urgente es lo que presiona por tiempo. Importante es lo que te acerca a tus objetivos. No es lo mismo.
          </p>
        </div>
        <button class="btn" data-act="auto-classify">✨ Clasificar automáticamente</button>
      </div>
    </div>

    ${unclassified.length ? `
    <div class="card" data-drop="sin" data-group="task">
      <div class="card-h"><h3>Sin clasificar</h3><span class="spacer"></span><span class="tag">${unclassified.length}</span></div>
      <div class="list">${unclassified.map((t) => taskItem(t, { compact: true, drag: true })).join('')}</div>
    </div>` : ''}

    <div class="matrix">
      ${QUADS.map((q) => {
        const items = state.tasks.filter((t) => t.quadrant === q.id);
        return `
        <div class="quad" data-q="${q.id}" data-drop="${q.id}" data-group="task">
          <div class="quad-h">
            <span>${q.icon}</span><b>${q.name.toUpperCase()}</b>
            <span class="count">${items.filter((t) => !t.done).length} activas</span>
          </div>
          <div class="quad-sub">${q.sub}</div>
          <div class="list">
            ${items.length ? items.map((t) => taskItem(t, { compact: true, drag: true })).join('')
            : `<div class="empty" style="padding:18px;font-size:13px">Suelta aquí una tarea</div>`}
          </div>
          <button class="btn sm ghost" style="margin-top:10px;width:100%" data-act="new-task" data-quad="${q.id}">＋ Añadir en ${q.name}</button>
        </div>`;
    }).join('')}
    </div>
  </section>`;
}
function autoClassify() {
    let n = 0;
    state.tasks.forEach((t) => {
        if (t.quadrant !== 'sin')
            return;
        const urgent = !!t.due && daysBetween(today(), t.due) <= 1;
        const important = t.priority === 'alta' || t.category === 'academico' || t.category === 'proyecto';
        t.quadrant = urgent && important ? 'hacer' : !urgent && important ? 'planificar' : urgent ? 'delegar' : 'reducir';
        n++;
    });
    toast(n ? `${n} tareas clasificadas por urgencia e importancia` : 'Todas las tareas ya estaban clasificadas');
    checkAchievements();
    save();
    render();
}
/* ---------------------------------------------------------
   14. VISTA: POMODORO
--------------------------------------------------------- */
const MODE_LABEL = { focus: 'Sesión de enfoque', short: 'Descanso corto', long: 'Descanso largo' };
const RING = 2 * Math.PI * 132;
function modeSeconds(m) {
    const s = state.pomo.settings;
    return (m === 'focus' ? s.focus : m === 'short' ? s.short : s.long) * 60;
}
function viewPomodoro() {
    var _a;
    const p = state.pomo;
    const total = modeSeconds(p.mode);
    const pct = 1 - p.remaining / total;
    const log = (_a = state.daily[today()]) !== null && _a !== void 0 ? _a : { focus: 0, tasks: 0, pomos: 0, cards: 0 };
    return `
  <section class="grid" style="gap:18px">
    <div class="card">
      <div class="pomo-wrap">
        <div class="mode-switch">
          ${['focus', 'short', 'long'].map((m) => `<button class="${p.mode === m ? 'on' : ''}" data-act="pomo-mode" data-mode="${m}">${m === 'focus' ? 'Enfoque' : m === 'short' ? 'Descanso' : 'Descanso largo'}</button>`).join('')}
        </div>

        <div class="dial ${p.running ? 'running' : ''}" id="dial">
          <div class="halo"></div>
          <svg viewBox="0 0 300 300" aria-hidden="true">
            <defs>
              <linearGradient id="pgrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#7c6bff"/><stop offset="100%" stop-color="#35e0e8"/>
              </linearGradient>
            </defs>
            <circle class="track" cx="150" cy="150" r="132" fill="none" stroke-width="12"/>
            <circle class="prog" id="dialProg" cx="150" cy="150" r="132" fill="none" stroke-width="12"
              stroke-dasharray="${RING}" stroke-dashoffset="${RING * (1 - pct)}"/>
          </svg>
          <div class="dial-in">
            <div class="dial-time" id="dialTime">${clock(p.remaining)}</div>
            <div class="dial-mode" id="dialMode">${MODE_LABEL[p.mode]}</div>
          </div>
        </div>

        <div class="pips">${[0, 1, 2, 3].map((i) => `<i class="${i < p.sessions % 4 || (p.sessions > 0 && p.sessions % 4 === 0 && i < 4) ? 'on' : ''}"></i>`).join('')}</div>
        <div class="eyebrow">Sesión ${p.sessions + 1} · ${p.sessions} completadas · descanso largo cada 4</div>

        <div class="row" style="justify-content:center">
          <button class="btn primary big" data-act="pomo-toggle">${p.running ? '⏸️ Pausar' : '▶️ Iniciar'}</button>
          <button class="btn big" data-act="pomo-reset">🔄 Reiniciar</button>
          <button class="btn big" data-act="pomo-skip">⏭️ Saltar</button>
        </div>
      </div>
    </div>

    <div class="grid g-4">
      ${statCard('Enfoque hoy', `${log.focus} min`, `${log.pomos} sesiones`, '🎯')}
      ${statCard('Total enfocado', `${Math.floor(state.profile.focusMin / 60)}h ${state.profile.focusMin % 60}m`, 'Desde que empezaste', '🕒')}
      ${statCard('Pomodoros', String(state.profile.pomodoros), 'Sesiones de enfoque', '🍅')}
      ${statCard('Ciclo', `${state.pomo.settings.focus}/${state.pomo.settings.short}/${state.pomo.settings.long}`, 'Enfoque / corto / largo (min)', '⚙️')}
    </div>

    <div class="grid g-2">
      <div class="card">
        <div class="card-h"><h3>Ajusta tu ciclo</h3></div>
        <div class="row">
          <label class="field" style="flex:1;min-width:110px"><span>Enfoque (min)</span><input type="number" min="1" max="120" value="${p.settings.focus}" data-inp="s-focus"></label>
          <label class="field" style="flex:1;min-width:110px"><span>Descanso corto</span><input type="number" min="1" max="60" value="${p.settings.short}" data-inp="s-short"></label>
          <label class="field" style="flex:1;min-width:110px"><span>Descanso largo</span><input type="number" min="1" max="90" value="${p.settings.long}" data-inp="s-long"></label>
        </div>
        <label class="row" style="margin-top:12px;cursor:pointer">
          <input type="checkbox" style="width:18px;height:18px" ${p.settings.auto ? 'checked' : ''} data-inp="s-auto">
          <span style="font-size:13.5px">Encadenar automáticamente la siguiente sesión</span>
        </label>
      </div>
      <div class="card">
        <div class="card-h"><h3>En qué enfocarte</h3></div>
        <div class="list">
          ${state.tasks.filter((t) => !t.done).slice(0, 3).map((t) => taskItem(t, { compact: true })).join('')
        || `<div class="empty" style="padding:20px">Sin tareas pendientes</div>`}
        </div>
      </div>
    </div>
  </section>`;
}
function paintTimer() {
    var _a;
    const p = state.pomo;
    const t = $('#dialTime');
    if (t)
        t.textContent = clock(p.remaining);
    const prog = $('#dialProg');
    if (prog)
        prog.setAttribute('stroke-dashoffset', String(RING * (p.remaining / modeSeconds(p.mode))));
    (_a = $('#dial')) === null || _a === void 0 ? void 0 : _a.classList.toggle('running', p.running);
    const mini = $('#miniTimer');
    if (mini) {
        mini.classList.toggle('on', p.running || p.remaining !== modeSeconds(p.mode));
        const label = $('#miniLabel');
        if (label)
            label.textContent = `${clock(p.remaining)} · ${p.mode === 'focus' ? 'Enfoque' : 'Descanso'}`;
    }
    document.title = p.running ? `${clock(p.remaining)} · Mi Kit de Productividad` : 'Mi Kit de Productividad Personal';
}
function pomoToggle() {
    state.pomo.running = !state.pomo.running;
    if (state.pomo.running)
        toast(state.pomo.mode === 'focus' ? 'Enfoque en marcha. Silencia el teléfono.' : 'Descanso iniciado. Levántate un momento.');
    save();
    render();
}
function pomoSet(mode, keepRunning = false) {
    state.pomo.mode = mode;
    state.pomo.remaining = modeSeconds(mode);
    state.pomo.running = keepRunning && state.pomo.settings.auto;
    save();
    render();
}
function pomoComplete() {
    const p = state.pomo;
    if (p.mode === 'focus') {
        const mins = p.settings.focus;
        p.sessions++;
        state.profile.pomodoros++;
        state.profile.focusMin += mins;
        logToday({ focus: mins, pomos: 1 });
        touchStreak();
        notify('⏱️ Pomodoro terminado. Tómate un descanso.');
        toast('⏱️ Sesión completada. Descansa unos minutos.', 'win');
        grantXP(20, 'sesión de enfoque');
        celebrate();
        pomoSet(p.sessions % 4 === 0 ? 'long' : 'short', true);
    }
    else {
        toast('Descanso terminado. Volvemos al enfoque.', 'info');
        notify('🎯 Descanso terminado, retoma tu tarea.');
        pomoSet('focus', true);
    }
}
/* ---------------------------------------------------------
   15. VISTA: ACTIVE RECALL
--------------------------------------------------------- */
function decks() {
    return Array.from(new Set(state.cards.map((c) => c.deck))).sort();
}
function deckCards() {
    return ui.deck === 'todos' ? state.cards : state.cards.filter((c) => c.deck === ui.deck);
}
function viewRecall() {
    const list = deckCards();
    const p = state.profile;
    const acc = p.cardsAnswered ? Math.round((p.cardsCorrect / p.cardsAnswered) * 100) : 0;
    if (ui.cardIndex >= list.length)
        ui.cardIndex = 0;
    const card = list[ui.cardIndex];
    return `
  <section class="grid" style="gap:16px">
    <div class="grid g-4">
      ${statCard('Preguntas', String(p.cardsAnswered), 'Respondidas en total', '❓')}
      ${statCard('Correctas', String(p.cardsCorrect), 'Las que sí recordaste', '✅')}
      ${statCard('Precisión', `${acc}%`, `<div class="bar lime" style="margin-top:8px"><i style="width:${acc}%"></i></div>`, '🎯')}
      ${statCard('Tarjetas', String(state.cards.length), `${decks().length} temas`, '🗂️')}
    </div>

    <div class="card">
      <div class="row">
        <div class="row tight" style="flex:1">
          <button class="chip ${ui.deck === 'todos' ? 'on' : ''}" data-act="deck" data-v="todos">Todos los temas</button>
          ${decks().map((d) => `<button class="chip ${ui.deck === d ? 'on' : ''}" data-act="deck" data-v="${esc(d)}">${esc(d)}</button>`).join('')}
        </div>
        <button class="btn primary" data-act="new-card">＋ Nueva tarjeta</button>
      </div>
    </div>

    ${card ? `
    <div class="card">
      <div class="flash" key="${card.id}">
        <span class="tag deck-tag">🗂️ ${esc(card.deck)} · caja ${card.box + 1}</span>
        <div class="q">${esc(card.question)}</div>
        ${ui.revealed
        ? `<div class="a">${esc(card.answer)}</div>`
        : `<div><button class="btn primary" data-act="reveal">👁️ Mostrar respuesta</button></div>
             <p style="color:var(--ink-3);font-size:12.5px;margin:0">Intenta responder en voz alta antes de mirar. Ahí está el aprendizaje.</p>`}
      </div>

      ${ui.revealed ? `
      <div class="row" style="margin-top:14px;justify-content:center">
        <button class="btn" data-act="grade" data-r="sabia">✅ Lo sabía</button>
        <button class="btn" data-act="grade" data-r="repasar">😐 Necesito repasar</button>
        <button class="btn" data-act="grade" data-r="olvide">❌ No lo recordaba</button>
      </div>` : ''}

      <div class="row" style="margin-top:14px;justify-content:space-between">
        <span class="eyebrow">Tarjeta ${ui.cardIndex + 1} de ${list.length} · sesión: ${ui.sessionRight}/${ui.sessionAsked}</span>
        <span class="row tight">
          <button class="btn sm ghost" data-act="card-prev">‹ Anterior</button>
          <button class="btn sm ghost" data-act="card-next">Siguiente ›</button>
        </span>
      </div>
    </div>` : `<div class="card"><div class="empty"><span class="big-ico">🧠</span>No hay tarjetas en este tema. Crea la primera.</div></div>`}

    <div class="card">
      <div class="card-h"><h3>Tus tarjetas</h3><span class="spacer"></span><span class="eyebrow">${list.length}</span></div>
      <div class="list">
        ${list.map((c, i) => `
        <article class="task">
          <div class="task-body">
            <div class="task-title">${esc(c.question)}</div>
            <div class="task-desc">${esc(c.answer.slice(0, 110))}${c.answer.length > 110 ? '…' : ''}</div>
            <div class="task-meta">
              <span class="tag">🗂️ ${esc(c.deck)}</span>
              <span class="tag">📦 Caja ${c.box + 1}</span>
              <span class="tag ${daysBetween(today(), c.next) <= 0 ? 'late' : ''}">🔄 ${daysBetween(today(), c.next) <= 0 ? 'Repasar hoy' : prettyDate(c.next)}</span>
              <span class="tag">${c.asked ? Math.round((c.correct / c.asked) * 100) : 0}% acierto</span>
            </div>
          </div>
          <div class="task-actions">
            <button class="mini" data-act="study-card" data-i="${i}" title="Estudiar esta">▶️</button>
            <button class="mini" data-act="edit-card" data-id="${c.id}" title="Editar">✏️</button>
            <button class="mini" data-act="del-card" data-id="${c.id}" title="Eliminar">🗑️</button>
          </div>
        </article>`).join('') || `<div class="empty">Sin tarjetas todavía</div>`}
      </div>
    </div>
  </section>`;
}
function cardModal(id) {
    var _a;
    const c = id ? state.cards.find((x) => x.id === id) : undefined;
    openModal(`
    <h3>${c ? 'Editar tarjeta' : 'Nueva tarjeta'}</h3>
    <p class="eyebrow">Pregunta corta, respuesta clara</p>
    <div class="fields">
      <label class="field"><span>Pregunta</span><input id="f-q" value="${c ? esc(c.question) : ''}" placeholder="¿Qué es un Array en JavaScript?"></label>
      <label class="field"><span>Respuesta</span><textarea id="f-a" placeholder="Una estructura que permite almacenar múltiples valores…">${c ? esc(c.answer) : ''}</textarea></label>
      <label class="field"><span>Tema</span><input id="f-deck" list="deckList" value="${c ? esc(c.deck) : ''}" placeholder="JavaScript">
        <datalist id="deckList">${decks().map((d) => `<option value="${esc(d)}">`).join('')}</datalist>
      </label>
    </div>
    <div class="row" style="justify-content:flex-end">
      <button class="btn ghost" data-act="close">Cancelar</button>
      <button class="btn primary" data-act="card-save" data-id="${(_a = c === null || c === void 0 ? void 0 : c.id) !== null && _a !== void 0 ? _a : ''}">${c ? 'Guardar cambios' : 'Crear tarjeta'}</button>
    </div>`);
}
function saveCard(id) {
    const question = val('f-q');
    const answer = val('f-a');
    if (!question || !answer) {
        toast('La pregunta y la respuesta son obligatorias', 'warn');
        return;
    }
    const deck = val('f-deck') || 'General';
    const existing = state.cards.find((c) => c.id === id);
    if (existing) {
        Object.assign(existing, { question, answer, deck });
        toast('Tarjeta actualizada');
    }
    else {
        state.cards.push({ id: uid(), question, answer, deck, box: 0, next: today(), asked: 0, correct: 0, lastResult: null });
        toast('Tarjeta creada. Aparecerá en el repaso de hoy.');
    }
    closeModal();
    checkAchievements();
    save();
    render();
}
function gradeCard(result) {
    const list = deckCards();
    const card = list[ui.cardIndex];
    if (!card)
        return;
    card.asked++;
    state.profile.cardsAnswered++;
    ui.sessionAsked++;
    logToday({ cards: 1 });
    if (result === 'sabia') {
        card.correct++;
        state.profile.cardsCorrect++;
        ui.sessionRight++;
        card.box = Math.min(card.box + 1, INTERVALS.length - 1);
        grantXP(5, 'respuesta correcta');
    }
    else if (result === 'repasar') {
        grantXP(2, 'repaso registrado');
    }
    else {
        card.box = 0;
    }
    card.lastResult = result;
    card.next = addDays(today(), INTERVALS[card.box]);
    touchStreak();
    ui.revealed = false;
    ui.cardIndex = (ui.cardIndex + 1) % Math.max(1, list.length);
    toast(`Próximo repaso: ${prettyDate(card.next)} (caja ${card.box + 1})`);
    checkAchievements();
    save();
    render();
}
/* ---------------------------------------------------------
   16. VISTA: REPETICIÓN ESPACIADA
--------------------------------------------------------- */
function viewSpaced() {
    const due = dueReviews();
    const upcoming = state.cards.filter((c) => daysBetween(today(), c.next) > 0)
        .sort((a, b) => a.next.localeCompare(b.next));
    const next = upcoming[0];
    const mastered = state.cards.filter((c) => c.box >= INTERVALS.length - 1).length;
    const learning = state.cards.length ? Math.round((state.cards.reduce((s, c) => s + c.box, 0) / (state.cards.length * (INTERVALS.length - 1))) * 100) : 0;
    return `
  <section class="grid" style="gap:16px">
    <div class="card">
      <div class="card-h"><h3>Cómo se espacian tus repasos</h3><span class="spacer"></span><span class="eyebrow">Intervalos crecientes</span></div>
      <div class="timeline">
        ${INTERVALS.map((d, i) => `
          <div class="tl-step ${state.cards.some((c) => c.box >= i) ? 'done' : ''}">
            <div class="tl-dot">${['📖', '🔁', '🔁', '🔁', '🎓'][i]}</div>
            <b>Día ${d}</b>
            <span>${BOX_NAMES[i]}</span>
          </div>`).join('')}
      </div>
      <p style="color:var(--ink-2);font-size:13.5px;margin:8px 0 0">
        Cada vez que respondes «Lo sabía», la tarjeta sube de caja y el siguiente repaso se aleja. Si la olvidas, vuelve al día 1.
      </p>
    </div>

    <div class="grid g-4">
      ${statCard('Repasos pendientes', String(due.length), 'Programados para hoy o antes', '⏳')}
      ${statCard('Repasos completados', String(state.cards.reduce((s, c) => s + c.asked, 0)), 'Historial acumulado', '✅')}
      ${statCard('Próximo repaso', next ? prettyDate(next.next) : '—', next ? esc(next.deck) : 'Nada programado', '📅')}
      ${statCard('Progreso de aprendizaje', `${learning}%`, `${mastered} tarjetas dominadas`, '🎓')}
    </div>

    <div class="grid g-2-1">
      <div class="card">
        <div class="card-h"><h3>Calendario de repasos</h3><span class="spacer"></span><span class="eyebrow">Próximos 14 días</span></div>
        <div class="grid" style="grid-template-columns:repeat(7,1fr);gap:6px">
          ${Array.from({ length: 14 }, (_, i) => {
        const d = addDays(today(), i);
        const n = state.cards.filter((c) => c.next === d || (i === 0 && daysBetween(today(), c.next) < 0)).length;
        return `<div class="cal-day ${i === 0 ? 'today' : ''}" style="min-height:62px;cursor:default">
              <div class="d">${parseISO(d).getDate()}</div>
              <div style="font-size:11px;color:var(--ink-3)">${DOWS[(parseISO(d).getDay() + 6) % 7]}</div>
              ${n ? `<div class="tag" style="margin-top:4px;padding:1px 6px">${n}</div>` : ''}
            </div>`;
    }).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-h"><h3>Cajas</h3></div>
        <div class="box-col">
          ${INTERVALS.map((d, i) => {
        const n = state.cards.filter((c) => c.box === i).length;
        const pct = state.cards.length ? Math.round((n / state.cards.length) * 100) : 0;
        return `<div>
              <div class="row" style="justify-content:space-between;font-size:13px">
                <span>Caja ${i + 1} · cada ${d} ${d === 1 ? 'día' : 'días'}</span><b class="mono">${n}</b>
              </div>
              <div class="bar" style="margin-top:5px"><i style="width:${pct}%"></i></div>
            </div>`;
    }).join('')}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-h"><h3>Toca repasar hoy</h3><span class="spacer"></span>
        ${due.length ? `<button class="btn primary sm" data-act="go" data-view="recall">Empezar repaso</button>` : ''}
      </div>
      <div class="list">
        ${due.length ? due.map((c) => `
          <article class="task">
            <div class="task-body">
              <div class="task-title">${esc(c.question)}</div>
              <div class="task-meta">
                <span class="tag">🗂️ ${esc(c.deck)}</span>
                <span class="tag late">Vence ${prettyDate(c.next)}</span>
                <span class="tag">📦 Caja ${c.box + 1}</span>
              </div>
            </div>
            <div class="task-actions"><button class="mini" data-act="schedule-card" data-id="${c.id}" title="Aplazar un día">⏭️</button></div>
          </article>`).join('')
        : `<div class="empty"><span class="big-ico">🌱</span>Todo al día. Los repasos vuelven según el calendario.</div>`}
      </div>
    </div>
  </section>`;
}
/* ---------------------------------------------------------
   17. VISTA: CALENDARIO
--------------------------------------------------------- */
function dayItems(date) {
    const items = [];
    state.events.filter((e) => e.date === date).forEach((e) => items.push({ icon: ETYPES[e.type].icon, label: e.title, type: e.type }));
    state.tasks.filter((t) => t.due === date && !state.events.some((e) => e.title === t.title && e.date === date))
        .forEach((t) => items.push({ icon: CATS[t.category].icon, label: t.title, type: 'tarea' }));
    state.cards.filter((c) => c.next === date).forEach((c) => items.push({ icon: '🧠', label: `Repaso: ${c.deck}`, type: 'repaso' }));
    return items;
}
function viewCalendar() {
    const first = new Date(ui.calYear, ui.calMonth, 1);
    const startPad = (first.getDay() + 6) % 7;
    const days = new Date(ui.calYear, ui.calMonth + 1, 0).getDate();
    const cells = [];
    for (let i = startPad; i > 0; i--)
        cells.push({ date: addDays(iso(first), -i), out: true });
    for (let d = 1; d <= days; d++)
        cells.push({ date: iso(new Date(ui.calYear, ui.calMonth, d)), out: false });
    while (cells.length % 7 !== 0)
        cells.push({ date: addDays(cells[cells.length - 1].date, 1), out: true });
    const selItems = dayItems(ui.calSel);
    const weekStart = addDays(ui.calSel, -((parseISO(ui.calSel).getDay() + 6) % 7));
    return `
  <section class="grid" style="gap:16px">
    <div class="card">
      <div class="row">
        <button class="icon-btn" data-act="cal-move" data-d="-1" aria-label="Mes anterior">‹</button>
        <h3 style="min-width:190px;text-align:center">${MONTHS[ui.calMonth]} ${ui.calYear}</h3>
        <button class="icon-btn" data-act="cal-move" data-d="1" aria-label="Mes siguiente">›</button>
        <button class="btn sm ghost" data-act="cal-today">Hoy</button>
        <span class="spacer" style="margin-left:auto"></span>
        <div class="mode-switch">
          <button class="${ui.calMode === 'mes' ? 'on' : ''}" data-act="cal-mode" data-v="mes">Mes</button>
          <button class="${ui.calMode === 'semana' ? 'on' : ''}" data-act="cal-mode" data-v="semana">Semana</button>
        </div>
        <button class="btn primary" data-act="new-event">＋ Programar</button>
      </div>
    </div>

    <div class="grid g-2-1">
      <div class="card">
        ${ui.calMode === 'mes' ? `
        <div class="cal-grid">
          ${DOWS.map((d) => `<div class="cal-dow">${d}</div>`).join('')}
          ${cells.map((c) => {
        const items = dayItems(c.date);
        return `<button class="cal-day ${c.out ? 'out' : ''} ${c.date === today() ? 'today' : ''} ${c.date === ui.calSel ? 'sel' : ''}"
              data-act="cal-sel" data-v="${c.date}">
              <span class="d">${parseISO(c.date).getDate()}</span>
              <span class="pips2">${items.slice(0, 5).map((i) => `<i class="pip-${i.type}"></i>`).join('')}</span>
            </button>`;
    }).join('')}
        </div>` : `
        <div class="week-col">
          ${Array.from({ length: 7 }, (_, i) => {
        const d = addDays(weekStart, i);
        const items = dayItems(d);
        return `<button class="week-day ${d === ui.calSel ? 'sel' : ''}" data-act="cal-sel" data-v="${d}" style="text-align:left;width:100%;cursor:pointer">
              <div class="row" style="justify-content:space-between">
                <b class="display" style="font-size:14px">${DOWS[i]} ${parseISO(d).getDate()}</b>
                ${d === today() ? '<span class="tag">Hoy</span>' : ''}
              </div>
              <div class="row tight" style="margin-top:6px">
                ${items.length ? items.map((it) => `<span class="tag">${it.icon} ${esc(it.label.slice(0, 26))}</span>`).join('') : '<span style="font-size:12.5px;color:var(--ink-3)">Sin actividades</span>'}
              </div>
            </button>`;
    }).join('')}
        </div>`}
      </div>

      <div class="card">
        <div class="card-h">
          <h3>${parseISO(ui.calSel).getDate()} ${MONTHS[parseISO(ui.calSel).getMonth()].toUpperCase()}</h3>
          <span class="spacer"></span><span class="tag">${selItems.length} actividades</span>
        </div>
        <div class="list">
          ${selItems.length ? selItems.map((i) => `
            <div class="task" style="padding:11px">
              <div class="task-body"><div class="task-title" style="font-size:13.5px">${i.icon} ${esc(i.label)}</div></div>
            </div>`).join('')
        : `<div class="empty" style="padding:22px"><span class="big-ico">📭</span>Día libre. Programa algo si quieres avanzar.</div>`}
        </div>
        <div class="row" style="margin-top:12px">
          <button class="btn sm" data-act="new-event" style="flex:1">＋ Actividad</button>
          <button class="btn sm" data-act="new-task" style="flex:1">＋ Tarea</button>
        </div>
      </div>
    </div>
  </section>`;
}
function eventModal() {
    openModal(`
    <h3>Programar actividad</h3>
    <p class="eyebrow">Aparecerá en el calendario</p>
    <div class="fields">
      <label class="field"><span>Título</span><input id="f-etitle" placeholder="Estudiar estructuras de datos"></label>
      <div class="row">
        <div style="flex:1;min-width:150px"><label class="field"><span>Fecha</span><input id="f-edate" type="date" value="${ui.calSel}"></label></div>
        <div style="flex:1;min-width:150px">${selectField('f-etype', 'Tipo', Object.keys(ETYPES).map((t) => ({ v: t, t: `${ETYPES[t].icon} ${ETYPES[t].label}` })), 'estudio')}</div>
      </div>
    </div>
    <div class="row" style="justify-content:flex-end">
      <button class="btn ghost" data-act="close">Cancelar</button>
      <button class="btn primary" data-act="event-save">Programar</button>
    </div>`);
}
/* ---------------------------------------------------------
   18. VISTA: MI PROYECTO (KANBAN)
--------------------------------------------------------- */
function viewProject() {
    const total = state.kanban.length;
    const done = state.kanban.filter((k) => k.column === 'listo').length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return `
  <section class="grid" style="gap:16px">
    <div class="card" style="background:var(--grad-soft)">
      <div class="row">
        <div style="flex:1;min-width:230px">
          <p class="eyebrow">Proyecto en curso</p>
          <h3 style="font-size:20px;margin-top:4px">Aplicación web para gestionar tareas de estudiantes</h3>
          <p style="color:var(--ink-2);font-size:13.5px;margin:6px 0 0">Arrastra las tarjetas entre columnas para mover el trabajo.</p>
        </div>
        <div style="min-width:180px">
          <div class="row" style="justify-content:space-between"><span class="eyebrow">Avance</span><b class="mono">${pct}%</b></div>
          <div class="bar lime" style="margin-top:6px"><i style="width:${pct}%"></i></div>
          <div class="eyebrow" style="margin-top:6px">${done} de ${total} tarjetas completadas</div>
        </div>
      </div>
    </div>

    <div class="kanban">
      ${KCOLS.map((col) => {
        const items = state.kanban.filter((k) => k.column === col.id);
        return `
        <div class="kcol" data-drop="${col.id}" data-group="kanban">
          <div class="kcol-h"><span>${col.icon}</span><b>${col.name}</b><span class="count">${items.length}</span></div>
          ${items.map((k) => `
            <article class="kcard drag-item" data-group="kanban" data-id="${k.id}">
              <div class="row" style="align-items:flex-start;gap:6px">
                <b style="flex:1">${esc(k.title)}</b>
                <button class="mini" data-act="edit-kcard" data-id="${k.id}" title="Editar">✏️</button>
                <button class="mini" data-act="del-kcard" data-id="${k.id}" title="Eliminar">🗑️</button>
              </div>
              ${k.desc ? `<p>${esc(k.desc)}</p>` : ''}
              <div class="task-meta">
                <span class="tag ${k.priority}">${PRIOS[k.priority].icon} ${PRIOS[k.priority].label}</span>
                ${k.due ? `<span class="tag">📅 ${prettyDate(k.due)}</span>` : ''}
              </div>
            </article>`).join('')}
          <button class="btn sm ghost" style="width:100%" data-act="new-kcard" data-col="${col.id}">＋ Añadir</button>
        </div>`;
    }).join('')}
    </div>
  </section>`;
}
function kcardModal(id, col = 'porhacer') {
    var _a, _b, _c, _d;
    const k = id ? state.kanban.find((x) => x.id === id) : undefined;
    openModal(`
    <h3>${k ? 'Editar tarjeta' : 'Nueva tarjeta'}</h3>
    <p class="eyebrow">Tablero del proyecto</p>
    <div class="fields">
      <label class="field"><span>Título</span><input id="f-ktitle" value="${k ? esc(k.title) : ''}" placeholder="Formulario de nueva tarea"></label>
      <label class="field"><span>Detalle</span><textarea id="f-kdesc" placeholder="Qué incluye, criterios de aceptación…">${k ? esc(k.desc) : ''}</textarea></label>
      <div class="row">
        <div style="flex:1;min-width:140px">${selectField('f-kcol', 'Columna', KCOLS.map((c) => ({ v: c.id, t: `${c.icon} ${c.name}` })), (_a = k === null || k === void 0 ? void 0 : k.column) !== null && _a !== void 0 ? _a : col)}</div>
        <div style="flex:1;min-width:140px">${selectField('f-kprio', 'Prioridad', Object.keys(PRIOS).map((p) => ({ v: p, t: `${PRIOS[p].icon} ${PRIOS[p].label}` })), (_b = k === null || k === void 0 ? void 0 : k.priority) !== null && _b !== void 0 ? _b : 'media')}</div>
      </div>
      <label class="field"><span>Fecha objetivo</span><input id="f-kdue" type="date" value="${(_c = k === null || k === void 0 ? void 0 : k.due) !== null && _c !== void 0 ? _c : ''}"></label>
    </div>
    <div class="row" style="justify-content:flex-end">
      <button class="btn ghost" data-act="close">Cancelar</button>
      <button class="btn primary" data-act="kcard-save" data-id="${(_d = k === null || k === void 0 ? void 0 : k.id) !== null && _d !== void 0 ? _d : ''}">${k ? 'Guardar cambios' : 'Crear tarjeta'}</button>
    </div>`);
}
/* ---------------------------------------------------------
   19. VISTA: ESTADÍSTICAS
--------------------------------------------------------- */
function lastDays(n) {
    return Array.from({ length: n }, (_, i) => {
        var _a;
        const date = addDays(today(), -(n - 1 - i));
        return { date, log: (_a = state.daily[date]) !== null && _a !== void 0 ? _a : { focus: 0, tasks: 0, pomos: 0, cards: 0 } };
    });
}
function viewStats() {
    const week = lastDays(7);
    const maxFocus = Math.max(60, ...week.map((d) => d.log.focus));
    const totals = week.reduce((a, d) => ({
        focus: a.focus + d.log.focus, tasks: a.tasks + d.log.tasks,
        pomos: a.pomos + d.log.pomos, cards: a.cards + d.log.cards
    }), { focus: 0, tasks: 0, pomos: 0, cards: 0 });
    const prog = progressToday();
    const byCat = Object.keys(CATS).map((c) => ({
        c, total: state.tasks.filter((t) => t.category === c).length,
        done: state.tasks.filter((t) => t.category === c && t.done).length
    })).filter((x) => x.total);
    return `
  <section class="grid" style="gap:16px">
    <div class="grid g-4">
      ${statCard('Horas estudiadas', `${(totals.focus / 60).toFixed(1)} h`, 'Últimos 7 días', '📚')}
      ${statCard('Tareas completadas', String(totals.tasks), 'Esta semana', '✅')}
      ${statCard('Sesiones Pomodoro', String(totals.pomos), `${totals.focus} min enfocado`, '⏱️')}
      ${statCard('Temas estudiados', String(decks().length), `${totals.cards} preguntas esta semana`, '🧠')}
    </div>

    <div class="grid g-2-1">
      <div class="card">
        <div class="card-h"><h3>Productividad semanal</h3><span class="spacer"></span><span class="eyebrow">Minutos de enfoque por día</span></div>
        <div class="chart">
          ${week.map((d) => {
        const h = Math.max(4, Math.round((d.log.focus / maxFocus) * 150));
        const dow = DOWS[(parseISO(d.date).getDay() + 6) % 7];
        return `<div class="col ${d.date === today() ? 'today' : ''}">
              <em>${d.log.focus}</em>
              <i style="height:${h}px"></i>
              <small>${dow}</small>
            </div>`;
    }).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-h"><h3>Cumplimiento</h3></div>
        <div class="donut" style="--p:${prog.pct}">
          <div class="ring"></div>
          <div><b class="display">${prog.pct}%</b><span>de tus tareas</span></div>
        </div>
        <div style="margin-top:14px">
          <div class="kv"><span>Tareas completadas</span><b>${prog.done}/${prog.total}</b></div>
          <div class="kv"><span>Tiempo enfocado total</span><b>${Math.floor(state.profile.focusMin / 60)}h ${state.profile.focusMin % 60}m</b></div>
          <div class="kv"><span>Precisión en repasos</span><b>${state.profile.cardsAnswered ? Math.round((state.profile.cardsCorrect / state.profile.cardsAnswered) * 100) : 0}%</b></div>
          <div class="kv"><span>Racha actual</span><b>${state.profile.streak} días</b></div>
        </div>
      </div>
    </div>

    <div class="grid g-2">
      <div class="card">
        <div class="card-h"><h3>Tareas por categoría</h3></div>
        ${byCat.map((x) => `
          <div style="margin-bottom:12px">
            <div class="row" style="justify-content:space-between;font-size:13px">
              <span>${CATS[x.c].icon} ${CATS[x.c].label}</span><b class="mono">${x.done}/${x.total}</b>
            </div>
            <div class="bar" style="margin-top:5px"><i style="width:${Math.round((x.done / x.total) * 100)}%"></i></div>
          </div>`).join('') || '<div class="empty">Sin datos todavía</div>'}
      </div>

      <div class="card">
        <div class="card-h"><h3>Tareas terminadas por día</h3></div>
        <div class="chart" style="height:150px">
          ${week.map((d) => {
        const max = Math.max(3, ...week.map((x) => x.log.tasks));
        const h = Math.max(4, Math.round((d.log.tasks / max) * 110));
        return `<div class="col ${d.date === today() ? 'today' : ''}">
              <em>${d.log.tasks}</em>
              <i style="height:${h}px;background:linear-gradient(180deg,var(--lime),var(--aqua))"></i>
              <small>${DOWS[(parseISO(d.date).getDay() + 6) % 7]}</small>
            </div>`;
    }).join('')}
        </div>
      </div>
    </div>
  </section>`;
}
/* ---------------------------------------------------------
   20. VISTA: LOGROS Y PERFIL
--------------------------------------------------------- */
function viewAchievements() {
    const p = state.profile;
    const lvl = levelOf(p.xp);
    const unlocked = state.achievements.length;
    return `
  <section class="grid" style="gap:16px">
    <div class="card" style="background:var(--grad-soft)">
      <div class="row">
        <div class="avatar" style="width:64px;height:64px;font-size:24px;border-radius:20px">${esc(p.name.slice(0, 1).toUpperCase())}</div>
        <div style="flex:1;min-width:200px">
          <p class="eyebrow">Mi productividad</p>
          <h3 style="font-size:22px">${esc(p.name)} · Nivel ${lvl.level}</h3>
          <div class="bar lime" style="margin-top:10px"><i style="width:${Math.round((lvl.into / lvl.need) * 100)}%"></i></div>
          <div class="eyebrow" style="margin-top:6px">${lvl.into} / ${lvl.need} XP para el nivel ${lvl.level + 1}</div>
        </div>
      </div>
    </div>

    <div class="grid g-3">
      ${statCard('Racha', `${p.streak} días`, 'Días seguidos activo', '🔥')}
      ${statCard('Tareas completadas', String(p.tasksDone), 'Historial total', '✅')}
      ${statCard('Horas de enfoque', `${(p.focusMin / 60).toFixed(1)} h`, `${p.pomodoros} pomodoros`, '⏱️')}
      ${statCard('Temas estudiados', String(decks().length), `${state.cards.length} tarjetas`, '📚')}
      ${statCard('Proyectos avanzados', String(state.kanban.filter((k) => k.column === 'listo').length), 'Tarjetas entregadas', '🚀')}
      ${statCard('Logros', `${unlocked}/${ACHIEVEMENTS.length}`, `<div class="bar rose" style="margin-top:8px"><i style="width:${Math.round((unlocked / ACHIEVEMENTS.length) * 100)}%"></i></div>`, '🏆')}
    </div>

    <div class="card">
      <div class="card-h"><h3>Colección de logros</h3><span class="spacer"></span><span class="eyebrow">${unlocked} desbloqueados</span></div>
      <div class="grid g-4">
        ${ACHIEVEMENTS.map((a) => {
        const on = state.achievements.includes(a.id);
        return `<div class="ach ${on ? 'unlocked' : 'locked'}">
            <span class="ico">${on ? a.icon : '🔒'}</span>
            <b>${a.name}</b>
            <span>${a.desc}</span>
          </div>`;
    }).join('')}
      </div>
    </div>
  </section>`;
}
/* ---------------------------------------------------------
   21. VISTA: CONFIGURACIÓN Y EQUIPO
--------------------------------------------------------- */
const TEAM = ['Michael Santos', 'Georgy Tolosa', 'Sergio Velasco', 'Angel Luque'];
function viewSettings() {
    return `
  <section class="grid" style="gap:16px">
    <div class="grid g-2">
      <div class="card">
        <div class="card-h"><h3>Tu perfil</h3></div>
        <label class="field"><span>¿Cómo quieres que te salude la app?</span>
          <input id="f-name" value="${esc(state.profile.name)}" data-inp="name" maxlength="24">
        </label>
        <div class="row" style="margin-top:14px">
          <button class="btn" data-act="toggle-theme">${state.theme === 'dark' ? '☀️ Cambiar a modo claro' : '🌙 Cambiar a modo oscuro'}</button>
        </div>
        <p style="font-size:12.5px;color:var(--ink-3);margin:14px 0 0">
          ${persistent
        ? 'Tus datos se guardan en este navegador con LocalStorage. Nada sale de tu equipo.'
        : 'Este entorno bloquea LocalStorage, así que los datos viven en memoria durante la sesión. Al abrir el archivo en tu navegador, el guardado permanente se activa solo.'}
        </p>
      </div>

      <div class="card">
        <div class="card-h"><h3>Tus datos</h3></div>
        <p style="font-size:13.5px;color:var(--ink-2);margin-top:0">
          ${state.tasks.length} tareas · ${state.cards.length} tarjetas · ${state.events.length} actividades · ${state.kanban.length} tarjetas de proyecto
        </p>
        <div class="row" style="margin-top:10px">
          <button class="btn" data-act="export">⬇️ Exportar copia (JSON)</button>
          <button class="btn danger" data-act="reset">🧹 Empezar de cero</button>
          <button class="btn ghost" data-act="demo">🎬 Restaurar datos de ejemplo</button>
        </div>
      </div>
    </div>

    <div class="card" style="background:var(--grad-soft)">
      <p class="eyebrow">Mensaje principal</p>
      <h3 style="font-size:clamp(19px,3vw,26px);margin:6px 0 14px">“La productividad no es hacer más, es hacerlo mejor.”</h3>
      <div class="grid g-4">
        ${Object.values(FLOW).map((f) => `
          <div class="card" style="box-shadow:none">
            <div style="font-size:22px">${f.icon}</div>
            <b class="display" style="display:block;margin-top:4px">${f.role}</b>
            <span style="font-size:12.5px;color:var(--ink-3)">${f.name}</span>
          </div>`).join('')}
      </div>
    </div>

    <div class="card">
      <div class="card-h"><h3>Nuestro equipo</h3><span class="spacer"></span><span class="eyebrow">Integrantes</span></div>
      <div class="grid g-4">
        ${TEAM.map((n) => `
          <div class="member">
            <div class="avatar">${n.split(' ').map((w) => w[0]).join('')}</div>
            <div><b style="font-size:13.5px">${n}</b><div class="eyebrow">Mi Kit de Productividad</div></div>
          </div>`).join('')}
      </div>
    </div>
  </section>`;
}
/* ---------------------------------------------------------
   22. RENDERIZADO Y ROUTER
--------------------------------------------------------- */
const VIEWS = {
    dashboard: viewDashboard,
    tasks: viewTasks,
    matrix: viewMatrix,
    pomodoro: viewPomodoro,
    recall: viewRecall,
    spaced: viewSpaced,
    calendar: viewCalendar,
    project: viewProject,
    stats: viewStats,
    achievements: viewAchievements,
    settings: viewSettings
};
function renderNav() {
    const nav = $('#nav');
    if (!nav)
        return;
    const pending = state.tasks.filter((t) => !t.done).length;
    const due = dueReviews().length;
    nav.innerHTML = NAV.map((n) => {
        const badge = n.id === 'tasks' && pending ? pending : n.id === 'spaced' && due ? due : 0;
        return `<button class="nav-item ${view === n.id ? 'active' : ''}" data-act="go" data-view="${n.id}">
      <span class="nav-ico">${n.icon}</span><span>${n.label}</span>
      ${badge ? `<span class="nav-badge">${badge}</span>` : ''}
    </button>`;
    }).join('');
    const lvl = levelOf(state.profile.xp);
    const box = $('#levelBox');
    if (box) {
        box.innerHTML = `
      <div class="row" style="justify-content:space-between">
        <b style="font-size:13px">Nivel ${lvl.level}</b>
        <span class="mono" style="font-size:11.5px;color:var(--ink-3)">${lvl.into}/${lvl.need}</span>
      </div>
      <div class="bar lime" style="margin-top:8px"><i style="width:${Math.round((lvl.into / lvl.need) * 100)}%"></i></div>
      <div class="eyebrow" style="margin-top:8px">🔥 ${state.profile.streak} días de racha</div>`;
    }
}
function render() {
    const head = TITLES[view];
    const t = $('#viewTitle');
    const s = $('#viewSub');
    if (t)
        t.textContent = head.title;
    if (s)
        s.textContent = head.sub;
    const host = $('#view');
    if (host) {
        host.innerHTML = VIEWS[view]();
        host.style.animation = 'none';
        void host.offsetWidth;
        host.style.animation = 'rise .38s cubic-bezier(.22,.8,.28,1)';
    }
    renderNav();
    paintTimer();
    paintBell();
}
function go(v) {
    view = v;
    if (window.innerWidth <= 960)
        closeSidebar();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}
function openSidebar() {
    var _a;
    (_a = $('#sidebar')) === null || _a === void 0 ? void 0 : _a.classList.add('open');
    if (!$('#scrim')) {
        const s = document.createElement('div');
        s.className = 'scrim';
        s.id = 'scrim';
        s.addEventListener('click', closeSidebar);
        document.body.appendChild(s);
    }
}
function closeSidebar() {
    var _a, _b;
    (_a = $('#sidebar')) === null || _a === void 0 ? void 0 : _a.classList.remove('open');
    (_b = $('#scrim')) === null || _b === void 0 ? void 0 : _b.remove();
}
function setTheme(theme) {
    state.theme = theme;
    document.documentElement.dataset.theme = theme;
    const btn = $('#themeBtn');
    if (btn)
        btn.textContent = theme === 'dark' ? '🌙' : '☀️';
    save();
}
/* ---------------------------------------------------------
   23. ACCIONES (delegación de eventos)
--------------------------------------------------------- */
const actions = {
    go: (el) => go((el.dataset.view || 'dashboard')),
    close: () => closeModal(),
    'new-task': (el) => { const q = el.dataset.quad; taskModal(); if (q) {
        const sel = $('#f-quad');
        if (sel)
            sel.value = q;
    } },
    'task-save': (el) => saveTask(el.dataset.id || ''),
    'edit-task': (el) => taskModal(el.dataset.id),
    'del-task': (el) => deleteTask(el.dataset.id || ''),
    toggle: (el) => toggleTask(el.dataset.id || '', el),
    filter: (el) => {
        const k = el.dataset.k;
        const v = el.dataset.v;
        if (k === 'status')
            ui.status = v;
        if (k === 'cat')
            ui.cat = v;
        if (k === 'prio')
            ui.prio = v;
        render();
    },
    'auto-classify': () => autoClassify(),
    flow: (el) => { ui.flowNode = el.dataset.node || 'eisenhower'; render(); },
    'pomo-toggle': () => pomoToggle(),
    'pomo-reset': () => { state.pomo.running = false; state.pomo.remaining = modeSeconds(state.pomo.mode); save(); render(); },
    'pomo-skip': () => { state.pomo.running = false; pomoSet(state.pomo.mode === 'focus' ? 'short' : 'focus'); toast('Sesión saltada'); },
    'pomo-mode': (el) => { state.pomo.running = false; pomoSet(el.dataset.mode); },
    'new-card': () => cardModal(),
    'edit-card': (el) => cardModal(el.dataset.id),
    'card-save': (el) => saveCard(el.dataset.id || ''),
    'del-card': (el) => { state.cards = state.cards.filter((c) => c.id !== el.dataset.id); toast('Tarjeta eliminada'); save(); render(); },
    reveal: () => { ui.revealed = true; render(); },
    grade: (el) => gradeCard(el.dataset.r),
    'card-next': () => { ui.revealed = false; ui.cardIndex = (ui.cardIndex + 1) % Math.max(1, deckCards().length); render(); },
    'card-prev': () => { const n = Math.max(1, deckCards().length); ui.revealed = false; ui.cardIndex = (ui.cardIndex - 1 + n) % n; render(); },
    'study-card': (el) => { ui.cardIndex = Number(el.dataset.i || 0); ui.revealed = false; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); },
    deck: (el) => { ui.deck = el.dataset.v || 'todos'; ui.cardIndex = 0; ui.revealed = false; render(); },
    'schedule-card': (el) => {
        const c = state.cards.find((x) => x.id === el.dataset.id);
        if (c) {
            c.next = addDays(today(), 1);
            toast('Repaso aplazado a mañana');
            save();
            render();
        }
    },
    'cal-move': (el) => {
        const d = Number(el.dataset.d || 1);
        ui.calMonth += d;
        if (ui.calMonth > 11) {
            ui.calMonth = 0;
            ui.calYear++;
        }
        if (ui.calMonth < 0) {
            ui.calMonth = 11;
            ui.calYear--;
        }
        render();
    },
    'cal-today': () => { const n = new Date(); ui.calMonth = n.getMonth(); ui.calYear = n.getFullYear(); ui.calSel = today(); render(); },
    'cal-sel': (el) => { ui.calSel = el.dataset.v || today(); render(); },
    'cal-mode': (el) => { ui.calMode = el.dataset.v; render(); },
    'new-event': () => eventModal(),
    'event-save': () => {
        const title = val('f-etitle');
        if (!title) {
            toast('Ponle un título a la actividad', 'warn');
            return;
        }
        state.events.push({ id: uid(), date: val('f-edate') || today(), title, type: val('f-etype') });
        closeModal();
        toast('Actividad programada');
        save();
        render();
    },
    'new-kcard': (el) => kcardModal(undefined, el.dataset.col || 'porhacer'),
    'edit-kcard': (el) => kcardModal(el.dataset.id),
    'del-kcard': (el) => { state.kanban = state.kanban.filter((k) => k.id !== el.dataset.id); toast('Tarjeta eliminada'); save(); render(); },
    'kcard-save': (el) => {
        const title = val('f-ktitle');
        if (!title) {
            toast('La tarjeta necesita un título', 'warn');
            return;
        }
        const data = { title, desc: val('f-kdesc'), column: val('f-kcol'), priority: val('f-kprio'), due: val('f-kdue') };
        const k = state.kanban.find((x) => x.id === el.dataset.id);
        if (k) {
            Object.assign(k, data);
            toast('Tarjeta actualizada');
        }
        else {
            state.kanban.push({ ...data, id: uid() });
            toast('Tarjeta creada');
        }
        closeModal();
        checkAchievements();
        save();
        render();
    },
    'toggle-theme': () => { setTheme(state.theme === 'dark' ? 'light' : 'dark'); render(); },
    bell: () => togglePanel(),
    export: () => {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'mi-kit-productividad.json';
        a.click();
        URL.revokeObjectURL(a.href);
        toast('Copia descargada');
    },
    reset: () => {
        openModal(`<h3>¿Empezar de cero?</h3>
      <p style="color:var(--ink-2);font-size:14px">Se borran tareas, tarjetas, estadísticas y logros de este navegador. No se puede deshacer.</p>
      <div class="row" style="justify-content:flex-end;margin-top:18px">
        <button class="btn ghost" data-act="close">Cancelar</button>
        <button class="btn danger" data-act="reset-confirm">Sí, borrar todo</button>
      </div>`);
    },
    'reset-confirm': () => {
        const name = state.profile.name;
        const theme = state.theme;
        state = demoState(name);
        state.started = true;
        state.theme = theme;
        state.tasks = [];
        state.cards = [];
        state.kanban = [];
        state.events = [];
        state.daily = {};
        state.achievements = [];
        state.notes = [];
        state.profile = { name, xp: 0, streak: 1, lastActive: today(), focusMin: 0, pomodoros: 0, tasksDone: 0, cardsAnswered: 0, cardsCorrect: 0 };
        state.pomo.sessions = 0;
        closeModal();
        toast('Todo limpio. A construir tu propio ritmo.');
        save();
        render();
    },
    demo: () => {
        const theme = state.theme;
        state = demoState(state.profile.name);
        state.started = true;
        state.theme = theme;
        toast('Datos de ejemplo restaurados');
        save();
        render();
    }
};
function togglePanel() {
    const existing = $('#notePanel');
    if (existing) {
        existing.remove();
        return;
    }
    state.notes.forEach((n) => (n.read = true));
    const el = document.createElement('div');
    el.className = 'panel';
    el.id = 'notePanel';
    el.innerHTML = `
    <div class="card-h"><h3>Notificaciones</h3><span class="spacer"></span><span class="eyebrow">${state.notes.length}</span></div>
    <div class="list">
      ${state.notes.length ? state.notes.map((n) => `
        <div class="task" style="padding:11px;animation:none">
          <div class="task-body">
            <div style="font-size:13.5px">${esc(n.text)}</div>
            <div class="eyebrow" style="margin-top:4px">${new Date(n.time).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</div>
          </div>
        </div>`).join('')
        : `<div class="empty" style="padding:20px">Sin notificaciones. Te avisamos cuando algo requiera tu atención.</div>`}
    </div>`;
    document.body.appendChild(el);
    paintBell();
    save();
}
/* ---------------------------------------------------------
   24. ARRANQUE
--------------------------------------------------------- */
function bindEvents() {
    var _a, _b, _c, _d;
    document.addEventListener('click', (e) => {
        var _a;
        const target = e.target;
        const btn = target.closest('[data-act]');
        if (btn) {
            const act = btn.dataset.act;
            if (actions[act]) {
                e.preventDefault();
                actions[act](btn);
            }
            return;
        }
        if (!target.closest('#notePanel') && !target.closest('[data-act="bell"]'))
            (_a = $('#notePanel')) === null || _a === void 0 ? void 0 : _a.remove();
    });
    document.addEventListener('input', (e) => {
        const el = e.target;
        const key = el.dataset.inp;
        if (!key)
            return;
        if (key === 'q') {
            ui.q = el.value;
            const list = $('#view .list');
            renderSearch(list);
        }
        if (key === 'name') {
            state.profile.name = el.value || 'Estudiante';
            save();
        }
    });
    document.addEventListener('change', (e) => {
        const el = e.target;
        const key = el.dataset.inp;
        if (!key)
            return;
        if (key === 'sort') {
            ui.sort = el.value;
            render();
        }
        if (key === 's-focus') {
            state.pomo.settings.focus = clampNum(el.value, 1, 120, 25);
            afterSettings();
        }
        if (key === 's-short') {
            state.pomo.settings.short = clampNum(el.value, 1, 60, 5);
            afterSettings();
        }
        if (key === 's-long') {
            state.pomo.settings.long = clampNum(el.value, 1, 90, 15);
            afterSettings();
        }
        if (key === 's-auto') {
            state.pomo.settings.auto = el.checked;
            save();
        }
    });
    document.addEventListener('keydown', (e) => {
        var _a;
        if (e.key === 'Escape') {
            closeModal();
            (_a = $('#notePanel')) === null || _a === void 0 ? void 0 : _a.remove();
            closeSidebar();
        }
        if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
            const primary = $('#modalBg .btn.primary');
            if (primary) {
                e.preventDefault();
                primary.click();
            }
        }
    });
    document.addEventListener('pointerdown', onPointerDown);
    registerDrop('task', (id, zone) => {
        const t = state.tasks.find((x) => x.id === id);
        if (!t || t.quadrant === zone)
            return;
        t.quadrant = zone;
        const q = QUADS.find((x) => x.id === zone);
        toast(q ? `Movida a ${q.name}` : 'Tarea sin clasificar');
        checkAchievements();
        save();
        render();
    });
    registerDrop('kanban', (id, zone) => {
        var _a;
        const k = state.kanban.find((x) => x.id === id);
        if (!k || k.column === zone)
            return;
        k.column = zone;
        const col = KCOLS.find((c) => c.id === zone);
        toast(`«${k.title.slice(0, 24)}» → ${(_a = col === null || col === void 0 ? void 0 : col.name) !== null && _a !== void 0 ? _a : zone}`);
        if (zone === 'listo') {
            grantXP(25, 'tarjeta entregada');
            celebrate();
        }
        checkAchievements();
        save();
        render();
    });
    (_a = $('#hamburger')) === null || _a === void 0 ? void 0 : _a.addEventListener('click', () => {
        var _a;
        const open = (_a = $('#sidebar')) === null || _a === void 0 ? void 0 : _a.classList.contains('open');
        if (open)
            closeSidebar();
        else
            openSidebar();
    });
    (_b = $('#themeBtn')) === null || _b === void 0 ? void 0 : _b.addEventListener('click', () => { setTheme(state.theme === 'dark' ? 'light' : 'dark'); render(); });
    (_c = $('#miniTimer')) === null || _c === void 0 ? void 0 : _c.addEventListener('click', () => go('pomodoro'));
    (_d = $('#startBtn')) === null || _d === void 0 ? void 0 : _d.addEventListener('click', enterApp);
}
function clampNum(v, min, max, fallback) {
    const n = Number(v);
    if (!Number.isFinite(n))
        return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
}
function afterSettings() {
    if (!state.pomo.running)
        state.pomo.remaining = modeSeconds(state.pomo.mode);
    save();
    render();
}
/* Búsqueda incremental sin volver a dibujar toda la vista,
   para no perder el foco del campo mientras se escribe. */
function renderSearch(list) {
    if (view !== 'tasks' || !list)
        return;
    const results = filteredTasks();
    const host = document.querySelectorAll('#view .card .list');
    const target = host[host.length - 1];
    if (!target)
        return;
    target.innerHTML = results.length ? results.map((t) => taskItem(t)).join('')
        : `<div class="empty"><span class="big-ico">🗂️</span>Ninguna tarea coincide. Cambia los filtros o crea una nueva.</div>`;
}
function tick() {
    const now = new Date();
    const c = $('#liveClock');
    if (c)
        c.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    if (state.pomo.running) {
        state.pomo.remaining--;
        if (state.pomo.remaining <= 0) {
            pomoComplete();
            return;
        }
        paintTimer();
        if (state.pomo.remaining % 15 === 0)
            save();
    }
}
function dailyNotifications() {
    const t = today();
    const urgent = state.tasks.filter((x) => !x.done && x.priority === 'alta' && x.due && daysBetween(t, x.due) <= 0).length;
    if (urgent)
        notify(`🔔 Tienes ${urgent} ${urgent === 1 ? 'tarea importante' : 'tareas importantes'} para hoy.`);
    const due = dueReviews();
    if (due.length)
        notify(`🧠 Es momento de repasar ${due[0].deck}.`);
    const late = state.tasks.filter((x) => !x.done && x.due && daysBetween(t, x.due) < 0).length;
    if (late)
        notify(`⚠️ ${late} ${late === 1 ? 'tarea venció' : 'tareas vencieron'}. Reprográmalas o ciérralas.`);
}
function enterApp() {
    var _a;
    const nameInput = $('#heroName');
    const name = nameInput === null || nameInput === void 0 ? void 0 : nameInput.value.trim();
    if (name)
        state.profile.name = name;
    state.started = true;
    touchStreak();
    checkAchievements();
    save();
    const hero = $('#hero');
    hero === null || hero === void 0 ? void 0 : hero.classList.add('leaving');
    window.setTimeout(() => hero === null || hero === void 0 ? void 0 : hero.remove(), 600);
    (_a = $('#app')) === null || _a === void 0 ? void 0 : _a.classList.add('on');
    render();
    dailyNotifications();
    window.setTimeout(() => toast(`Todo listo, ${state.profile.name}. Empieza por lo urgente.`, 'win'), 700);
}
function init() {
    var _a, _b;
    load();
    setTheme(state.theme);
    bindEvents();
    touchStreak();
    const heroName = $('#heroName');
    if (heroName)
        heroName.value = state.profile.name;
    if (state.started) {
        (_a = $('#hero')) === null || _a === void 0 ? void 0 : _a.remove();
        (_b = $('#app')) === null || _b === void 0 ? void 0 : _b.classList.add('on');
        render();
        dailyNotifications();
    }
    else {
        startHero3D();
    }
    window.setInterval(tick, 1000);
    window.setInterval(() => { if (view === 'dashboard')
        render(); }, 60000);
    if (state.started)
        checkAchievements();
    save();
}
/* ---------------------------------------------------------
   25. ELEMENTO 3D DEL HERO
   Three.js si está disponible; si no, animación 2D equivalente.
--------------------------------------------------------- */
function startHero3D() {
    const canvas = $('#heroCanvas');
    if (!canvas)
        return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof THREE !== 'undefined') {
        try {
            threeScene(canvas, reduce);
            return;
        }
        catch { /* cae al modo 2D */ }
    }
    canvas2D(canvas, reduce);
}
function threeScene(canvas, reduce) {
    const size = canvas.clientWidth || 320;
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(size, size, false);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 6.2);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.55, 1), new THREE.MeshStandardMaterial({ color: 0x7c6bff, roughness: 0.25, metalness: 0.65, flatShading: true }));
    const wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.15, 1)), new THREE.LineBasicMaterial({ color: 0x35e0e8, transparent: true, opacity: 0.55 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.035, 12, 90), new THREE.MeshBasicMaterial({ color: 0xb6f36a, transparent: true, opacity: 0.7 }));
    ring.rotation.x = Math.PI / 2.4;
    const dots = new THREE.Group();
    for (let i = 0; i < 34; i++) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0x35e0e8 : 0xffffff, transparent: true, opacity: 0.75 }));
        const a = Math.random() * Math.PI * 2;
        const r = 2.4 + Math.random() * 1.5;
        d.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 3.4, Math.sin(a) * r);
        dots.add(d);
    }
    scene.add(core, wire, ring, dots);
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.PointLight(0x35e0e8, 2.2, 26);
    key.position.set(4, 3, 5);
    const fill = new THREE.PointLight(0xff6b8b, 1.4, 26);
    fill.position.set(-5, -3, 3);
    scene.add(key, fill);
    let mx = 0, my = 0, tx = 0, ty = 0;
    window.addEventListener('pointermove', (e) => {
        tx = (e.clientX / window.innerWidth - 0.5) * 0.9;
        ty = (e.clientY / window.innerHeight - 0.5) * 0.9;
    });
    const loop = (t) => {
        if (!document.getElementById('heroCanvas')) {
            renderer.dispose();
            return;
        }
        requestAnimationFrame(loop);
        mx += (tx - mx) * 0.05;
        my += (ty - my) * 0.05;
        const s = reduce ? 0 : 1;
        core.rotation.y += 0.004 * s;
        core.rotation.x += 0.002 * s;
        wire.rotation.y -= 0.0025 * s;
        wire.rotation.z += 0.0015 * s;
        ring.rotation.z += 0.003 * s;
        dots.rotation.y += 0.0018 * s;
        core.position.y = Math.sin(t / 900) * 0.12 * s;
        scene.rotation.y = mx * 0.6;
        scene.rotation.x = my * 0.4;
        renderer.render(scene, camera);
    };
    requestAnimationFrame(loop);
}
function canvas2D(canvas, reduce) {
    const ctx = canvas.getContext('2d');
    if (!ctx)
        return;
    const dpr = Math.min(window.devicePixelRatio, 2);
    const size = canvas.clientWidth || 320;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);
    const nodes = Array.from({ length: 12 }, (_, i) => ({
        a: (i / 12) * Math.PI * 2,
        r: 74 + (i % 3) * 22,
        s: 0.004 + (i % 4) * 0.0012
    }));
    let mx = 0, my = 0;
    window.addEventListener('pointermove', (e) => {
        mx = (e.clientX / window.innerWidth - 0.5) * 22;
        my = (e.clientY / window.innerHeight - 0.5) * 22;
    });
    let t = 0;
    const draw = () => {
        if (!document.getElementById('heroCanvas'))
            return;
        requestAnimationFrame(draw);
        if (!reduce)
            t += 1;
        ctx.clearRect(0, 0, size, size);
        const cx = size / 2 + mx, cy = size / 2 + my;
        const grad = ctx.createLinearGradient(0, 0, size, size);
        grad.addColorStop(0, '#7c6bff');
        grad.addColorStop(1, '#35e0e8');
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * 0.002);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = 0.85;
        for (let i = 0; i < 6; i++) {
            ctx.beginPath();
            ctx.ellipse(0, 0, 118, 118 - i * 17, (i * Math.PI) / 6, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
        nodes.forEach((n) => {
            const a = n.a + t * n.s;
            const x = cx + Math.cos(a) * n.r;
            const y = cy + Math.sin(a) * n.r * 0.72;
            ctx.beginPath();
            ctx.arc(x, y, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = '#b6f36a';
            ctx.globalAlpha = 0.9;
            ctx.fill();
        });
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, 44 + Math.sin(t / 40) * 3, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
    };
    draw();
}
if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', init);
else
    init();
