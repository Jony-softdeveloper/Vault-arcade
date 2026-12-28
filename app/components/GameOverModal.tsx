"use client";

import Link from "next/link";
import { useState } from "react";
import { GUEST_NAME, saveScore } from "@/app/data/storage";

type Props = {
  gameId: string;
  score: number;
  name: string;
  onNameChange: (name: string) => void;
  onRestart: () => void;
};

export default function GameOverModal({ gameId, score, name, onNameChange, onRestart }: Props) {
  const [status, setStatus] = useState<"idle" | "saved" | "failed">("idle");

  const save = () => {
    const ok = saveScore({ game: gameId, score, name: name || GUEST_NAME });
    setStatus(ok ? "saved" : "failed");
  };

  return (
    <div className="modal-bd">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="game-over-title">
        <h2 id="game-over-title">FIN DEL JUEGO</h2>
        <div className="final-label">PUNTUACIÓN FINAL</div>
        <div className="final">{score.toLocaleString("es-ES")}</div>
        {status === "saved" ? (
          <div className="toast-saved">▸ PUNTUACIÓN GUARDADA_</div>
        ) : (
          <div className="input-row">
            <input
              value={name}
              onChange={(e) => onNameChange(e.target.value.toUpperCase().slice(0, 10))}
              placeholder="TUS INICIALES"
              aria-label="Tus iniciales"
            />
            <button className="btn yellow" onClick={save}>GUARDAR PUNTUACIÓN</button>
          </div>
        )}
        {status === "failed" && (
          <div role="alert" style={{ color: "var(--magenta)", fontSize: 12 }}>
            No se pudo guardar: el navegador bloquea el almacenamiento.
          </div>
        )}
        <div className="actions">
          <button className="btn" onClick={onRestart}>JUGAR DE NUEVO</button>
          <Link href="/gallery" className="btn magenta">VOLVER AL VAULT</Link>
        </div>
      </div>
    </div>
  );
}
