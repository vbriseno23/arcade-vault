# SPEC 01 — MVP visual de Arcade Vault

> **Status:** Aprobado
> **Depends on:** —
> **Date:** 2026-12-15
> **Objective:** Portar 1:1 a Next.js App Router las cinco pantallas de `references/templates/` (Biblioteca, Detalle, Reproductor, Acceso y Salón de la Fama) con datos mock y sin ningún juego real.

---

## Por qué existe este spec

El repo sigue siendo el scaffold de Create Next App. Los estilos de la plantilla ya están portados en `app/globals.css` (clases `av-*`, `card`, `crt`, `podium`, `modal`…), pero no hay ninguna pantalla.
La plantilla es una SPA con router por hash y React global vía CDN. Este spec la traduce a rutas reales de App Router, componentes tipados y Cache Components, manteniendo el aspecto exacto.

---

## Scope

**In:**

- Layout común: `Nav` (escritorio + panel móvil con hamburguesa) y footer, en `app/layout.tsx`.
- Biblioteca en `/`: hero, buscador por nombre, chips de categoría, grid de tarjetas con efecto tilt y estado "NO HAY RESULTADOS".
- Detalle en `/juegos/[id]`: portada, tags, descripción larga, franja de estadísticas, botones "▶ JUGAR AHORA" y "VOLVER AL VAULT", leaderboard lateral de 10 filas.
- Reproductor en `/juegos/[id]/jugar`: HUD (jugador, puntuación, vidas, nivel), pantalla CRT con arena decorativa, **simulación** de partida igual que la plantilla (puntuación que sube sola, pausa/reanudar, FIN, SALIR) y modal "FIN DEL JUEGO" con guardar puntuación, jugar de nuevo y volver.
- Acceso en `/acceso`: pestañas Iniciar sesión / Crear cuenta, formulario, "JUGAR COMO INVITADO", botones sociales decorativos.
- Salón de la Fama en `/salon-de-la-fama?juego=<id>`: pestañas por juego, podio top 3, tabla de 12 filas y fila "TU MEJOR MARCA" si hay sesión.
- Página 404 temática (`app/not-found.tsx`) para ids de juego inexistentes y rutas desconocidas.
- Sesión mock en localStorage: cualquier usuario/contraseña "entra"; la Nav muestra el nombre; clic en "NOMBRE ▾" cierra sesión.
- Guardar puntuación en localStorage (`av_scores`), sin efecto visible en los rankings.
- Datos mock tipados (`GAMES`, `CATS`, `seededScores`) portados de `data.jsx`.

**Out of scope (para futuros specs):**

- Cualquier juego real o motor de juego (canvas, input de teclado, colisiones).
- Autenticación real, backend, base de datos o API.
- Login social real (Google / GitHub): los botones no hacen nada.
- Que las puntuaciones guardadas aparezcan en leaderboards o en el Salón de la Fama.
- Menú desplegable de cuenta en la Nav.
- Sistema de créditos: "CRÉDITOS · 03" es texto fijo.
- Rediseño visual: se respeta la plantilla tal cual.
- Tests automatizados (no hay test runner configurado).

---

## Data model

`lib/games.ts` — portado de `references/templates/data.jsx`, mismos valores:

```ts
export type Category = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
export type CategoryFilter = "TODOS" | Category;
export type GameColor = "cyan" | "magenta" | "yellow" | "green";

export type Game = {
  id: string; // slug usado en la URL: "bloque-buster", "caida"…
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string; // clase CSS: "cover-bricks", "cover-tetro"…
  color: GameColor;
  best: number;
  plays: string; // "12.4K"
};

export type ScoreRow = {
  rank: number;
  name: string;
  score: number;
  date: string;
};

export const GAMES: Game[]; // los 8 juegos de la plantilla
export const CATS: CategoryFilter[]; // ["TODOS","ARCADE","PUZZLE","SHOOTER","VERSUS"]
export function getGame(id: string): Game | undefined;
export function seededScores(seed: number, count?: number): ScoreRow[]; // mismo PRNG que la plantilla
```

Semillas (idénticas a la plantilla, para que los rankings coincidan):

- Detalle: `seededScores(id.length * 17 + 3, 10)`.
- Salón: `seededScores(id.length * 23 + 7, 12)`.

`lib/session.ts` — sesión mock en el cliente:

```ts
export type User = { name: string }; // nombre en mayúsculas, máx. 10 caracteres
export type SavedScore = {
  game: string;
  score: number;
  name: string;
  at: number;
};

// Claves de localStorage (mismas que la plantilla)
const USER_KEY = "av_user"; // JSON User | ausente
const SCORES_KEY = "av_scores"; // JSON SavedScore[]

export function useSession(): User | null; // useSyncExternalStore; snapshot de servidor = null
export function signIn(user: User): void;
export function signOut(): void;
export function saveScore(entry: Omit<SavedScore, "at">): void;
```

Convenciones:

