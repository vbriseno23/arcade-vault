"use server";

import { Resend } from "resend";
import {
  validateContact,
  type ContactInput,
  type ContactResult,
} from "@/lib/contact";

const DEFAULT_FROM = "Arcade Vault <onboarding@resend.dev>";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** La acción es un POST público: no se confía en que el cliente respete el tipo. */
function isContactInput(value: unknown): value is ContactInput {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.name === "string" &&
    typeof v.email === "string" &&
    typeof v.message === "string" &&
    typeof v.website === "string"
  );
}

export async function sendContactMessage(
  input: ContactInput,
): Promise<ContactResult> {
  if (!isContactInput(input)) {
    return { ok: false, error: "validation", field: "name" };
  }

  // 1. Honeypot relleno → bot: responder éxito sin enviar nada.
  if (input.website !== "") return { ok: true };

  // 2. Validación en servidor (la del cliente se puede saltar).
  const invalid = validateContact(input);
  if (invalid) return { ok: false, error: "validation", field: invalid };

  // 3. Configuración.
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !to) {
    const missing = [
      !apiKey && "RESEND_API_KEY",
      !to && "CONTACT_TO_EMAIL",
    ].filter(Boolean);
    console.error(
      `[contacto] Falta la variable de entorno: ${missing.join(", ")}`,
    );
    return { ok: false, error: "send" };
  }
  const from = process.env.CONTACT_FROM_EMAIL || DEFAULT_FROM;

  const name = input.name.trim();
  const email = input.email.trim();
  const message = input.message.trim();

  const text = `Nombre: ${name}\nCorreo: ${email}\n\n${message}`;
  const html =
    `<p>Nombre: ${escapeHtml(name)}<br>Correo: ${escapeHtml(email)}</p>` +
    `<p>${escapeHtml(message).replace(/\r?\n/g, "<br>")}</p>`;

  // 4. Envío. El detalle del error se queda en el log del servidor.
  try {
    const { error } = await new Resend(apiKey).emails.send({
      from,
      to,
      replyTo: email,
      subject: `[Arcade Vault] Mensaje de ${name}`,
      text,
      html,
    });
    if (error) {
      console.error("[contacto] Resend devolvió un error:", error);
      return { ok: false, error: "send" };
    }
  } catch (err) {
    console.error("[contacto] Error al llamar a Resend:", err);
    return { ok: false, error: "send" };
  }

  // 5. Enviado.
  return { ok: true };
}
