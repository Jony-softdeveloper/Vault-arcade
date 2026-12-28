const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const levelSelect = document.getElementById('level-select');

const BACKGROUND_COLOR = '#10102a';
// Cap the frame delta so a stalled tab cannot make objects jump through others
const MAX_DELTA = 1 / 30;
// Angles are measured from the vertical axis
const MAX_BOUNCE_ANGLE = Math.PI / 3;
const LAUNCH_ANGLE = Math.PI / 6;

// One color per row, top to bottom; repeats on taller walls
const ROW_COLORS = ['red', 'yellow', 'green', 'cyan', 'magenta', 'hotpink'];
const COLUMNS = 10;
const BLOCK_WIDTH = 64;
const BLOCK_HEIGHT = 24;
const WALL_TOP = 60;
const BLOCK_POINTS = 10;
const START_LIVES = 3;
const LIFE_BONUS_LEVELS = [3, 5];
const JUMP_OFFER_STEP = 1000;
const MULTIBALL_STEP = 100;
const MULTIBALL_FIRST_LEVEL = 3;
const PADDLE_START_X = 319;
const TEXT_COLOR = '#fff';
const HIGH_SCORE_KEY = 'arkanoid:highscore:v1';
const MUTED_KEY = 'arkanoid:muted:v1';
const UNLOCKED_KEY = 'arkanoid:unlocked:v1';

// Storage may be unavailable: the game keeps working without saving
function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Ignored on purpose
  }
}

function loadHighScore() {
  return Number(readStorage(HIGH_SCORE_KEY)) || 0;
}

function loadMuted() {
  return readStorage(MUTED_KEY) === '1';
}

function loadUnlockedLevel() {
  const level = Math.trunc(Number(readStorage(UNLOCKED_KEY))) || 1;
  return Math.max(1, Math.min(level, LEVELS.length));
}

function createBlocks({ rows }) {
  const wallLeft = (canvas.width - COLUMNS * BLOCK_WIDTH) / 2;
  return rows.flatMap((pattern, row) =>
    [...pattern].flatMap((cell, column) => {
      if (cell !== 'X') return [];
      return {
        x: wallLeft + column * BLOCK_WIDTH,
        y: WALL_TOP + row * BLOCK_HEIGHT,
        w: BLOCK_WIDTH,
        h: BLOCK_HEIGHT,
        color: ROW_COLORS[row % ROW_COLORS.length],
        alive: true,
      };
    }),
  );
}

function createBall(speed) {
  return { x: 392, y: 544, size: 16, vx: 0, vy: 0, speed };
}

const state = {
  phase: 'ready',
  score: 0,
  highScore: loadHighScore(),
  lives: START_LIVES,
  level: 1,
  unlockedLevel: loadUnlockedLevel(),
  lifeBonusLevels: new Set(), // levels that already granted a life in this game
  nextJumpAt: JUMP_OFFER_STEP, // compared against score
  levelScore: 0, // points earned in the current level
  nextMultiballAt: MULTIBALL_STEP, // compared against levelScore
  paddle: { x: PADDLE_START_X, y: 560, w: 162, h: 14, speed: 500 },
  balls: [createBall(LEVELS[0].speed)],
  blocks: createBlocks(LEVELS[0]),
  explosions: [],
  muted: loadMuted(),
};

const keys = { ArrowLeft: false, ArrowRight: false };

let lastTime = 0;

// One-shot actions: holding the key does not repeat them
const COMMANDS = {
  Space: pressSpace,
  KeyP: togglePause,
  Escape: togglePause,
  KeyM: toggleMute,
  KeyS: () => answerJumpOffer(true),
  KeyN: () => answerJumpOffer(false),
};

window.addEventListener('keydown', (event) => {
  const isMovementKey = event.code in keys;
  // Stop the page from scrolling
  if (isMovementKey || event.code === 'Space') event.preventDefault();
  if (isMovementKey) keys[event.code] = true;
  else if (!event.repeat) COMMANDS[event.code]?.();
});

window.addEventListener('keyup', (event) => {
  if (event.code in keys) keys[event.code] = false;
});

