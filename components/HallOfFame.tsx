"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { GAMES, getGame, seededScores } from "@/lib/games";
import { useSession } from "@/lib/session";

const TOP_CLASS = [" top1", " top2", " top3"];
const fmt = (n: number) => n.toLocaleString("es-ES");

export default function HallOfFame() {
  const searchParams = useSearchParams();
  const user = useSession();

  // ?juego=<id>; si falta o no existe, se usa el primer juego.
  const game = getGame(searchParams.get("juego") ?? "") ?? GAMES[0];
  const tab = game.id;
  const rows = seededScores(tab.length * 23 + 7, 12);
  // Fórmulas de la plantilla para la fila "TU MEJOR MARCA".
  const youRank = Math.floor(8 + (tab.length % 4));
  const youScore = rows[5].score - 2400;

  return (
    <>
      <div className="hall-tabs">
        {GAMES.map((g) => (
          <Link
            key={g.id}
            href={`/salon-de-la-fama?juego=${g.id}`}
            scroll={false}
            className={"chip" + (tab === g.id ? " active" : "")}
            aria-current={tab === g.id ? "page" : undefined}
          >
            {g.title}
          </Link>
        ))}
      </div>

      <div className="podium">
        <div className="podium-slot silver">
          <div className="rank-num">02</div>
          <div className="name">{rows[1].name}</div>
          <div className="score">{fmt(rows[1].score)}</div>
          <div className="date">{rows[1].date}</div>
        </div>
        <div className="podium-slot gold">
          <div className="pixel text-[9px] tracking-[0.18em] text-gold">
            CAMPEÓN
          </div>
          <div className="rank-num mt-1 text-[36px]">01</div>
          <div className="name">{rows[0].name}</div>
          <div className="score text-[20px]">{fmt(rows[0].score)}</div>
          <div className="date">{rows[0].date}</div>
        </div>
        <div className="podium-slot bronze">
          <div className="rank-num">03</div>
          <div className="name">{rows[2].name}</div>
          <div className="score">{fmt(rows[2].score)}</div>
          <div className="date">{rows[2].date}</div>
        </div>
      </div>

      <div className="hall-table">
        <div className="th">
          <div>RANGO</div>
          <div>JUGADOR</div>
          <div>PUNTUACIÓN</div>
          <div>FECHA</div>
        </div>
        {rows.map((r, i) => (
          <div
            key={r.name + i}
            className={"tr" + (TOP_CLASS[i] ?? "")}
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
            <div className="pl">{r.name}</div>
            <div className="sc">{fmt(r.score)}</div>
            <div className="dt">{r.date}</div>
          </div>
        ))}
        {user && (
          <>
            <div className="tr you-label">▸ TU MEJOR MARCA EN {game.title}</div>
            <div
              className="tr you"
              style={{ animationDelay: `${rows.length * 50 + 50}ms` }}
            >
              <div className="rk text-yellow">
                #{String(youRank).padStart(2, "0")}
              </div>
              <div className="pl text-yellow">{user.name}</div>
              <div className="sc text-yellow [text-shadow:0_0_6px_rgba(245,255,0,0.5)]">
                {fmt(youScore || 9999)}
              </div>
              <div className="dt">11/05/2026</div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
