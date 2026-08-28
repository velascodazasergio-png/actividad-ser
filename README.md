# 🚀 Mi Kit de Productividad Personal

Aplicación web de productividad para estudiantes y desarrolladores en formación.
Reúne cuatro técnicas que se refuerzan entre sí: **Eisenhower** (priorizar),
**Pomodoro** (enfocarse), **Active Recall** (aprender) y **repetición espaciada** (recordar).

## Archivos

Todos van en la **misma carpeta**, sin subcarpetas:

| Archivo | Qué es |
|---|---|
| `index.html` | Estructura de la página: pantalla de inicio y shell de la app |
| `styles.css` | Sistema visual: tokens, glassmorphism, componentes y responsive |
| `app.ts` | Toda la lógica en TypeScript estricto, sin frameworks (fuente) |
| `app.js` | El TypeScript ya compilado, que es lo que carga el navegador |
| `tsconfig.json` | Configuración del compilador |
| `build.mjs` | Compila `app.ts` y genera la versión de un solo archivo |
| `smoke.mjs` | Pruebas: renderiza las 11 vistas y ejecuta las acciones clave |
| `mi-kit-productividad.html` | Versión de un solo archivo, todo incrustado |

## Cómo abrirla

**Opción rápida:** doble clic en `mi-kit-productividad.html`. No necesita nada más.

**Opción proyecto:** doble clic en `index.html`, con `styles.css` y `app.js` al lado.

## Si modificas el TypeScript

`app.js` es código generado: edita `app.ts` y vuelve a compilar.

```bash
npm i -g typescript   # una sola vez
node build.mjs        # compila app.ts → app.js y regenera el archivo único
node smoke.mjs        # ejecuta las pruebas
```

También sirve `tsc -p tsconfig.json` si solo quieres compilar.

## Qué incluye

- **Dashboard** con saludo según la hora, reloj en vivo, progreso diario, racha y nivel.
- **Tareas**: crear, editar, eliminar, completar, prioridad, categoría, fecha, descripción, búsqueda, filtros y orden.
- **Matriz de Eisenhower** con arrastrar y soltar entre cuadrantes y clasificación automática.
- **Pomodoro** con anillo de progreso, ciclos configurables y descanso largo cada 4 sesiones.
- **Active Recall**: tarjetas con respuesta oculta y tres niveles de autoevaluación.
- **Repetición espaciada** con cajas de Leitner e intervalos de 1, 2, 4, 7 y 14 días.
- **Calendario** en vista mes y semana, con actividades programables.
- **Kanban** del proyecto con cinco columnas y arrastre.
- **Estadísticas** calculadas con los datos reales de uso.
- **XP, niveles y 10 logros** desbloqueables.
- **Notificaciones**, modo claro/oscuro y guardado en LocalStorage.

## Detalles técnicos

- Arrastrar y soltar propio con Pointer Events: el mismo código funciona con ratón y con el dedo.
- Persistencia en LocalStorage con respaldo en memoria si el entorno la bloquea.
- El elemento 3D del inicio usa Three.js y, si el CDN no carga, cae a una animación en Canvas 2D.
- Se respeta `prefers-reduced-motion` y hay foco visible en todos los controles.

## Equipo

Michael Santos · Georgy Tolosa · Sergio Velasco · Angel Luque
