/* ============================================================
   Snake PWA — Game Logic (Vanilla JS)

   Configuration constants are at the top so you can easily
   tweak grid size, base speed, colours, etc.
   ============================================================ */

// ──────────────────────────────────────
// 🔧  CONFIGURATION — easy to modify
// ──────────────────────────────────────
const CONFIG = {
  /** Number of cells per row / column */
  GRID_SIZE: 20,

  /** Starting interval in ms (lower = faster) */
  BASE_SPEED: 150,

  /** Minimum interval in ms (speed cap) */
  MIN_SPEED: 60,

  /** How many ms to shave off per food eaten */
  SPEED_STEP: 2,

  /** Snake body colour (CSS colour string) */
  SNAKE_COLOR: '#39ff14',

  /** Snake head accent */
  SNAKE_HEAD_COLOR: '#80ff57',

  /** Food colour */
  FOOD_COLOR: '#ff2d75',

  /** Grid line colour */
  GRID_COLOR: 'rgba(255,255,255,0.03)',

  /** Background of each cell */
  CELL_BG: '#12122a',
};

// ──────────────────────────────────────
// 🎯  DOM References
// ──────────────────────────────────────
const canvas          = document.getElementById('canvas');
const ctx             = canvas.getContext('2d');
const scoreEl         = document.getElementById('score');
const highScoreEl     = document.getElementById('highScore');
const finalScoreEl    = document.getElementById('finalScore');
const newHighLabel    = document.getElementById('newHighLabel');
const startOverlay    = document.getElementById('startOverlay');
const pauseOverlay    = document.getElementById('pauseOverlay');
const gameOverOverlay = document.getElementById('gameOverOverlay');
const startBtn        = document.getElementById('startBtn');
const restartBtn      = document.getElementById('restartBtn');
const resumeBtn       = document.getElementById('resumeBtn');
const pauseBtnMobile  = document.getElementById('pauseBtnMobile');

// ──────────────────────────────────────
// 🏗  Game State
// ──────────────────────────────────────
let snake, direction, nextDirection, food, score, highScore, speed;
let running = false;
let paused  = false;
let loopTimer = null;
let cellSize;          // computed from canvas actual size

// Load persisted high score
highScore = parseInt(localStorage.getItem('snakeHighScore') || '0', 10);
highScoreEl.textContent = highScore;

// ──────────────────────────────────────
// 📐  Canvas Sizing
// ──────────────────────────────────────
function resizeCanvas() {
  // The CSS already constrains the canvas with max-width / aspect-ratio.
  // We set the internal resolution to match, snapped to grid.
  const rect = canvas.getBoundingClientRect();
  const side = Math.floor(rect.width);
  canvas.width  = side;
  canvas.height = side;
  cellSize = side / CONFIG.GRID_SIZE;
}

window.addEventListener('resize', () => {
  resizeCanvas();
  draw(); // redraw at new resolution
});

// ──────────────────────────────────────
// 🎮  Initialise / Reset
// ──────────────────────────────────────
function initGame() {
  const mid = Math.floor(CONFIG.GRID_SIZE / 2);
  snake = [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ];
  direction     = 'right';
  nextDirection = 'right';
  score = 0;
  speed = CONFIG.BASE_SPEED;
  scoreEl.textContent = score;
  placeFood();
}

// ──────────────────────────────────────
// 🍎  Food Placement
// ──────────────────────────────────────
function placeFood() {
  let pos;
  do {
    pos = {
      x: Math.floor(Math.random() * CONFIG.GRID_SIZE),
      y: Math.floor(Math.random() * CONFIG.GRID_SIZE),
    };
  } while (snake.some(s => s.x === pos.x && s.y === pos.y));
  food = pos;
}

// ──────────────────────────────────────
// 🔄  Game Loop
// ──────────────────────────────────────
function startLoop() {
  stopLoop();
  loopTimer = setTimeout(function tick() {
    if (!running || paused) return;
    update();
    draw();
    loopTimer = setTimeout(tick, speed);
  }, speed);
}

function stopLoop() {
  clearTimeout(loopTimer);
  loopTimer = null;
}