- Números formateados con `toLocaleString("es-ES")`.
- Al iniciar sesión sin usuario, el nombre es `"PLAYER1"`. En el Reproductor sin sesión, el nombre es `"INVITADO"`.
- Errores de `JSON.parse` / localStorage se tragan y se tratan como "sin sesión" / lista vacía.

---

## Implementation plan

1. **Datos mock.** Crear `lib/games.ts` con tipos, `GAMES`, `CATS`, `getGame` y `seededScores`. Verificar: `npx tsc --noEmit` pasa.
2. **Sesión.** Crear `lib/session.ts` con `useSession`, `signIn`, `signOut` y `saveScore`. `useSession` se suscribe a un evento propio y a `storage` para que la Nav se actualice al iniciar/cerrar sesión. Verificar: `npx tsc --noEmit` pasa.
3. **Layout común.** Crear `components/Nav.tsx` (client: `usePathname` para el enlace activo, `Link` en lugar de `onClick`, panel móvil con backdrop, botón de sesión) y `components/Footer.tsx`. Envolver `children` en `<main className="av-main">` en `app/layout.tsx`. Reemplazar `app/page.tsx` por un placeholder vacío. Verificar: `npm run dev`, la Nav y el footer se ven igual que en la plantilla, la hamburguesa abre el panel bajo 768 px.
4. **Biblioteca.** `app/page.tsx` (server) renderiza el hero y `components/Library.tsx` (client: búsqueda + chips + filtrado). `components/GameCard.tsx` (client: tilt con `ref`, tarjeta y botón JUGAR enlazan a `/juegos/[id]`; el color del botón sigue `game.color`). Verificar: filtrar por "CAÍ" deja solo CAÍDA; chip PUZZLE deja solo CAÍDA; búsqueda sin coincidencias muestra "NO HAY RESULTADOS".
5. **Detalle y 404.** `app/juegos/[id]/page.tsx` con `generateStaticParams` sobre `GAMES` y `notFound()` si `getGame` falla (`params` es una Promise). `components/Leaderboard.tsx` con las 10 filas y clases `top1/top2/top3`. Crear `app/not-found.tsx` con estilo arcade y enlace a `/`. Verificar: `/juegos/caida` muestra CAÍDA; `/juegos/xyz` muestra el 404 temático.
6. **Reproductor.** `app/juegos/[id]/jugar/page.tsx` (server, `generateStaticParams` + `notFound()`) renderiza `components/GamePlayer.tsx` (client) con la simulación de la plantilla: intervalo de 220 ms que suma 10–99 puntos, subida de nivel, PAUSA/REANUDAR con overlay "EN PAUSA", FIN abre el modal, SALIR vuelve a `/juegos/[id]`. Modal: input de nombre (mayúsculas, máx. 10), GUARDAR PUNTUACIÓN llama a `saveScore` y muestra "▸ PUNTUACIÓN GUARDADA\_", JUGAR DE NUEVO reinicia, VOLVER AL VAULT va a `/`. Verificar en el navegador.
7. **Acceso.** `app/acceso/page.tsx` + `components/AuthForm.tsx` (client): pestañas, campo correo solo en "CREAR CUENTA", submit llama a `signIn` y navega a `/`, "JUGAR COMO INVITADO" llama a `signOut` y navega a `/`. Botones sociales `type="button"` sin acción. Verificar: tras entrar como "px_kai", la Nav muestra "PX_KAI ▾"; clic en él vuelve a "Iniciar Sesión".
8. **Salón de la Fama.** `app/salon-de-la-fama/page.tsx` con `<Suspense>` alrededor de `components/HallOfFame.tsx`, que lee `?juego=` (por defecto `GAMES[0].id`; id inválido cae al defecto). Pestañas como `Link` a `?juego=<id>`. Podio (2º, 1º "CAMPEÓN", 3º), tabla con `animationDelay` escalonado, y con sesión la fila "▸ TU MEJOR MARCA EN …" usando las fórmulas de `youRank` / `youScore` de la plantilla. Botón "VOLVER A LA BIBLIOTECA". Verificar: `npm run build` pasa sin errores de Cache Components.

---

## Acceptance criteria

