import Link from "next/link";
import { Suspense } from "react";
import HallOfFame from "@/components/HallOfFame";

export default function SalonDeLaFamaPage() {
  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel text-[10px]">
          LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA
        </p>
      </div>

      {/* HallOfFame lee ?juego= con useSearchParams: con Cache Components
          necesita un <Suspense> para que el resto de la página se prerenderice. */}
      <Suspense
        fallback={
          <div className="pixel py-24 text-center text-[10px] tracking-[0.16em] text-ink-faint">
            CARGANDO RÉCORDS…
          </div>
        }
      >
        <HallOfFame />
      </Suspense>

      <div className="mt-8 text-center">
        <Link href="/biblioteca" className="btn lg">
          VOLVER A LA BIBLIOTECA
        </Link>
      </div>
    </div>
  );
}