// ──────────────────────────────────────
// ⬆  Update
// ──────────────────────────────────────
function update() {
  direction = nextDirection;

  const head = { ...snake[0] };
  switch (direction) {
    case 'up':    head.y--; break;
    case 'down':  head.y++; break;
    case 'left':  head.x--; break;
    case 'right': head.x++; break;
  }

  // Wall collision
  if (head.x < 0 || head.x >= CONFIG.GRID_SIZE ||
      head.y < 0 || head.y >= CONFIG.GRID_SIZE) {
    return gameOver();
  }

  // Self collision
  if (snake.some(s => s.x === head.x && s.y === head.y)) {
    return gameOver();
  }

  snake.unshift(head);

  // Eat food?
  if (head.x === food.x && head.y === food.y) {
    score++;
    scoreEl.textContent = score;
    // Increase speed
    speed = Math.max(CONFIG.MIN_SPEED, CONFIG.BASE_SPEED - score * CONFIG.SPEED_STEP);
    placeFood();
  } else {
    snake.pop();
  }
}

// ──────────────────────────────────────
// 🎨  Draw
// ──────────────────────────────────────
function draw() {
  if (!cellSize) return;

  // Background
  ctx.fillStyle = CONFIG.CELL_BG;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle grid lines
  ctx.strokeStyle = CONFIG.GRID_COLOR;
  ctx.lineWidth = 1;
  for (let i = 1; i < CONFIG.GRID_SIZE; i++) {
    const pos = Math.round(i * cellSize) + 0.5;
    ctx.beginPath(); ctx.moveTo(pos, 0); ctx.lineTo(pos, canvas.height); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, pos); ctx.lineTo(canvas.width, pos); ctx.stroke();
  }

  // Food — pulsing glow
  const pulse = 0.6 + 0.4 * Math.abs(Math.sin(Date.now() / 300));
  const foodX = food.x * cellSize + cellSize / 2;
  const foodY = food.y * cellSize + cellSize / 2;
  const foodR = cellSize * 0.4;

  ctx.save();
  ctx.shadowColor = CONFIG.FOOD_COLOR;
  ctx.shadowBlur = 14 * pulse;
  ctx.fillStyle = CONFIG.FOOD_COLOR;
  ctx.beginPath();
  ctx.arc(foodX, foodY, foodR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Snake
  const pad = 1; // 1px gap between segments
  snake.forEach((seg, i) => {
    const x = seg.x * cellSize + pad;
    const y = seg.y * cellSize + pad;
    const s = cellSize - pad * 2;
    const r = Math.min(s * 0.3, 6);

    if (i === 0) {
      // Head — brighter + glow
      ctx.save();
      ctx.shadowColor = CONFIG.SNAKE_HEAD_COLOR;
      ctx.shadowBlur = 10;
      ctx.fillStyle = CONFIG.SNAKE_HEAD_COLOR;
      roundRect(ctx, x, y, s, s, r);
      ctx.fill();
      ctx.restore();

      // Eyes
      drawEyes(seg, s, x, y);
    } else {
      // Body — gradient fade toward tail
      const t = i / snake.length;
      const alpha = 1 - t * 0.55;
      ctx.fillStyle = hexToRGBA(CONFIG.SNAKE_COLOR, alpha);
      roundRect(ctx, x, y, s, s, r);
      ctx.fill();
    }
  });
}

