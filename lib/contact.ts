// Tipos y validación del formulario de contacto (SPEC 03).
// Sin dependencias de servidor: lo importan ContactForm (cliente) y la Server Action.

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
export function validateContact(input: ContactInput): ContactField | null {
  const name = input.name.trim();
  const email = input.email.trim();
  const message = input.message.trim();

  if (!name || name.length > CONTACT_LIMITS.name) return "name";
  if (!email || email.length > CONTACT_LIMITS.email || !EMAIL_RE.test(email))
    return "email";
  if (!message || message.length > CONTACT_LIMITS.message) return "message";
  return null;
}
