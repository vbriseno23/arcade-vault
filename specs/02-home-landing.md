# SPEC 02 — Landing page (Home) de Arcade Vault

> **Status:** Implementado
> **Depends on:** SPEC 01
> **Date:** 2026-12-16
> **Objective:** Portar la landing de `references/templates/home-about/home.jsx` a `/games` (con `/` redirigiendo allí), mover la Biblioteca a `/biblioteca` y añadir "Inicio" a la Nav, con datos mock fijos.

---

## Por qué existe este spec

La SPEC 01 dejó la Biblioteca en `/`. La plantilla nueva (`references/templates/home-about/`) añade una landing como portada y deja la Biblioteca como sección propia. Este spec porta esa landing, reubica la Biblioteca y actualiza todos los enlaces que daban por hecho que `/` era la Biblioteca. La landing vive en `/games` y `/` redirige a ella.
`app/globals.css` no trae ninguna de las clases nuevas (`home-*`, `feature-*`, `mini-*`, `reveal`, `price-*`…) ni algunos modificadores de botón (`.btn.xl`, `.btn.lg`, `.btn.magenta`, `.btn.pulse`, `.lb-link`). Todos vienen en `references/templates/home-about/styles.css`.

---

## Scope

**In:**

- Landing en `/games` con las secciones de la plantilla, en este orden:
  1. **Hero:** siluetas pixel flotantes (8 SVG decorativos), eyebrow "▸ INSERTA UNA MONEDA\_", título en tres líneas "EL ARCADE / CLÁSICO ESTÁ / DE VUELTA", subtítulo, CTAs "▶ EXPLORAR JUEGOS" y "✦ CREAR CUENTA", indicador "DESLIZA ▼".
  2. **// 01 ¿POR QUÉ ARCADE VAULT?:** 4 tarjetas de características con icono pixel (GAMEPAD, FREE, TROPHY, ROCKET).
  3. **// 02 JUEGOS DISPONIBLES AHORA:** carrusel con los 6 primeros juegos de `GAMES` (mini-cards) y botón "VER TODOS LOS JUEGOS →".
  4. **Franja de estadísticas:** "12+ JUEGOS", "MILES DE PARTIDAS", "GLOBAL RANKING".
  5. **// 03 ACTIVIDAD EN VIVO:** "▸ ÚLTIMAS PUNTUACIONES" (7 filas) y "▸ TOP JUGADORES · HOY" (5 filas con barra) con enlace "VER SALÓN →".
  6. **// 04 PRECIOS:** tarjeta "JUGADOR VAULT $0 / SIEMPRE" con sello "FREE PLAY" y 3 preguntas frecuentes.
  7. **CTA final:** "¿LISTO PARA JUGAR?" + "INSERTAR MONEDA →".
- Animación `reveal` al hacer scroll (IntersectionObserver). No se aplica con `prefers-reduced-motion` ni sin JS.
- Biblioteca movida a `/biblioteca` (hero "ARCADE VAULT" actual + buscador + chips + grid, sin cambios visuales).
- `/` redirige de forma permanente (308) a `/games` mediante `redirects()` en `next.config.ts`. No existe `app/page.tsx`.
- Nav: enlaces "Inicio" (`/games`), "Biblioteca" (`/biblioteca`) y "Salón de la Fama", en escritorio y en el panel móvil. El logo lleva a `/games`.
- `AuthForm` redirige a `/games` (en vez de `/`) tras iniciar sesión y tras "JUGAR COMO INVITADO", para evitar el salto por la redirección.
- Enlaces existentes que significaban "Biblioteca" pasan de `/` a `/biblioteca`: "VOLVER AL VAULT" (Detalle y modal del Reproductor), "VOLVER A LA BIBLIOTECA" (Salón y 404).
- `/acceso?modo=registro` abre la pestaña "CREAR CUENTA". Lo usan "✦ CREAR CUENTA" y "EMPEZAR GRATIS →".
- Reglas CSS de `styles.css` que faltan en `app/globals.css`, añadidas sin modificar las existentes.

**Out of scope (para futuros specs):**

- Página "Acerca de" (`/acerca-de`) y formulario de contacto. El enlace "Acerca de" **no** se añade a la Nav hasta que exista su spec.
- Datos reales o derivados en la landing: actividad, top jugadores y cifras son texto mock fijo. Las puntuaciones de `av_scores` no aparecen.
- Sistema de créditos, precios o pagos reales.
- Cambios visuales en la Biblioteca, Detalle, Reproductor, Acceso o Salón (salvo los destinos de enlaces indicados arriba).
- Tests automatizados.

