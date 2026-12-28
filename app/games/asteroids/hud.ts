// Canvas overlay: score, lives, power-up timers, nova ring and game over screen.

import { H, POWERUP_TYPES, W, type PowerUpType } from "./entities";

export type HudState = {
  score: number;
  lives: number;
  level: number;
  novaBombs: number;
  activePowerups: Partial<Record<PowerUpType, number>>; // remaining seconds
};

function drawLifeIcon(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 1.2;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-6, -5);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, 5);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawPowerupTimers(ctx: CanvasRenderingContext2D, activePowerups: HudState["activePowerups"]) {
  const BAR_W = 120;
  let y = 46;
  ctx.textAlign = "center";
  for (const type of Object.keys(activePowerups) as PowerUpType[]) {
    const remaining = activePowerups[type]!;
    const { label, color, duration = remaining } = POWERUP_TYPES[type];
    ctx.fillStyle = color;
    ctx.fillText(`${label} ${remaining.toFixed(1)}s`, W / 2, y);
    ctx.fillRect((W - BAR_W) / 2, y + 6, BAR_W * (remaining / duration), 4);
    y += 28;
  }
}

export function drawHud(ctx: CanvasRenderingContext2D, hud: HudState) {
  ctx.fillStyle = "#fff";
  ctx.font = "15px monospace";

  ctx.textAlign = "left";
  ctx.fillText(`SCORE  ${hud.score}`, 14, 26);

  ctx.textAlign = "center";
  ctx.fillText(`NIVEL ${hud.level}`, W / 2, 26);

  for (let i = 0; i < hud.lives; i++) drawLifeIcon(ctx, W - 16 - i * 22, 18);

  if (hud.novaBombs > 0) {
    ctx.textAlign = "left";
    ctx.fillStyle = POWERUP_TYPES.nova.color;
    ctx.fillText(`${POWERUP_TYPES.nova.label} [B]`, 14, 46);
  }

  drawPowerupTimers(ctx, hud.activePowerups);
}

// progress goes from 0 (detonation) to 1 (ring gone).
export function drawNovaRing(ctx: CanvasRenderingContext2D, x: number, y: number, progress: number) {
  ctx.save();
  ctx.globalAlpha = 1 - progress;
  ctx.strokeStyle = POWERUP_TYPES.nova.color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, progress * Math.hypot(W, H), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawGameOver(ctx: CanvasRenderingContext2D, score: number) {
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.font = "bold 46px monospace";
  ctx.fillText("GAME OVER", W / 2, H / 2 - 18);
  ctx.font = "18px monospace";
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.fillText(`PUNTAJE: ${score}`, W / 2, H / 2 + 22);
}
