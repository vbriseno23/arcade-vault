import Link from "next/link";

// 404 temático: un monitor CRT encendido pero sin cartucho. Reutiliza las
// clases .crt / .crt-screen del Reproductor para que se sienta parte del vault.
export default function NotFound() {
  return (
    <div className="fade-in mx-auto flex max-w-[560px] flex-col items-center px-6 pt-16 pb-20 text-center">
      <div className="crt w-full">
        <div className="crt-screen">
          <div className="crt-content flex-col gap-5">
            <h1 className="flicker m-0 font-pixel text-[clamp(48px,14vw,88px)] tracking-[0.08em] text-magenta [text-shadow:0_0_6px_rgba(255,0,110,0.7),0_0_24px_rgba(255,0,110,0.45)] motion-reduce:animate-none">
              404
            </h1>
            <p className="m-0 text-[clamp(9px,2.4vw,12px)] tracking-[0.18em] text-cyan">
              JUEGO NO ENCONTRADO{" "}
              <span className="animate-[blink_1.2s_steps(1,end)_infinite] motion-reduce:animate-none">
                _
              </span>
            </p>
          </div>
        </div>
        <div className="crt-bottom">
          <span>CANAL 404</span>
          <span className="text-magenta">SIN SEÑAL</span>
        </div>
      </div>

      <p className="mt-10 mb-8 max-w-[44ch] text-ink-dim">
        Esta dirección no corresponde a ningún juego del vault. Revisa el enlace
        o vuelve a la biblioteca para elegir otro.
      </p>

      <Link href="/biblioteca" className="btn lg">
        VOLVER A LA BIBLIOTECA
      </Link>
    </div>
  );
}
