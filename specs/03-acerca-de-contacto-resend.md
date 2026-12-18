# SPEC 03 — Página "Acerca de" con formulario de contacto vía Resend

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 02
> **Date:** 2026-12-17
> **Objective:** Portar `references/templates/home-about/about.jsx` a `/acerca-de` tal cual la plantilla, añadir "Acerca de" a la Nav y hacer que el formulario de contacto envíe un correo real al equipo mediante Resend desde una Server Action.

---

## Por qué existe este spec

La SPEC 02 dejó fuera la página "Acerca de" y el formulario de contacto, y prohibió el enlace en la Nav hasta que existieran. La plantilla solo simula el envío (`setSent` en cliente). Este spec porta la página 1:1 y conecta el formulario a Resend, el primer servicio externo del proyecto y la primera escritura en servidor. Por eso se añaden un estado de envío y uno de error que la plantilla no tiene, sin cambiar su aspecto en el resto.

---

## Scope

**In:**

- Página en `/acerca-de` copiada de `about.jsx`, en este orden y con el texto literal:
  1. **Hero** (`.about-hero`, con `fade-in` en el contenedor `.about`): kicker "▸ ACERCA DE", título "ACERCA DE ARCADE VAULT", párrafo de misión y 3 highlights con icono pixel (HEART magenta, BROWSER cyan, PLANT green) y `transitionDelay` de `i * 80ms`.
  2. **Divisor** `.about-divider` con `reveal`: dos barras y 24 píxeles con `animationDelay` de `i * 80ms`, `aria-hidden`.
  3. **Contacto** `.about-contact` con `reveal`: intro (kicker "▸ CONTACTO", "CONTÁCTANOS", subtítulo, 3 tips con LED) y formulario (NOMBRE, CORREO ELECTRÓNICO, MENSAJE, "▶ ENVIAR MENSAJE").
- Comportamiento del formulario:
  - Campo vacío (tras `trim`) → animación `shake` de 400 ms y no se envía nada (igual que la plantilla). La validación nativa de `type="email"` se mantiene.
  - Envío → Server Action que valida en servidor y llama a Resend.
  - **Estado enviando** (nuevo): botón deshabilitado con el texto "▶ ENVIANDO…"; los campos siguen visibles.
  - **Éxito**: la terminal "VAULT-OS // TERMINAL" de la plantilla, con el nombre en mayúsculas, y "ENVIAR OTRO MENSAJE" que vacía el formulario.
  - **Error** (nuevo): una línea de error bajo el botón; los datos escritos se conservan y se puede reintentar.
- Correo único al equipo, en texto plano + HTML simple, con `replyTo` = correo del usuario.
- Honeypot anti-spam: campo oculto `website`; si llega relleno, la acción responde éxito sin llamar a Resend.
- Configuración por variables de entorno: `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL` (por defecto `Arcade Vault <onboarding@resend.dev>`).
- Dependencia nueva: paquete `resend`.
- Nav: enlace "Acerca de" después de "Salón de la Fama", en escritorio y en el panel móvil, activo en `/acerca-de`.
- Reglas CSS de `styles.css` que faltan en `app/globals.css` para esta página, añadidas sin modificar las existentes, más dos clases nuevas (`.contact-error`, `.hp-field`).

**Out of scope (para futuros specs):**

- Correo de confirmación al usuario.
- Plantillas con `react-email` o diseño HTML elaborado del correo.
- Rate limit, captcha o cualquier anti-spam que necesite almacenamiento.
- Guardar los mensajes (base de datos, archivo o localStorage).
- Verificación de dominio propio en Resend (es configuración de cuenta, no de código).
- Enlace a "Acerca de" en el footer.
- Arreglar el desborde de la Nav a 375 px (anotado en la SPEC 02; añadir un enlace no lo agrava en móvil porque los enlaces van en el panel).
- Tests automatizados.

---

## Data model

No hay estructuras persistidas. Tipos y validación compartidos en `lib/contact.ts` (sin dependencias de servidor, importable desde cliente y servidor):

```ts
export type ContactInput = {
  name: string;
  email: string;
  message: string;
  website: string; // honeypot: siempre "" para humanos
};

export type ContactField = "name" | "email" | "message";

export type ContactResult =
  | { ok: true }
  | { ok: false; error: "validation"; field: ContactField }
  | { ok: false; error: "send" };

export const CONTACT_LIMITS = { name: 60, email: 254, message: 2000 } as const;

// Regex deliberadamente simple: algo@algo.algo, sin espacios.
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Aplica trim y devuelve el primer campo inválido, o null si todo es válido. */
export function validateContact(input: ContactInput): ContactField | null;
```