---

## Data model

No hay estructuras persistidas nuevas. Los datos de la landing, hoy literales en `home.jsx`, pasan a `lib/home.ts` como constantes tipadas:

```ts
import type { GameColor } from "@/lib/games";

export type FeatureIconKind = "GAMEPAD" | "FREE" | "TROPHY" | "ROCKET";

export type Feature = {
  icon: FeatureIconKind;
  title: string;
  desc: string;
  color: GameColor;
};

export type HomeStat = { n: string; u: string; s: string };

export type RecentScore = {
  player: string;
  game: string; // nombre visible: "Caída", "Glotón"…
  score: number;
  ago: string; // "hace 2 min"
  color: GameColor;
};

export type TopPlayer = { rank: number; player: string; score: number };

export type Faq = { q: string; a: string };

export const FEATURES: Feature[]; // 4, en el orden de la plantilla
export const HOME_STATS: HomeStat[]; // 3
export const RECENT_SCORES: RecentScore[]; // 7, valores de la plantilla
export const TOP_PLAYERS: TopPlayer[]; // 5, valores de la plantilla
export const PRICING_PERKS: string[]; // 6 ítems de la lista "✔ …"
export const FAQS: Faq[]; // 3
```

Texto que cambia respecto a la plantilla: la descripción de "JUEGOS CLÁSICOS" pasa a ser _"Bloque Buster, Caída, Serpentina y muchos más. Los mejores arcades de todos los tiempos en un solo lugar."_. El resto se copia literal.

Search param nuevo en `/acceso`:

```ts
// ?modo=registro → pestaña "up" (CREAR CUENTA). Cualquier otro valor o ausente → "in".
type AuthMode = "registro";
```

Convenciones (las de la SPEC 01): números con `toLocaleString("es-ES")`, colores mediante clases `neon-<color>`.

---

## Implementation plan

1. **Estilos.** Diff de `references/templates/home-about/styles.css` contra `app/globals.css`. Añadir al final de `globals.css`, bajo un comentario `/* ===== SPEC 02 — Home ===== */`, solo las reglas y `@keyframes` que faltan (`.btn.xl/.lg/.magenta/.pulse`, `.lb-link`, `.home*`, `.silo*`, `.feature-*`, `.ft-*`, `.mini-*`, `.section-*`, `.kicker`, `.stat-*`, `.activity-*`, `.tick-*`, `.tk-*`, `.top-*`, `.tp-*`, `.pricing-*`, `.price-card`, `.pc-*`, `.faq-*`, `.final-*`, `.reveal`, media queries asociadas). Añadir `@media (prefers-reduced-motion: reduce) { .reveal { opacity: 1; transform: none; transition: none; } }`. Verificar: `npm run build` pasa y las pantallas de la SPEC 01 no cambian.
2. **Mover la Biblioteca.** Crear `app/biblioteca/page.tsx` con el contenido actual de `app/page.tsx` y borrar `app/page.tsx`. Crear `app/games/page.tsx` como placeholder temporal. Añadir en `next.config.ts` `async redirects()` con `{ source: "/", destination: "/games", permanent: true }`. Cambiar a `/biblioteca` los enlaces de `app/juegos/[id]/page.tsx`, `components/GamePlayer.tsx`, `app/salon-de-la-fama/page.tsx` y `app/not-found.tsx`. Verificar: `/biblioteca` se ve como el antiguo `/`; `/` redirige a `/games`; los cuatro botones de vuelta llevan a `/biblioteca`.
3. **Nav.** En `components/Nav.tsx`, `activeSection` devuelve `"inicio"` solo para `pathname === "/games"` y `"biblioteca"` para `/biblioteca` y `/juegos/*`. Añadir "Inicio" antes de "Biblioteca" en escritorio y en el panel móvil; "Inicio" y el logo apuntan a `/games` y "Biblioteca" a `/biblioteca`. Verificar: los estados activos son correctos en `/games`, `/biblioteca`, `/juegos/caida` y `/salon-de-la-fama`.
4. **Datos de la landing.** Crear `lib/home.ts` con los tipos y constantes del data model. Verificar: `npx tsc --noEmit` pasa.
5. **Landing.** `app/games/page.tsx` (server) compone las secciones. Componentes nuevos en `components/home/`:
   - `FloatingSilhouettes.tsx` y `FeatureIcon.tsx` (SVG puros, server).
   - `MiniCard.tsx`: `Link` a `/juegos/[id]`.
   - `Reveal.tsx` (client): envuelve una sección, aplica `.reveal` y añade `.in` al entrar en viewport con IntersectionObserver (`threshold: 0.12`). Si `IntersectionObserver` no existe, añade `.in` directamente. Desconecta el observer al desmontar.
   - Sin JS: `<noscript><style>{".reveal{opacity:1;transform:none}"}</style></noscript>` en `app/games/page.tsx`.
   - CTAs como `Link`: EXPLORAR JUEGOS, VER TODOS LOS JUEGOS e INSERTAR MONEDA → `/biblioteca`; CREAR CUENTA y EMPEZAR GRATIS → `/acceso?modo=registro`; VER SALÓN → `/salon-de-la-fama`.
   - `transitionDelay` / `animationDelay` escalonados como en la plantilla.

   Verificar: lado a lado con `references/templates/home-about/arcade-vault-standalone.html`, a 1440 px y a 375 px.

