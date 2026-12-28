// Ported from references/started-games/asteroids/game.js

import {
  Asteroid,
  Bullet,
  H,
  Particle,
  POINTS,
  PowerUp,
  POWERUP_TYPES,
  Ship,
  W,
  dist,
  rand,
  type Keys,
  type PowerUpType,
} from "./entities";

export type GameStats = { score: number; lives: number; level: number };

export type GameCallbacks = {
  onStats: (stats: GameStats) => void; // only when a value changes
  onGameOver: (score: number) => void; // once per run
};

export type GameHandle = {
  pause(): void;
  resume(): void;
  end(): void; // ends the run now
  restart(): void;
  destroy(): void; // stops the loop and removes listeners
};

const NOVA_FLASH_TIME = 0.4;
const GAME_OVER_DELAY = 1.5; // seconds the canvas shows GAME OVER before reporting
const GAME_KEYS = ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

export function createAsteroidsGame(
  canvas: HTMLCanvasElement,
  callbacks: GameCallbacks,
): GameHandle {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D context not available");
  const ctx: CanvasRenderingContext2D = context;
  canvas.width = W;
  canvas.height = H;

  // ── State ──────────────────────────────────────────────────────────────────
  const ship = new Ship();
  let bullets: Bullet[] = [];
  let asteroids: Asteroid[] = [];
  let particles: Particle[] = [];
  let powerups: PowerUp[] = [];
  let activePowerups: Partial<Record<PowerUpType, number>> = {}; // remaining seconds
  let lastDropLevel: Partial<Record<PowerUpType, number>> = {};
  let score = 0;
  let lives = 3;
  let level = 1;
  let state: "playing" | "dead" | "gameover" = "playing";
  let deadTimer = 0;
  let novaBombs = 0;
  let novaFlash = 0;
  let novaX = 0;
  let novaY = 0;

  let paused = false;
  let gameOverTimer = 0;
  let reported = false;
  let lastStats: GameStats | null = null;

  // ── Input ──────────────────────────────────────────────────────────────────
  let keys: Keys = {};
  let justPressed: Keys = {};

  const isPlaying = () => !paused && state !== "gameover";

  function clearInput() {
    keys = {};
    justPressed = {};
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!isPlaying()) return; // leave the keyboard to the rest of the page
    justPressed[e.code] = !keys[e.code];
    keys[e.code] = true;
    if (GAME_KEYS.includes(e.code)) e.preventDefault();
  }

  function onKeyUp(e: KeyboardEvent) {
    keys[e.code] = false;
  }

  function pressed(code: string) {
    const value = justPressed[code];
    justPressed[code] = false;
    return value;
  }

  // ── Rules ──────────────────────────────────────────────────────────────────
  function spawnAsteroids(count: number) {
    const SAFE_DIST = 130;
    for (let i = 0; i < count; i++) {
      let x: number;
      let y: number;
      do {
        x = rand(0, W);
        y = rand(0, H);
      } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
      asteroids.push(new Asteroid(x, y, 3));
    }
  }

  function resetPowerups() {
    powerups = [];
    activePowerups = {};
    novaFlash = 0;
  }

  function initGame() {
    ship.reset();
    bullets = [];
    asteroids = [];
    particles = [];
    score = 0;
    lives = 3;
    level = 1;
    state = "playing";
    resetPowerups();
    lastDropLevel = {};
    novaBombs = 0;
    paused = false;
    gameOverTimer = 0;
    reported = false;
    clearInput();
    spawnAsteroids(4);
  }

  function nextLevel() {
    level++;
    bullets = [];
    particles = [];
    resetPowerups();
    ship.reset();
    spawnAsteroids(3 + level);
  }

  function explode(x: number, y: number, count = 8) {
    for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
  }

  function killShip() {
    explode(ship.x, ship.y, 14);
    ship.dead = true;
    lives--;
    // Active effects are lost; uncollected pickups may drop again this level
    powerups.forEach((p) => delete lastDropLevel[p.type]);
    powerups = [];
    activePowerups = {};
    if (lives <= 0) {
      state = "gameover";
    } else {
      state = "dead";
      deadTimer = 2;
    }
  }

  function canDrop(type: PowerUpType) {
    const def = POWERUP_TYPES[type];
    if (def.stored && novaBombs > 0) return false;
    const last = lastDropLevel[type];
    return last === undefined || level - last >= def.everyLevels;
  }

  // Random drop; types with canStillQualify are forced on the last possible source.
  function maybeDropPowerup(source: Asteroid, newAsteroids: Asteroid[]) {
    for (const type of Object.keys(POWERUP_TYPES) as PowerUpType[]) {
      const def = POWERUP_TYPES[type];
      if (!def.dropsFrom(source) || !canDrop(type)) continue;
      const lastChance =
        def.canStillQualify &&
        !asteroids.concat(newAsteroids).some((a) => !a.dead && def.canStillQualify!(a));
      if (lastChance || Math.random() < def.chance) {
        powerups.push(new PowerUp(source.x, source.y, type));
        lastDropLevel[type] = level;
      }
    }
  }

  function detonateNova() {
    if (novaBombs <= 0) return;
    novaBombs--;
    for (const a of asteroids) {
      score += POINTS[a.size];
      explode(a.x, a.y, a.size * 5);
    }
    asteroids = [];
    novaFlash = NOVA_FLASH_TIME;
    novaX = ship.x;
    novaY = ship.y;
  }

  function updatePowerups(dt: number) {
    for (const type of Object.keys(activePowerups) as PowerUpType[]) {
      activePowerups[type]! -= dt;
      if (activePowerups[type]! <= 0) delete activePowerups[type];
    }

    powerups.forEach((p) => p.update(dt));
    for (const p of powerups) {
      if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
        p.dead = true;
        const def = POWERUP_TYPES[p.type];
        if (def.stored) novaBombs = 1;
        else activePowerups[p.type] = def.duration;
        explode(p.x, p.y, 8);
      }
    }
    powerups = powerups.filter((p) => !p.dead);
  }

  // ── Update ─────────────────────────────────────────────────────────────────
  function updateParticles(dt: number) {
    particles.forEach((p) => p.update(dt));
    particles = particles.filter((p) => !p.dead);
  }

  function update(dt: number) {
    if (novaFlash > 0) novaFlash -= dt;

    if (state === "gameover") {
      updateParticles(dt);
      gameOverTimer += dt;
      if (gameOverTimer >= GAME_OVER_DELAY) reportGameOver();
      return;
    }

    if (state === "dead") {
      deadTimer -= dt;
      pressed("KeyB");
      updateParticles(dt);
      asteroids.forEach((a) => a.update(dt));
      if (deadTimer <= 0) {
        state = "playing";
        ship.reset();
      }
      return;
    }

    if (pressed("KeyB")) detonateNova();

    if (pressed("Space")) {
      bullets.push(...ship.tryShoot((activePowerups.triple ?? 0) > 0));
    }

    ship.update(dt, keys);
    bullets.forEach((b) => b.update(dt));
    asteroids.forEach((a) => a.update(dt));
    updateParticles(dt);

    bullets = bullets.filter((b) => !b.dead);
    updatePowerups(dt);

    // Bullet vs asteroid
    const newAsteroids: Asteroid[] = [];
    for (const b of bullets) {
      for (const a of asteroids) {
        if (!a.dead && !b.dead && dist(b, a) < a.radius) {
          b.dead = true;
          a.dead = true;
          score += POINTS[a.size];
          explode(a.x, a.y, a.size * 5);
          newAsteroids.push(...a.split());
          maybeDropPowerup(a, newAsteroids);
        }
      }
    }
    asteroids = asteroids.filter((a) => !a.dead).concat(newAsteroids);
    bullets = bullets.filter((b) => !b.dead);

    // Ship vs asteroid
    if (ship.invincible <= 0) {
      for (const a of asteroids) {
        if (dist(ship, a) < ship.radius + a.radius * 0.82) {
          killShip();
          break;
        }
      }
    }

    // Level cleared
    if (asteroids.length === 0) nextLevel();
  }

  // ── Draw ───────────────────────────────────────────────────────────────────
  function drawLifeIcon(x: number, y: number) {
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

  function drawPowerupTimers() {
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

  function drawHUD() {
    ctx.fillStyle = "#fff";
    ctx.font = "15px monospace";

    ctx.textAlign = "left";
    ctx.fillText(`SCORE  ${score}`, 14, 26);

    ctx.textAlign = "center";
    ctx.fillText(`NIVEL ${level}`, W / 2, 26);

    for (let i = 0; i < lives; i++) drawLifeIcon(W - 16 - i * 22, 18);

    if (novaBombs > 0) {
      ctx.textAlign = "left";
      ctx.fillStyle = POWERUP_TYPES.nova.color;
      ctx.fillText(`${POWERUP_TYPES.nova.label} [B]`, 14, 46);
    }

    drawPowerupTimers();
  }

  function drawNovaFlash() {
    if (novaFlash <= 0) return;
    const t = 1 - novaFlash / NOVA_FLASH_TIME;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = POWERUP_TYPES.nova.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(novaX, novaY, t * Math.hypot(W, H), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawGameOver() {
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.font = "bold 46px monospace";
    ctx.fillText("GAME OVER", W / 2, H / 2 - 18);
    ctx.font = "18px monospace";
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillText(`PUNTAJE: ${score}`, W / 2, H / 2 + 22);
  }

  function draw() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);

    particles.forEach((p) => p.draw(ctx));
    asteroids.forEach((a) => a.draw(ctx));
    bullets.forEach((b) => b.draw(ctx));
    powerups.forEach((p) => p.draw(ctx));
    ship.draw(ctx);
    drawNovaFlash();

    drawHUD();

    if (state === "gameover") drawGameOver();
  }

  // ── React bridge ───────────────────────────────────────────────────────────
  function emitStats() {
    if (lastStats?.score === score && lastStats.lives === lives && lastStats.level === level) return;
    lastStats = { score, lives, level };
    callbacks.onStats(lastStats);
  }

  function reportGameOver() {
    if (reported) return;
    reported = true;
    callbacks.onGameOver(score);
  }

  // ── Main loop ──────────────────────────────────────────────────────────────
  let lastTime: number | null = null;
  let frame = 0;

  function loop(ts: number) {
    const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
    lastTime = ts;
    if (!paused) {
      update(dt);
      emitStats();
    }
    draw();
    frame = requestAnimationFrame(loop);
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  initGame();
  emitStats();
  frame = requestAnimationFrame(loop);

  return {
    pause() {
      paused = true;
      clearInput();
    },
    resume() {
      paused = false;
    },
    end() {
      state = "gameover";
      clearInput();
      reportGameOver();
    },
    restart() {
      initGame();
      emitStats();
    },
    destroy() {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    },
  };
}