Server Action en `app/acerca-de/actions.ts`:

```ts
"use server";
export async function sendContactMessage(
  input: ContactInput,
): Promise<ContactResult>;
```

Variables de entorno (en `.env.local`, nunca en el repo; documentadas en `.env.example`):

```bash
RESEND_API_KEY=re_xxx                                  # obligatoria
CONTACT_TO_EMAIL=equipo@ejemplo.com                    # obligatoria
CONTACT_FROM_EMAIL="Arcade Vault <onboarding@resend.dev>" # opcional, este es el valor por defecto
```

Correo enviado:

- `from`: `CONTACT_FROM_EMAIL` o el valor por defecto.
- `to`: `CONTACT_TO_EMAIL`.
- `replyTo`: correo del usuario.
- `subject`: `[Arcade Vault] Mensaje de <nombre>`.
- `text`: `Nombre: …\nCorreo: …\n\n<mensaje>`.
- `html`: lo mismo con `<p>` y `<br>`; nombre, correo y mensaje pasan por `escapeHtml` (`& < > " '`).

Textos de error en la UI (fuente pixel, en mayúsculas como el resto del sitio):

| Resultado                        | Texto                                                        |
| -------------------------------- | ------------------------------------------------------------ |
| `validation`, `field: "name"`    | `> ERROR: REVISA EL NOMBRE (MÁX. 60 CARACTERES).`            |
| `validation`, `field: "email"`   | `> ERROR: CORREO ELECTRÓNICO NO VÁLIDO.`                     |
| `validation`, `field: "message"` | `> ERROR: REVISA EL MENSAJE (MÁX. 2000 CARACTERES).`         |
| `send` o excepción en la llamada | `> ERROR: NO SE PUDO ENVIAR EL MENSAJE. INTÉNTALO DE NUEVO.` |

Convenciones (las de las SPEC 01 y 02): colores mediante clases `neon-<color>`, textos copiados literal de la plantilla.

---

## Implementation plan

1. **Estilos.** Diff de `references/templates/home-about/styles.css` contra `app/globals.css`. Añadir al final, bajo `/* ===== SPEC 03 — Acerca de ===== */`, solo las reglas y `@keyframes` que faltan para la página (`.about*`, `.highlight*`, `.hl-*`, `.div-bar`, `.div-pixels*`, `.contact-*`, `.tip*`, `.terminal-success`, `.term-*`, `.dot.*`, `.line*`, `.prompt`, `.caret`, `.btn.press` si falta, `shake` y media queries asociadas). Añadir `.contact-error` (fuente pixel, tamaño pequeño, color magenta neón, margen superior) y `.hp-field` (fuera de pantalla: `position:absolute; left:-9999px; width:1px; height:1px; overflow:hidden`). Verificar: `npm run build` pasa y `/games` y `/biblioteca` no cambian.
2. **Reveal para `div`.** `components/home/Reveal.tsx` acepta `as?: "section" | "div"` (por defecto `"section"`) para poder usarlo en `.about-divider`. Verificar: `/games` se ve igual y `npx tsc --noEmit` pasa.
3. **Página estática.** Crear `app/acerca-de/page.tsx` (server) con hero, divisor y la intro de contacto; `components/about/HighlightIcon.tsx` (SVG puros, server, `kind: "HEART" | "BROWSER" | "PLANT"`). Incluir `<noscript><style>{".reveal{opacity:1;transform:none}"}</style></noscript>` como en `/games`. Seguir el patrón de `metadata` de las demás páginas si lo tienen. El hueco del formulario queda con un placeholder temporal. Verificar: lado a lado con `arcade-vault-standalone.html` (vista About) a 1440 px y 375 px.
4. **Nav.** En `components/Nav.tsx`, añadir la sección `"acerca"` (activa para `pathname === "/acerca-de"`) y el enlace "Acerca de" tras "Salón de la Fama" en escritorio y en el panel móvil (cerrando el panel al pulsar, como los demás). Verificar: estado activo correcto en `/acerca-de`, `/games` y `/salon-de-la-fama`.
5. **Validación compartida.** Crear `lib/contact.ts` con tipos, `CONTACT_LIMITS`, `EMAIL_RE` y `validateContact`. Verificar: `npx tsc --noEmit` pasa.
6. **Server Action + Resend.** `npm install resend`. Crear `app/acerca-de/actions.ts` (`"use server"`):
   1. Si `website` no está vacío → `{ ok: true }` sin enviar.
   2. `validateContact`; si falla → `{ ok: false, error: "validation", field }`.
   3. Si falta `RESEND_API_KEY` o `CONTACT_TO_EMAIL` → `console.error` con el nombre de la variable que falta y `{ ok: false, error: "send" }`.
   4. `new Resend(key).emails.send({...})` con los campos del data model; si devuelve `error` o lanza → `console.error` y `{ ok: false, error: "send" }`. Nunca se devuelve al cliente el detalle del error.
   5. `{ ok: true }`.

   Añadir `.env.example` con las tres variables y la excepción `!.env.example` en `.gitignore` (hoy `.env*` lo ignora). Consultar `node_modules/next/dist/docs/` sobre Server Actions y Cache Components antes de escribirla. Verificar: `npm run build` pasa.

