"use client";

import Link from "next/link";
import { useState } from "react";
import { uploadScore, type UploadResult } from "@/app/data/leaderboard";
import { GUEST_NAME, saveScore } from "@/app/data/storage";

type Status = "idle" | "saving" | "failed" | UploadResult;

type Props = {
  gameId: string;
  playable?: boolean;
  score: number;
  name: string;
  onNameChange: (name: string) => void;
  onRestart: () => void;
};

export default function GameOverModal({ gameId, playable, score, name, onNameChange, onRestart }: Props) {
  const [status, setStatus] = useState<Status>("idle");

  const save = async () => {
    const entry = { game: gameId, score, name: name.trim() || GUEST_NAME };

    // Games without a real implementation are only saved in this browser
    if (!playable) {
      setStatus(saveScore(entry) ? "saved" : "failed");
      return;
    }

    setStatus("saving");
    const online = { ...entry, id: crypto.randomUUID() };
    const stored = saveScore({ ...online, pending: true });
    const result = await uploadScore({ ...online, at: Date.now() });
    setStatus(result === "offline" && !stored ? "failed" : result);
  };

  return (
    <div className="modal-bd">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="game-over-title">
        <h2 id="game-over-title">FIN DEL JUEGO</h2>
        <div className="final-label">PUNTUACIÓN FINAL</div>
        <div className="final">{score.toLocaleString("es-ES")}</div>
        {status === "saved" ? (
          <div className="toast-saved">▸ PUNTUACIÓN GUARDADA_</div>
        ) : status === "offline" ? (
          <div className="toast-pending" role="status">
            Guardada en este equipo. Se subirá al recuperar la conexión.
          </div>
        ) : (
          <div className="input-row">
            <input
              value={name}
              onChange={(e) => onNameChange(e.target.value.toUpperCase().slice(0, 10))}
              placeholder="TUS INICIALES"
              aria-label="Tus iniciales"
            />
            <button className="btn yellow" onClick={save} disabled={status === "saving"}>
              {status === "saving" ? "GUARDANDO…" : "GUARDAR PUNTUACIÓN"}
            </button>
          </div>
        )}
        {status === "rejected" && (
          <div role="alert" style={{ color: "var(--magenta)", fontSize: 12 }}>
            El servidor rechazó la puntuación.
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