/** Draw two little eyes on the head facing the current direction */
function drawEyes(head, s, bx, by) {
  const eyeR = Math.max(2, cellSize * 0.1);
  const off  = s * 0.25;
  let e1, e2;

  switch (direction) {
    case 'up':
      e1 = { x: bx + off, y: by + off };
      e2 = { x: bx + s - off, y: by + off };
      break;
    case 'down':
      e1 = { x: bx + off, y: by + s - off };
      e2 = { x: bx + s - off, y: by + s - off };
      break;
    case 'left':
      e1 = { x: bx + off, y: by + off };
      e2 = { x: bx + off, y: by + s - off };
      break;
    case 'right':
    default:
      e1 = { x: bx + s - off, y: by + off };
      e2 = { x: bx + s - off, y: by + s - off };
      break;
  }

  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.arc(e1.x, e1.y, eyeR, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(e2.x, e2.y, eyeR, 0, Math.PI * 2); ctx.fill();
}

// ──────────────────────────────────────
// 🛑  Game Over
// ──────────────────────────────────────
function gameOver() {
  running = false;
  stopLoop();
  finalScoreEl.textContent = score;

  if (score > highScore) {
    highScore = score;
    localStorage.setItem('snakeHighScore', highScore);
    highScoreEl.textContent = highScore;
    newHighLabel.classList.remove('hidden');
  } else {
    newHighLabel.classList.add('hidden');
  }

  gameOverOverlay.classList.remove('hidden');
}

// ──────────────────────────────────────
// ⏯  Pause / Resume
// ──────────────────────────────────────
function togglePause() {
  if (!running) return;
  paused = !paused;
  if (paused) {
    stopLoop();
    pauseOverlay.classList.remove('hidden');
  } else {
    pauseOverlay.classList.add('hidden');
    startLoop();
  }
}

// ──────────────────────────────────────
// ⌨  Keyboard Controls
// ──────────────────────────────────────
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

function setDirection(dir) {
  if (OPPOSITE[dir] !== direction) {
    nextDirection = dir;
  }
}

document.addEventListener('keydown', (e) => {
  switch (e.key) {
    case 'ArrowUp':    case 'w': case 'W': e.preventDefault(); setDirection('up');    break;
    case 'ArrowDown':  case 's': case 'S': e.preventDefault(); setDirection('down');  break;
    case 'ArrowLeft':  case 'a': case 'A': e.preventDefault(); setDirection('left');  break;
    case 'ArrowRight': case 'd': case 'D': e.preventDefault(); setDirection('right'); break;
    case ' ':
      e.preventDefault();
      if (running) togglePause();
      break;
    case 'Escape':
      e.preventDefault();
      if (running && !paused) togglePause();
      break;
  }
});

// ──────────────────────────────────────
// 👆  Swipe Controls (mobile)
// ──────────────────────────────────────
let touchStartX = 0, touchStartY = 0;

canvas.addEventListener('touchstart', (e) => {
  const t = e.touches[0];
  touchStartX = t.clientX;
  touchStartY = t.clientY;
}, { passive: true });

canvas.addEventListener('touchend', (e) => {
  const t = e.changedTouches[0];
  const dx = t.clientX - touchStartX;
  const dy = t.clientY - touchStartY;
  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);

  if (Math.max(absDx, absDy) < 20) return; // ignore taps

  if (absDx > absDy) {
    setDirection(dx > 0 ? 'right' : 'left');
  } else {
    setDirection(dy > 0 ? 'down' : 'up');
  }
}, { passive: true });

// ──────────────────────────────────────
// 🕹  D-Pad Buttons
// ──────────────────────────────────────
document.querySelectorAll('.dpad-btn[data-dir]').forEach(btn => {
  btn.addEventListener('click', () => {
    setDirection(btn.dataset.dir);
  });
});

// ──────────────────────────────────────
// 🔘  UI Buttons
// ──────────────────────────────────────
startBtn.addEventListener('click', () => {
  startOverlay.classList.add('hidden');
  resizeCanvas();
  initGame();
  running = true;
  paused  = false;
  draw();
  startLoop();
});

restartBtn.addEventListener('click', () => {
  gameOverOverlay.classList.add('hidden');
  initGame();
  running = true;
  paused  = false;
  draw();
  startLoop();
});

resumeBtn.addEventListener('click', togglePause);
pauseBtnMobile.addEventListener('click', togglePause);

// Tap on pause overlay also resumes
pauseOverlay.addEventListener('click', (e) => {
  if (e.target === pauseOverlay) togglePause();
});

// ──────────────────────────────────────
// 🔧  Utility Helpers
// ──────────────────────────────────────

/** Draw a rounded rectangle path and fill */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** Convert "#rrggbb" to "rgba(r,g,b,a)" */
function hexToRGBA(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// ──────────────────────────────────────
// 📦  Service Worker Registration
// ──────────────────────────────────────
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js')
      .then(reg => console.log('SW registered:', reg.scope))
      .catch(err => console.warn('SW registration failed:', err));
  });
}

// ──────────────────────────────────────
// 🚀  Initial Setup
// ──────────────────────────────────────
resizeCanvas();
initGame();
draw();