7. **Formulario.** Crear `components/about/ContactForm.tsx` (client) con el marcado de la plantilla: estado `form`, `sent`, `shake`, más `error: string | null` y `useTransition` para `pending`. `onSubmit`: comprobación de vacíos con `shake` (como la plantilla); si pasa, `startTransition` → `sendContactMessage({...form, website})` → éxito pone `sent` con el nombre recortado; fallo pone `error` con el texto de la tabla. Inputs con `name`, `maxLength` según `CONTACT_LIMITS`, `required` no (la plantilla no lo usa). Honeypot: `<div className="hp-field" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>`. Botón `disabled={pending}` con "▶ ENVIANDO…". El error se borra al volver a enviar. Sustituir el placeholder del paso 3. Verificar: con claves válidas llega el correo; sin `RESEND_API_KEY` aparece el error y se conservan los datos.
8. **Cierre.** `npm run build` y `npm run lint` sin errores; recorrer los criterios de aceptación en el navegador.

---

## Acceptance criteria

- [ ] `npm run build` termina sin errores y `npm run lint` no reporta errores.
- [ ] `/acerca-de` muestra, en orden, el hero "ACERCA DE ARCADE VAULT" con los 3 highlights, el divisor de 24 píxeles y la sección "CONTÁCTANOS" con 3 tips y el formulario.
- [ ] Los textos de la página coinciden literalmente con `about.jsx`.
- [ ] A 1440 px y a 375 px la página se ve igual que la vista About de `arcade-vault-standalone.html`, y a 375 px no hay scroll horizontal en el contenido.
- [ ] El divisor y la sección de contacto aparecen al hacer scroll; con `prefers-reduced-motion: reduce` o sin JavaScript son visibles sin scroll.
- [ ] La Nav muestra "Acerca de" después de "Salón de la Fama" en escritorio y en el panel móvil; está activo solo en `/acerca-de`.
- [ ] Enviar con algún campo vacío o solo con espacios hace `shake` y no llama a la Server Action (sin petición en la pestaña Network).
- [ ] Mientras se envía, el botón está deshabilitado y dice "▶ ENVIANDO…".
- [ ] Con `RESEND_API_KEY` y `CONTACT_TO_EMAIL` válidos, enviar el formulario hace llegar un correo a `CONTACT_TO_EMAIL` con asunto `[Arcade Vault] Mensaje de <nombre>`, el nombre, el correo y el mensaje, y "Responder" apunta al correo escrito en el formulario.
- [ ] Tras el envío correcto aparece la terminal con "GRACIAS, <NOMBRE>."; "ENVIAR OTRO MENSAJE" vuelve al formulario vacío.
- [ ] Un mensaje con `<b>hola</b>` llega como texto literal en el HTML del correo, no en negrita.
- [ ] Sin `RESEND_API_KEY` en el entorno, enviar muestra `> ERROR: NO SE PUDO ENVIAR EL MENSAJE. INTÉNTALO DE NUEVO.`, conserva los tres campos y la consola del servidor indica qué variable falta.
- [ ] Llamar a la acción con un correo sin `@` (p. ej. quitando `type="email"` en DevTools) muestra `> ERROR: CORREO ELECTRÓNICO NO VÁLIDO.` y no envía correo.
- [ ] Rellenar el honeypot `website` desde DevTools y enviar muestra la terminal de éxito y no envía correo.
- [ ] La clave de Resend no aparece en ningún bundle del cliente (`grep -r "re_" .next/static` no devuelve la clave).
- [ ] `.env.example` está versionado y `.env.local` no.
- [ ] `/games` sigue viéndose igual que antes de este spec (incluida la animación `reveal`).
- [ ] No hay errores de hidratación en la consola en `/acerca-de`.