- [ ] `npm run build` termina sin errores y `npm run lint` no reporta errores.
- [ ] `/` muestra el hero "ARCADE VAULT" y las 8 tarjetas de juego.
- [ ] Escribir "serp" en el buscador deja visible solo SERPENTINA.
- [ ] El chip SHOOTER deja visibles solo INVASORES y ROCAS.
- [ ] Una búsqueda sin coincidencias muestra "NO HAY RESULTADOS".
- [ ] Clic en una tarjeta navega a `/juegos/<id>` del juego pulsado.
- [ ] `/juegos/caida` muestra título, descripción larga, mejor global "184.220" y un leaderboard de 10 filas.
- [ ] `/juegos/no-existe` muestra la página 404 temática con enlace a la Biblioteca.
- [ ] "▶ JUGAR AHORA" navega a `/juegos/<id>/jugar` y la puntuación del HUD empieza a subir.
- [ ] PAUSA detiene la puntuación y muestra "EN PAUSA"; REANUDAR la reanuda.
- [ ] FIN abre el modal "FIN DEL JUEGO" con la puntuación final.
- [ ] GUARDAR PUNTUACIÓN añade una entrada a `localStorage["av_scores"]` y muestra "▸ PUNTUACIÓN GUARDADA\_".
- [ ] JUGAR DE NUEVO deja puntuación 0, 3 vidas y nivel 01.
- [ ] SALIR vuelve a `/juegos/<id>`.
- [ ] En `/acceso`, la pestaña "CREAR CUENTA" muestra el campo de correo y "INICIAR SESIÓN" lo oculta.
- [ ] Enviar el formulario con usuario "px_kai" redirige a `/` y la Nav muestra "PX_KAI ▾".
- [ ] Recargar la página mantiene la sesión.
- [ ] Clic en "PX_KAI ▾" cierra sesión y la Nav vuelve a mostrar "Iniciar Sesión".
- [ ] `/salon-de-la-fama` muestra BLOQUE BUSTER seleccionado, el podio y 12 filas.
- [ ] Clic en la pestaña CAÍDA cambia la URL a `?juego=caida` y actualiza podio y tabla.
- [ ] Con sesión iniciada, el Salón muestra la fila "▸ TU MEJOR MARCA EN …" con el nombre del usuario.
- [ ] En Biblioteca y Detalle el enlace "Biblioteca" de la Nav aparece activo; en el Salón aparece activo "Salón de la Fama".
- [ ] Bajo 768 px de ancho la hamburguesa abre el panel móvil y elegir un enlace lo cierra.
- [ ] No hay errores de hidratación en la consola del navegador en ninguna ruta.

---

## Decisions

- **Yes:** rutas reales de App Router (`/`, `/juegos/[id]`, `/juegos/[id]/jugar`, `/acceso`, `/salon-de-la-fama`). URLs compartibles y páginas server donde no hace falta interactividad.
- **No:** copiar el router por hash en una SPA. Desaprovecha Next y rompe el botón atrás.
- **Yes:** portar 1:1 reutilizando las clases de `app/globals.css`. Los estilos inline de la plantilla pasan a utilidades Tailwind o se quedan inline si no tienen equivalente limpio.
- **No:** reinterpretar el diseño con `/frontend-design`. La plantilla es el diseño aprobado; `/frontend-design` se usa solo para piezas que la plantilla no trae (la página 404).
- **Yes:** simular la partida en el Reproductor como la plantilla. Permite ver el flujo completo de fin de partida sin implementar juegos.
- **Yes:** sesión mock en localStorage con las claves `av_user` y `av_scores` de la plantilla. Sin versionado: es un mock que se reemplazará por auth real.
- **Yes:** `useSyncExternalStore` con snapshot de servidor `null`. Evita errores de hidratación: el servidor siempre pinta "Iniciar Sesión".
- **No:** guardar la sesión en cookies. Exigiría lectura dinámica en el servidor sin aportar nada a un mock.
- **Yes:** juego del Salón en el search param `?juego=`. Compartible y enlazable; requiere `<Suspense>` por Cache Components.
- **Yes:** `notFound()` + `app/not-found.tsx` temático para ids inválidos, y `generateStaticParams` para los 8 juegos.
- **No:** `redirect("/")` para ids inválidos. Oculta el error al usuario.
- **Yes:** clic en "NOMBRE ▾" cierra sesión, igual que la plantilla. El menú desplegable queda para otro spec.
- **Yes:** datos en `lib/`, componentes en `components/`, páginas en `app/`.
- **Yes:** las puntuaciones guardadas no alteran rankings. Los rankings siguen siendo `seededScores` deterministas.

---

## Risks

| Risk                                                                        | Mitigation                                                                                                              |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Error de hidratación por leer localStorage en el render                     | `useSession` con `useSyncExternalStore` y `getServerSnapshot` que devuelve `null`.                                      |
| `searchParams` en el Salón rompe el build con Cache Components              | Leerlo dentro de un componente envuelto en `<Suspense>`; consultar `node_modules/next/dist/docs/` antes de implementar. |
| `params` como Promise en Next 16                                            | `await params` en las páginas dinámicas; revisar la guía de rutas dinámicas en los docs locales.                        |
| El intervalo del Reproductor sigue corriendo al salir de la ruta            | Limpiar el `setInterval` en el cleanup del `useEffect`.                                                                 |
| Fidelidad visual rota al pasar de inline a Tailwind (preflight desactivado) | Comparar cada pantalla lado a lado con `references/templates/Arcade Vault.html`.                                        |

---

## What is **not** in this spec

- Juegos reales jugables.
- Autenticación real, backend o base de datos.
- Login con Google / GitHub.
- Puntuaciones guardadas reflejadas en rankings.
- Menú desplegable de cuenta y sistema de créditos.
- Rediseño visual y tests automatizados.

Cada uno, si llega, va en su propio spec.