6. **Acceso con modo registro.** `app/acceso/page.tsx` envuelve `AuthForm` en `<Suspense>`. `components/AuthForm.tsx` inicializa `tab` con `useSearchParams().get("modo") === "registro" ? "up" : "in"` y cambia sus dos `router.push("/")` por `router.push("/games")`. Verificar: `/acceso?modo=registro` muestra el campo de correo, `/acceso` no lo muestra, y `npm run build` pasa sin errores de Cache Components.
7. **Cierre.** `npm run build` y `npm run lint` sin errores; recorrer los criterios de aceptación en el navegador.

---

## Acceptance criteria

- [ ] `npm run build` termina sin errores y `npm run lint` no reporta errores.
- [ ] Visitar `/` redirige a `/games` con estado 308.
- [ ] `/games` muestra el hero "EL ARCADE / CLÁSICO ESTÁ / DE VUELTA" con las 8 siluetas animadas.
- [ ] `/games` muestra en orden las secciones // 01, // 02, estadísticas, // 03, // 04 y la CTA final.
- [ ] La tarjeta "JUEGOS CLÁSICOS" menciona "Bloque Buster, Caída, Serpentina" y no "Arkanoid, Tetris, Snake".
- [ ] El carrusel // 02 muestra exactamente los 6 primeros juegos de `GAMES`; clic en uno navega a `/juegos/<id>`.
- [ ] "ÚLTIMAS PUNTUACIONES" tiene 7 filas (primera: NEONFOX · Caída · +184.220) y "TOP JUGADORES · HOY" tiene 5 (primera: #01 NEONFOX 312.840).
- [ ] "▶ EXPLORAR JUEGOS", "VER TODOS LOS JUEGOS →" e "INSERTAR MONEDA →" navegan a `/biblioteca`.
- [ ] "✦ CREAR CUENTA" y "EMPEZAR GRATIS →" navegan a `/acceso?modo=registro` con la pestaña "CREAR CUENTA" activa y el campo de correo visible.
- [ ] `/acceso` sin parámetro abre "INICIAR SESIÓN".
- [ ] "VER SALÓN →" navega a `/salon-de-la-fama`.
- [ ] Las secciones con `reveal` aparecen al entrar en pantalla al hacer scroll.
- [ ] Con `prefers-reduced-motion: reduce` activo (DevTools → Rendering), todas las secciones son visibles sin hacer scroll.
- [ ] Con JavaScript desactivado, todas las secciones de `/games` son visibles.
- [ ] `/biblioteca` muestra el hero "ARCADE VAULT", el buscador, los chips y las 8 tarjetas; el filtrado funciona como en la SPEC 01.
- [ ] "VOLVER AL VAULT" (Detalle y modal del Reproductor) y "VOLVER A LA BIBLIOTECA" (Salón y 404) navegan a `/biblioteca`.
- [ ] La Nav muestra "Inicio", "Biblioteca" y "Salón de la Fama" (escritorio y panel móvil), y no muestra "Acerca de".
- [ ] "Inicio" está activo solo en `/games`; "Biblioteca" está activo en `/biblioteca` y `/juegos/*`.
- [ ] El logo y "Inicio" navegan a `/games`.
- [ ] Iniciar sesión o "JUGAR COMO INVITADO" en `/acceso` lleva a `/games`.
- [ ] A 375 px de ancho la landing no tiene scroll horizontal y las rejillas pasan a una columna como en la plantilla.
- [ ] Biblioteca, Detalle, Reproductor, Acceso y Salón se ven igual que antes de este spec.
- [ ] No hay errores de hidratación en la consola en `/games`, `/biblioteca` ni `/acceso?modo=registro`.

---

## Decisions

- **Yes:** landing en `/games`, `/` redirigiendo allí, y Biblioteca en `/biblioteca`. Decisión del usuario, aunque el resto de rutas estén en español. Detalle y Reproductor siguen en `/juegos/[id]`, sin tocar sus URLs.
- **No:** Biblioteca en `/juegos`. Obligaría a añadir `app/juegos/page.tsx` junto a la ruta dinámica, y no aporta nada al usuario.
- **No:** landing y grid completo en la misma página. Duplica el carrusel // 02 y alarga la portada.
- **Yes:** "Acerca de" en un spec aparte, y sin enlace en la Nav hasta entonces. No se deja un enlace que lleve al 404.
- **Yes:** añadir a `globals.css` solo las reglas que faltan. Los ajustes hechos en la SPEC 01 (fuentes `next/font`, `@theme inline`) siguen intactos.
- **No:** reemplazar `globals.css` por `styles.css`. Rompería la integración de fuentes y tokens de la SPEC 01.
- **Yes:** datos mock fijos en `lib/home.ts`, copiados de la plantilla. Coherente con un MVP sin backend; se cambiarán cuando haya datos reales.
- **No:** derivar la actividad de `seededScores` ni de `av_scores`. Se aleja de la plantilla o mete persistencia en una landing.
- **Yes:** "12+ JUEGOS" se mantiene literal aunque el catálogo tenga 8. Es copy de marketing de la plantilla.
- **Yes:** texto de "JUEGOS CLÁSICOS" con los nombres del catálogo propio, en lugar de Arkanoid/Tetris/Snake. Evita citar marcas de terceros.
- **Yes:** `/acceso?modo=registro` para abrir la pestaña de registro desde las CTAs. Requiere `<Suspense>` por Cache Components.
- **Yes:** redirección `/` → `/games` permanente (308) con `redirects()` en `next.config.ts`. Se resuelve antes de renderizar y no necesita `app/page.tsx`.
- **No:** `app/page.tsx` con `redirect()` / `permanentRedirect()`. Renderiza una ruta solo para redirigir.
- **Yes:** `AuthForm` redirige a `/games` directamente, sin pasar por `/`.
- **Yes:** la Biblioteca conserva su hero "ARCADE VAULT" actual; se mueve sin cambios.
- **Yes:** `reveal` visible con `prefers-reduced-motion` y sin JS (`<noscript>`). No hay riesgo de contenido invisible.
- **Yes:** `app/games/page.tsx` server y solo `Reveal` como client. Mínimo JS en la portada.
- **Yes:** `/frontend-design` no se usa para rediseñar: la plantilla es el diseño aprobado (igual que en la SPEC 01).

---

## Risks

| Risk                                                                                                     | Mitigation                                                                                                                                                                                            |
| -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reglas nuevas de `styles.css` que pisan clases existentes con otro valor                                 | Añadir solo selectores ausentes en `globals.css`; si un selector existe con valores distintos, se deja el de `globals.css` y se anota.                                                                |
| `useSearchParams` en `AuthForm` rompe el build con Cache Components                                      | `<Suspense>` en `app/acceso/page.tsx`; consultar `node_modules/next/dist/docs/` antes de implementar.                                                                                                 |
| Enlace a `/` olvidado que debería ir a `/biblioteca` o `/games`                                          | Al cerrar el paso 6, `grep -rn 'href="/"' app components` y `grep -rn 'push("/")' app components` no devuelven nada.                                                                                  |
| Los navegadores cachean el 308 de `/`; si `/` tiene contenido propio en el futuro, seguirán redirigiendo | Aceptado. Si se prevé ese cambio, usar `permanent: false` (307).                                                                                                                                      |
| Contenido invisible si el observer falla                                                                 | Fallback que añade `.in` sin `IntersectionObserver`, más `<noscript>` y la regla de `prefers-reduced-motion`.                                                                                         |
| Scroll horizontal en móvil por las siluetas absolutas                                                    | `overflow: hidden` en `.home-hero` (según la plantilla); comprobar a 375 px.                                                                                                                          |
| A 375 px la Nav (logo + "Iniciar Sesión" + ☰) desborda ~29 px en todas las páginas                      | Detectado en el paso 5. Viene de la SPEC 01 y de la plantilla (también desborda). Aceptado aquí: el criterio de 375 px se refiere al contenido de la landing. Se corrige en un spec propio de la Nav. |

---

## What is **not** in this spec

- Página "Acerca de" y formulario de contacto.
- Actividad, rankings o cifras con datos reales.
- Créditos, precios o pagos reales.
- Rediseño de las pantallas de la SPEC 01.
- Tests automatizados.

Cada uno, si llega, va en su propio spec.