---

## Decisions

- **Yes:** ruta `/acerca-de`. La reservó la SPEC 02 y sigue el patrón de rutas en español.
- **Yes:** copiar la plantilla literal (textos, clases, orden, delays). Petición explícita del usuario; `/frontend-design` no se usa para rediseñar, igual que en las SPEC 01 y 02.
- **Yes:** Server Action (`app/acerca-de/actions.ts`) para el envío. Sin endpoint público, tipos de extremo a extremo y la clave nunca sale del servidor.
- **No:** Route Handler `/api/contacto`. Un endpoint HTTP que nadie más necesita.
- **Yes:** destino y remitente por variables de entorno, remitente por defecto `onboarding@resend.dev`. Funciona sin dominio verificado; se cambia sin tocar código.
- **Yes:** `replyTo` con el correo del usuario. El equipo responde directamente desde su cliente de correo.
- **Yes:** estados "enviando" y "error" añadidos a la plantilla. Un envío real puede tardar o fallar; sin ellos, el usuario repetiría envíos o creería que se envió.
- **No:** plantilla 100 % literal sin estados. Oculta fallos reales.
- **Yes:** validación manual en `lib/contact.ts`, sin zod. Tres campos no justifican una dependencia.
- **Yes:** honeypot como único anti-spam. Gratis y sin almacenamiento; rate limit y captcha, si hacen falta, en su propio spec.
- **No:** rate limit en memoria. No sobrevive a reinicios ni a varias instancias: da falsa seguridad.
- **Yes:** un solo correo, al equipo, texto + HTML simple con escape. Mínimo útil; la confirmación al usuario no llega a terceros mientras se use `onboarding@resend.dev`.
- **No:** `react-email`. Dependencias extra para un correo de tres campos.
- **Yes:** sin `RESEND_API_KEY` la acción devuelve error controlado y lo registra; el build no falla. No se simula éxito en desarrollo para no ocultar una configuración incompleta.
- **Yes:** el cliente nunca recibe el detalle del error de Resend. Evita filtrar información de la cuenta.
- **Yes:** `Reveal` acepta `as: "div"` en lugar de crear un segundo componente de reveal.
- **Yes:** `.env.example` versionado con excepción en `.gitignore`. Documenta las variables sin exponer valores.
- **No:** enlace "Acerca de" en el footer. La plantilla no lo tiene.

---

## Risks

| Risk                                                                                          | Mitigation                                                                                                                                           |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Con `onboarding@resend.dev`, Resend solo entrega al correo dueño de la cuenta                 | `CONTACT_TO_EMAIL` debe ser ese correo hasta verificar un dominio; anotarlo en `.env.example`.                                                       |
| Clave de Resend filtrada al cliente                                                           | Solo se lee en `actions.ts` (`"use server"`), sin prefijo `NEXT_PUBLIC_`; criterio de aceptación con `grep` sobre `.next/static`.                    |
| Inyección de HTML en el correo a través del mensaje                                           | `escapeHtml` en los tres campos antes de construir `html`; criterio de aceptación con `<b>hola</b>`.                                                 |
| Spam o abuso de la cuota de Resend sin rate limit                                             | Honeypot y límites de longitud ahora; rate limit en un spec propio si aparece abuso.                                                                 |
| Reglas nuevas de `styles.css` que pisan clases existentes (`.field`, `.btn`, `.line`, `.dot`) | Añadir solo selectores ausentes; si uno existe con otro valor se deja el de `globals.css` y se anota. Comprobar `/acceso` y `/games` tras el paso 1. |
| API de Server Actions distinta en Next 16.5 o conflicto con Cache Components                  | Leer `node_modules/next/dist/docs/` antes del paso 6; la página no lee datos dinámicos, así que sigue siendo estática.                               |
| Firma del SDK `resend` distinta a la prevista (`replyTo` vs `reply_to`)                       | Comprobar los tipos del paquete instalado en el paso 6.                                                                                              |

---

## What is **not** in this spec

- Confirmación al usuario y plantillas de correo elaboradas.
- Rate limit, captcha o almacenamiento de mensajes.
- Verificación de dominio en Resend.
- Enlace en el footer y arreglo de la Nav a 375 px.
- Tests automatizados.

Cada uno, si llega, va en su propio spec.