// Forget held keys when the window loses focus (keyup never arrives) and pause
window.addEventListener('blur', () => {
  for (const code in keys) keys[code] = false;
  if (state.phase === 'playing') togglePause();
});

function updatePaddle(dt) {
  const { paddle } = state;
  const direction = keys.ArrowRight - keys.ArrowLeft;
  const x = paddle.x + direction * paddle.speed * dt;
  paddle.x = Math.max(0, Math.min(x, canvas.width - paddle.w));
}

function setBallDirection(ball, angle) {
  ball.vx = ball.speed * Math.sin(angle);
  ball.vy = -ball.speed * Math.cos(angle);
}

function launchBall() {
  state.phase = 'playing';
  setBallDirection(state.balls[0], LAUNCH_ANGLE);
}

// Only unlocked levels are listed
function renderLevelSelect() {
  const options = Array.from(
    { length: state.unlockedLevel },
    (_, index) => new Option(index + 1, index + 1),
  );
  levelSelect.replaceChildren(...options);
  levelSelect.value = state.level;
}

// Reaching a level unlocks it for good
function unlockLevel(level) {
  if (level <= state.unlockedLevel) return;
  state.unlockedLevel = level;
  writeStorage(UNLOCKED_KEY, level);
}

// One extra life per bonus level and game, however the level is reached
function grantLifeBonus(level) {
  if (!LIFE_BONUS_LEVELS.includes(level) || state.lifeBonusLevels.has(level)) return;
  state.lifeBonusLevels.add(level);
  state.lives += 1;
}

// Levels are numbered from 1; score and lives are kept
function loadLevel(level) {
  const config = LEVELS[level - 1];
  state.phase = 'ready';
  state.level = level;
  state.blocks = createBlocks(config);
  state.explosions = [];
  state.levelScore = 0;
  state.nextMultiballAt = MULTIBALL_STEP;
  serveBall();
  grantLifeBonus(level);
  unlockLevel(level);
  renderLevelSelect();
}

function resetGame(level = 1) {
  state.score = 0;
  state.lives = START_LIVES;
  state.lifeBonusLevels.clear();
  state.nextJumpAt = JUMP_OFFER_STEP;
  state.paddle.x = PADDLE_START_X;
  loadLevel(level);
}

function selectLevel() {
  const level = Number(levelSelect.value);
  if (isGameOver()) resetGame(level);
  else loadLevel(level);
  // Give the keyboard back to the game
  levelSelect.blur();
}

function pauseForLevelSelect() {
  if (state.phase === 'playing') togglePause();
}

// With nothing selected, picking any level (even the current one) fires `change`
function endGame(phase) {
  state.phase = phase;
  levelSelect.selectedIndex = -1;
}

function isGameOver() {
  return state.phase === 'won' || state.phase === 'lost';
}

function pressSpace() {
  if (state.phase === 'ready') launchBall();
  else if (state.phase === 'levelClear') loadLevel(state.level + 1);
  else if (isGameOver()) resetGame();
}

function togglePause() {
  if (state.phase === 'playing') state.phase = 'paused';
  else if (state.phase === 'paused') state.phase = 'playing';
}

// Each threshold is consumed once; there is no limit of balls in play
function checkMultiball() {
  if (state.levelScore < state.nextMultiballAt) return;
  state.nextMultiballAt += MULTIBALL_STEP;
  if (state.level < MULTIBALL_FIRST_LEVEL) return;

  const ball = createBallOnPaddle();
  setBallDirection(ball, LAUNCH_ANGLE);
  state.balls.push(ball);
}

// Each threshold is consumed once, even when no offer is shown
function checkJumpOffer() {
  if (state.score < state.nextJumpAt) return;
  state.nextJumpAt += JUMP_OFFER_STEP;
  // A cleared wall wins over the offer
  if (state.level < LEVELS.length && !isWallCleared()) state.phase = 'jumpOffer';
}

function answerJumpOffer(accepted) {
  if (state.phase !== 'jumpOffer') return;
  if (accepted) loadLevel(state.level + 1);
  else state.phase = 'playing';
}

function toggleMute() {
  state.muted = !state.muted;
  writeStorage(MUTED_KEY, state.muted ? '1' : '0');
}

