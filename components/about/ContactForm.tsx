"use client";

import { useState, useTransition, type FormEvent } from "react";
import { sendContactMessage } from "@/app/acerca-de/actions";
import {
  CONTACT_LIMITS,
  type ContactField,
  type ContactResult,
} from "@/lib/contact";

const EMPTY_FORM = { name: "", email: "", msg: "" };

const VALIDATION_ERRORS: Record<ContactField, string> = {
  name: "> ERROR: REVISA EL NOMBRE (MÁX. 60 CARACTERES).",
  email: "> ERROR: CORREO ELECTRÓNICO NO VÁLIDO.",
  message: "> ERROR: REVISA EL MENSAJE (MÁX. 2000 CARACTERES).",
};
const SEND_ERROR = "> ERROR: NO SE PUDO ENVIAR EL MENSAJE. INTÉNTALO DE NUEVO.";

function errorText(result: Exclude<ContactResult, { ok: true }>): string {
  return result.error === "validation"
    ? VALIDATION_ERRORS[result.field]
    : SEND_ERROR;
}

export default function ContactForm() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [sent, setSent] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!form.name.trim() || !form.email.trim() || !form.msg.trim()) {
      setShake(true);
      setTimeout(() => setShake(false), 400);
      return;
    }

    // Honeypot: input no controlado, se lee del propio formulario.
    const website = String(new FormData(e.currentTarget).get("website") ?? "");

    startTransition(async () => {
      try {
        const result = await sendContactMessage({
          name: form.name,
          email: form.email,
          message: form.msg,
          website,
        });
        if (result.ok) setSent(form.name.trim());
        else setError(errorText(result));
      } catch {
        // Fallo de red o excepción en la acción.
        setError(SEND_ERROR);
      }
    });
  };

  return (
    <form
      className={"contact-form" + (shake ? " shake" : "")}
      onSubmit={onSubmit}
    >
      {!sent ? (
        <>
          <div className="field">
            <label>NOMBRE</label>
            <input
              name="name"
              maxLength={CONTACT_LIMITS.name}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="px_kai"
            />
          </div>
          <div className="field">
            <label>CORREO ELECTRÓNICO</label>
            <input
              name="email"
              type="email"
              maxLength={CONTACT_LIMITS.email}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="jugador@vault.gg"
            />
          </div>
          <div className="field">
            <label>MENSAJE</label>
            <textarea
              name="message"
              rows={5}
              maxLength={CONTACT_LIMITS.message}
              value={form.msg}
              onChange={(e) => setForm({ ...form, msg: e.target.value })}
              placeholder="Cuéntanos qué tienes en mente…"
            ></textarea>
          </div>
          <div className="hp-field" aria-hidden="true">
            <input name="website" tabIndex={-1} autoComplete="off" />
          </div>
          <button
            className="btn xl press"
            type="submit"
            style={{ width: "100%" }}
            disabled={pending}
          >
            {pending ? "▶ ENVIANDO…" : "▶ ENVIAR MENSAJE"}
          </button>
          {error && (
            <div className="contact-error" role="alert">
              {error}
            </div>
          )}
        </>
      ) : (
        <div className="terminal-success">
          <div className="term-bar">
            <span className="dot r"></span>
            <span className="dot y"></span>
            <span className="dot g"></span>
            <span className="term-title">VAULT-OS // TERMINAL</span>
          </div>
          <div className="term-body">
            <div className="line">
              <span className="prompt">vault@arcade:~$</span> ./send_message
              --to=team
            </div>
            <div className="line dim">[OK] Conectando con servidor…</div>
            <div className="line dim">[OK] Validando contenido…</div>
            <div className="line dim">[OK] Transmitiendo paquete…</div>
            <div className="line success">
              &gt; MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS,{" "}
              {sent.toUpperCase()}.<span className="caret">_</span>
            </div>
            <div style={{ marginTop: 18 }}>
              <button
                className="btn ghost"
                type="button"
                onClick={() => {
                  setSent(null);
                  setError(null);
                  setForm(EMPTY_FORM);
                }}
              >
                ENVIAR OTRO MENSAJE
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
