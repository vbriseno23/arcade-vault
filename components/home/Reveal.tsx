"use client";

import { useEffect, useRef, type ReactNode } from "react";

type Props = {
  /** Clases de la sección además de "reveal": "home-section", "home-stats"… */
  className: string;
  children: ReactNode;
};

/**
 * Sección que aparece al entrar en el viewport: aplica `.reveal` y añade `.in`
 * con IntersectionObserver. Sin IntersectionObserver la muestra directamente.
 * La visibilidad sin JS y con prefers-reduced-motion la resuelve el CSS.
 */
export default function Reveal({ className, children }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      el.classList.add("in");
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} className={`${className} reveal`}>
      {children}
    </section>
  );
}