function loseLife() {
  state.lives -= 1;
  if (state.lives > 0) {
    state.phase = 'ready';
    serveBall();
  } else {
    endGame('lost');
  }
}

// At the current level speed
function createBallOnPaddle() {
  const ball = createBall(LEVELS[state.level - 1].speed);
  stickBallToPaddle(ball);
  return ball;
}

function serveBall() {
  state.balls = [createBallOnPaddle()];
}

function stickBallToPaddle(ball) {
  const { paddle } = state;
  ball.x = paddle.x + (paddle.w - ball.size) / 2;
  ball.y = paddle.y - ball.size;
  ball.vx = 0;
  ball.vy = 0;
}

function bounceOnWalls(ball) {
  const maxX = canvas.width - ball.size;
  if (ball.x < 0) {
    ball.x = 0;
    ball.vx = Math.abs(ball.vx);
    playSound('bounce');
  } else if (ball.x > maxX) {
    ball.x = maxX;
    ball.vx = -Math.abs(ball.vx);
    playSound('bounce');
  }
  if (ball.y < 0) {
    ball.y = 0;
    ball.vy = Math.abs(ball.vy);
    playSound('bounce');
  }
}

function bounceOnPaddle(ball, previousBottom) {
  const { paddle } = state;
  const crossedTop = previousBottom <= paddle.y && ball.y + ball.size >= paddle.y;
  const overlapsX = ball.x + ball.size > paddle.x && ball.x < paddle.x + paddle.w;
  if (!crossedTop || !overlapsX) return;

  // -1 at the left edge, 0 at the center, 1 at the right edge
  const distance = ball.x + ball.size / 2 - (paddle.x + paddle.w / 2);
  const offset = distance / ((paddle.w + ball.size) / 2);
  ball.y = paddle.y - ball.size;
  setBallDirection(ball, offset * MAX_BOUNCE_ANGLE);
  playSound('bounce');
}

function overlapLength(start, size, otherStart, otherSize) {
  return Math.min(start + size, otherStart + otherSize) - Math.max(start, otherStart);
}

function overlapArea(ball, block) {
  const width = overlapLength(ball.x, ball.size, block.x, block.w);
  const height = overlapLength(ball.y, ball.size, block.y, block.h);
  return width > 0 && height > 0 ? width * height : 0;
}

// Only one block breaks per frame: the one the ball overlaps the most
function findHitBlock(ball) {
  let hit = null;
  let hitArea = 0;
  for (const block of state.blocks) {
    if (!block.alive) continue;
    const area = overlapArea(ball, block);
    if (area > hitArea) {
      hit = block;
      hitArea = area;
    }
  }
  return hit;
}

function bounceOnBlocks(ball, previousX, previousY) {
  const block = findHitBlock(ball);
  if (!block) return;

  // The axis already overlapping before the move tells which face was hit
  const cameVertically = overlapLength(previousX, ball.size, block.x, block.w) > 0;
  const cameHorizontally = overlapLength(previousY, ball.size, block.y, block.h) > 0;
  if (!cameHorizontally) ball.vy = -ball.vy;
  if (!cameVertically) ball.vx = -ball.vx;
  ball.x = previousX;
  ball.y = previousY;

  breakBlock(block);
}

function breakBlock(block) {
  block.alive = false;
  playSound('break');
  const { x, y, w, h, color } = block;
  state.explosions.push({ x, y, w, h, color, elapsed: 0 });
  addPoints(BLOCK_POINTS);
  checkMultiball();
  checkJumpOffer();
}

function addPoints(points) {
  state.score += points;
  state.levelScore += points;
  if (state.score <= state.highScore) return;
  state.highScore = state.score;
  writeStorage(HIGH_SCORE_KEY, state.highScore);
}

function isWallCleared() {
  return state.blocks.every((block) => !block.alive);
}

function updateBall(ball, dt) {
  const previousX = ball.x;
  const previousY = ball.y;
  const previousBottom = ball.y + ball.size;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  bounceOnWalls(ball);
  bounceOnBlocks(ball, previousX, previousY);
  bounceOnPaddle(ball, previousBottom);
}

