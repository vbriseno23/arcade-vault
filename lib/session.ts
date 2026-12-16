"use client";

import { useSyncExternalStore } from "react";

/** Nombre en mayúsculas, máx. 10 caracteres. */
export type User = { name: string };

export type SavedScore = {
  game: string;
  score: number;
  name: string;
  at: number;
};

// Claves de localStorage (mismas que la plantilla)
const USER_KEY = "av_user";
const SCORES_KEY = "av_scores";

/** Evento propio para avisar a los suscriptores de la misma pestaña. */
const SESSION_EVENT = "av:session";

function subscribe(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === USER_KEY) onChange();
  };
  window.addEventListener(SESSION_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(SESSION_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

// useSyncExternalStore exige un snapshot estable: se cachea por el valor crudo.
let cachedRaw: string | null = null;
let cachedUser: User | null = null;

function getSnapshot(): User | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(USER_KEY);
  } catch {
    return null;
  }
  if (raw === cachedRaw) return cachedUser;
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    cachedUser =
      parsed !== null &&
      typeof parsed === "object" &&
      typeof (parsed as User).name === "string"
        ? { name: (parsed as User).name }
        : null;
  } catch {
    cachedUser = null;
  }
  return cachedUser;
}

/** El servidor siempre pinta "sin sesión": evita errores de hidratación. */
function getServerSnapshot(): User | null {
  return null;
}

export function useSession(): User | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function notify(): void {
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function signIn(user: User): void {
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {}
  notify();
}

export function signOut(): void {
  try {
    localStorage.removeItem(USER_KEY);
  } catch {}
  notify();
}

export function saveScore(entry: Omit<SavedScore, "at">): void {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(SCORES_KEY) || "[]",
    );
    const all: SavedScore[] = Array.isArray(parsed) ? parsed : [];
    all.push({ ...entry, at: Date.now() });
    localStorage.setItem(SCORES_KEY, JSON.stringify(all));
  } catch {}
}