function updateBalls(dt) {
  if (state.phase === 'ready') {
    stickBallToPaddle(state.balls[0]);
    return;
  }

  for (const ball of state.balls) {
    // A jump offer raised by an earlier ball stops the rest
    if (state.phase !== 'playing') break;
    updateBall(ball, dt);
  }

  // A life is lost only when the last ball falls
  state.balls = state.balls.filter((ball) => ball.y <= canvas.height);
  if (state.balls.length === 0) loseLife();
}

// elapsed is in milliseconds, dt in seconds
function updateExplosions(dt) {
  for (const explosion of state.explosions) explosion.elapsed += dt * 1000;
  state.explosions = state.explosions.filter(({ elapsed }) => elapsed < EXPLOSION_DURATION);
}

function update(dt) {
  const isStopped = ['paused', 'levelClear', 'jumpOffer'].includes(state.phase);
  if (isStopped || isGameOver()) return;
  updateExplosions(dt);
  updatePaddle(dt);
  // With no blocks left the ball stays still until the last explosion ends
  if (!isWallCleared()) updateBalls(dt);
  else if (state.explosions.length === 0) {
    if (state.level < LEVELS.length) state.phase = 'levelClear';
    else endGame('won');
  }
}

function drawText(text, x, y, size, align = 'center') {
  ctx.fillStyle = TEXT_COLOR;
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function drawHud() {
  drawText(`Puntos: ${state.score}`, 20, 30, 20, 'left');
  drawText(`Récord: ${state.highScore}`, canvas.width / 2, 30, 20);
  drawText(`Nivel: ${state.level}`, canvas.width * 0.72, 30, 20);
  drawText(`Vidas: ${state.lives}`, canvas.width - 20, 30, 20, 'right');
}

function drawMessage(title, hint) {
  const centerX = canvas.width / 2;
  drawText(title, centerX, 340, 48);
  drawText(hint, centerX, 390, 20);
}

function drawScreen() {
  if (state.phase === 'ready') {
    // No points and all lives left: this is the start screen
    const isStart = state.score === 0 && state.lives === START_LIVES;
    drawMessage(isStart ? 'ARKANOID' : '', 'Pulsa Espacio para lanzar');
  } else if (state.phase === 'levelClear') {
    drawMessage(`Nivel ${state.level} completado`, 'Pulsa Espacio para continuar');
  } else if (state.phase === 'jumpOffer') {
    drawMessage(`¿Saltar al nivel ${state.level + 1}?`, 'S: saltar · N: continuar');
  } else if (state.phase === 'paused') {
    drawMessage('PAUSA', 'Pulsa P o Esc para continuar');
  } else if (state.phase === 'won') {
    drawMessage('¡VICTORIA!', 'Pulsa Espacio para reiniciar');
  } else if (state.phase === 'lost') {
    drawMessage('DERROTA', 'Pulsa Espacio para reiniciar');
  }
}

function drawExplosions() {
  for (const { x, y, w, h, color, elapsed } of state.explosions) {
    const frames = EXPLOSION_FRAMES[color];
    const index = Math.floor((elapsed / EXPLOSION_DURATION) * frames.length);
    drawFrame(ctx, frames[index], x, y, w, h);
  }
}

function draw() {
  ctx.fillStyle = BACKGROUND_COLOR;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const { paddle, balls, blocks } = state;
  for (const block of blocks) {
    if (block.alive) drawSprite(ctx, `block_${block.color}`, block.x, block.y, block.w, block.h);
  }
  drawExplosions();
  drawSprite(ctx, 'paddle', paddle.x, paddle.y, paddle.w, paddle.h);
  for (const { x, y, size } of balls) drawSprite(ctx, 'ball', x, y, size, size);

  drawHud();
  drawScreen();
}

function loop(time) {
  const dt = Math.min((time - lastTime) / 1000, MAX_DELTA);
  lastTime = time;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

levelSelect.addEventListener('change', selectLevel);
// `mousedown` covers reopening the list while it still has focus
levelSelect.addEventListener('focus', pauseForLevelSelect);
levelSelect.addEventListener('mousedown', pauseForLevelSelect);
renderLevelSelect();

loadSpritesheet(() => {
  requestAnimationFrame((time) => {
    lastTime = time;
    loop(time);
  });
});
