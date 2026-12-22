import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { sfx } from '../../lib/audio';

interface BubbleGalaxyProps {
  onGameEnd: (result: { score: number; coinsEarned: number; won: boolean }) => void;
}

const COLORS = ['#3B82F6', '#A855F7', '#22C55E', '#F59E0B', '#EF4444'];
const COLS = 9;
const MAX_ROWS = 11;
const RADIUS = 22;
const CANVAS_W = 440;
const CANVAS_H = 540;
const ROW_H = Math.round(RADIUS * 1.75);
const START_X = 36;
const START_Y = 34;

type Cell = number | null;

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
}

function getBubblePos(row: number, col: number) {
  const offset = row % 2 === 1 ? RADIUS : 0;
  return {
    x: START_X + col * (RADIUS * 2) + offset,
    y: START_Y + row * ROW_H,
  };
}

function createInitialGrid(): Cell[][] {
  const grid: Cell[][] = [];
  for (let r = 0; r < MAX_ROWS; r++) {
    const rowCols = r % 2 === 1 ? COLS - 1 : COLS;
    const row: Cell[] = [];
    for (let c = 0; c < rowCols; c++) {
      row.push(r < 4 ? Math.floor(Math.random() * COLORS.length) : null);
    }
    grid.push(row);
  }
  return grid;
}

function getNeighbors(row: number, col: number, grid: Cell[][]): Array<[number, number]> {
  const even = row % 2 === 0;
  const dirs = even
    ? [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0],
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1],
      ];
  return dirs
    .map(([dr, dc]) => [row + dr, col + dc] as [number, number])
    .filter(([r, c]) => r >= 0 && r < grid.length && c >= 0 && c < grid[r].length);
}

export const BubbleGalaxy: React.FC<BubbleGalaxyProps> = ({ onGameEnd }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gridRef = useRef<Cell[][]>(createInitialGrid());
  const projRef = useRef<Projectile | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const aimAngleRef = useRef<number>(-Math.PI / 2);
  const currentColorRef = useRef<number>(Math.floor(Math.random() * COLORS.length));
  const nextColorRef = useRef<number>(Math.floor(Math.random() * COLORS.length));
  const scoreRef = useRef<number>(0);
  const shotsRef = useRef<number>(0);
  const statusRef = useRef<'PLAYING' | 'PAUSED' | 'WON' | 'OVER'>('PLAYING');

  const [score, setScore] = useState(0);
  const [shots, setShots] = useState(0);
  const [status, setStatus] = useState<'PLAYING' | 'PAUSED' | 'WON' | 'OVER'>('PLAYING');
  const [nextColor, setNextColor] = useState(nextColorRef.current);

  const spawnParticles = (x: number, y: number, colorIdx: number) => {
    const col = COLORS[colorIdx] ?? '#FFFFFF';
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      const spd = 2 + Math.random() * 3.5;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: col,
        life: 1,
      });
    }
  };

  const resetGame = useCallback(() => {
    gridRef.current = createInitialGrid();
    projRef.current = null;
    particlesRef.current = [];
    scoreRef.current = 0;
    shotsRef.current = 0;
    currentColorRef.current = Math.floor(Math.random() * COLORS.length);
    nextColorRef.current = Math.floor(Math.random() * COLORS.length);
    statusRef.current = 'PLAYING';
    setScore(0);
    setShots(0);
    setNextColor(nextColorRef.current);
    setStatus('PLAYING');
    sfx.click();
  }, []);

  const finishGame = useCallback(
    (won: boolean) => {
      statusRef.current = won ? 'WON' : 'OVER';
      setStatus(statusRef.current);
      const coinsEarned = Math.max(25, Math.min(250, Math.round(scoreRef.current / 20) + (won ? 80 : 0)));
      if (won) sfx.success();
      else sfx.blast();
      onGameEnd({ score: scoreRef.current, coinsEarned, won });
    },
    [onGameEnd],
  );

  const pickAvailableColor = () => {
    const present = new Set<number>();
    for (const row of gridRef.current) {
      for (const cell of row) {
        if (cell !== null) present.add(cell);
      }
    }
    const list = Array.from(present);
    if (!list.length) return Math.floor(Math.random() * COLORS.length);
    return list[Math.floor(Math.random() * list.length)];
  };

  const snapAndResolve = useCallback(
    (x: number, y: number, color: number) => {
      const grid = gridRef.current;
      let bestR = 0;
      let bestC = 0;
      let bestDist = Infinity;

      for (let r = 0; r < MAX_ROWS; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c] !== null) continue;
          const pos = getBubblePos(r, c);
          const d = Math.hypot(pos.x - x, pos.y - y);
          if (d < bestDist) {
            bestDist = d;
            bestR = r;
            bestC = c;
          }
        }
      }

      grid[bestR][bestC] = color;

      // BFS for same-color match
      const visited = new Set<string>();
      const cluster: Array<[number, number]> = [];
      const queue: Array<[number, number]> = [[bestR, bestC]];
      visited.add(`${bestR},${bestC}`);

      while (queue.length) {
        const [r, c] = queue.shift()!;
        cluster.push([r, c]);
        for (const [nr, nc] of getNeighbors(r, c, grid)) {
          const key = `${nr},${nc}`;
          if (!visited.has(key) && grid[nr][nc] === color) {
            visited.add(key);
            queue.push([nr, nc]);
          }
        }
      }

      let cleared = 0;
      if (cluster.length >= 3) {
        for (const [r, c] of cluster) {
          const pos = getBubblePos(r, c);
          spawnParticles(pos.x, pos.y, grid[r][c] ?? color);
          grid[r][c] = null;
          cleared++;
        }
        // Drop floating bubbles not connected to top row
        const anchored = new Set<string>();
        const aq: Array<[number, number]> = [];
        for (let c = 0; c < grid[0].length; c++) {
          if (grid[0][c] !== null) {
            anchored.add(`0,${c}`);
            aq.push([0, c]);
          }
        }
        while (aq.length) {
          const [r, c] = aq.shift()!;
          for (const [nr, nc] of getNeighbors(r, c, grid)) {
            const key = `${nr},${nc}`;
            if (!anchored.has(key) && grid[nr][nc] !== null) {
              anchored.add(key);
              aq.push([nr, nc]);
            }
          }
        }
        let dropped = 0;
        for (let r = 0; r < MAX_ROWS; r++) {
          for (let c = 0; c < grid[r].length; c++) {
            if (grid[r][c] !== null && !anchored.has(`${r},${c}`)) {
              const pos = getBubblePos(r, c);
              spawnParticles(pos.x, pos.y, grid[r][c]!);
              grid[r][c] = null;
              dropped++;
            }
          }
        }
        const gained = cleared * 100 + dropped * 150;
        scoreRef.current += gained;
        setScore(scoreRef.current);
        sfx.pop();
        if (dropped > 0) setTimeout(() => sfx.coin(), 90);
      } else {
        sfx.click();
      }

      // Check remaining bubbles
      let remaining = 0;
      let lowestRow = 0;
      for (let r = 0; r < MAX_ROWS; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c] !== null) {
            remaining++;
            lowestRow = Math.max(lowestRow, r);
          }
        }
      }

      if (remaining === 0) {
        finishGame(true);
        return;
      }

      if (lowestRow >= MAX_ROWS - 2) {
        finishGame(false);
        return;
      }

      // Advance colors
      currentColorRef.current = nextColorRef.current;
      nextColorRef.current = pickAvailableColor();
      setNextColor(nextColorRef.current);
    },
    [finishGame],
  );

  const fireBubble = useCallback(() => {
    if (statusRef.current !== 'PLAYING' || projRef.current) return;
    const speed = 11.5;
    projRef.current = {
      x: CANVAS_W / 2,
      y: CANVAS_H - 54,
      vx: Math.cos(aimAngleRef.current) * speed,
      vy: Math.sin(aimAngleRef.current) * speed,
      color: currentColorRef.current,
    };
    shotsRef.current += 1;
    setShots(shotsRef.current);
    sfx.click();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const drawBubble = (x: number, y: number, r: number, colorIdx: number) => {
      const base = COLORS[colorIdx] ?? '#8B5CF6';
      const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.15, x, y, r);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.28, base);
      grad.addColorStop(1, '#0F172A');
      ctx.beginPath();
      ctx.arc(x, y, r - 1, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x - r * 0.32, y - r * 0.32, r * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fill();
    };

    const render = () => {
      // Update projectile
      if (statusRef.current === 'PLAYING' && projRef.current) {
        const p = projRef.current;
        p.x += p.vx;
        p.y += p.vy;

        if (p.x <= RADIUS + 6) {
          p.x = RADIUS + 6;
          p.vx *= -1;
        } else if (p.x >= CANVAS_W - RADIUS - 6) {
          p.x = CANVAS_W - RADIUS - 6;
          p.vx *= -1;
        }

        let collided = p.y <= START_Y;
        if (!collided) {
          const grid = gridRef.current;
          for (let r = 0; r < MAX_ROWS && !collided; r++) {
            for (let c = 0; c < grid[r].length; c++) {
              if (grid[r][c] !== null) {
                const pos = getBubblePos(r, c);
                if (Math.hypot(pos.x - p.x, pos.y - p.y) <= RADIUS * 1.82) {
                  collided = true;
                  break;
                }
              }
            }
          }
        }

        if (collided) {
          const snapped = { x: p.x, y: p.y, color: p.color };
          projRef.current = null;
          snapAndResolve(snapped.x, snapped.y, snapped.color);
        }
      }

      // Draw background
      const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      bg.addColorStop(0, '#0C1436');
      bg.addColorStop(0.7, '#1B2163');
      bg.addColorStop(1, '#2D1B69');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Subtle crystal floor
      ctx.fillStyle = 'rgba(139, 92, 246, 0.16)';
      ctx.beginPath();
      ctx.moveTo(0, CANVAS_H);
      ctx.lineTo(75, CANVAS_H - 90);
      ctx.lineTo(135, CANVAS_H);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(CANVAS_W, CANVAS_H);
      ctx.lineTo(CANVAS_W - 80, CANVAS_H - 105);
      ctx.lineTo(CANVAS_W - 145, CANVAS_H);
      ctx.fill();

      // Danger line
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, START_Y + (MAX_ROWS - 2) * ROW_H);
      ctx.lineTo(CANVAS_W - 14, START_Y + (MAX_ROWS - 2) * ROW_H);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw grid bubbles
      const grid = gridRef.current;
      for (let r = 0; r < MAX_ROWS; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          const val = grid[r][c];
          if (val !== null) {
            const pos = getBubblePos(r, c);
            drawBubble(pos.x, pos.y, RADIUS, val);
          }
        }
      }

      // Dotted aim line with single bounce preview
      if (statusRef.current === 'PLAYING' && !projRef.current) {
        let ax = CANVAS_W / 2;
        let ay = CANVAS_H - 54;
        let avx = Math.cos(aimAngleRef.current) * 14;
        const avy = Math.sin(aimAngleRef.current) * 14;
        ctx.fillStyle = 'rgba(255,255,255,0.72)';
        for (let step = 0; step < 26; step++) {
          ax += avx;
          ay += avy;
          if (ax < RADIUS + 6) {
            ax = RADIUS + 6;
            avx *= -1;
          } else if (ax > CANVAS_W - RADIUS - 6) {
            ax = CANVAS_W - RADIUS - 6;
            avx *= -1;
          }
          if (ay < START_Y) break;
          ctx.beginPath();
          ctx.arc(ax, ay, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Active projectile
      if (projRef.current) {
        drawBubble(projRef.current.x, projRef.current.y, RADIUS, projRef.current.color);
      }

      // Launcher base
      ctx.beginPath();
      ctx.arc(CANVAS_W / 2, CANVAS_H - 54, 34, 0, Math.PI * 2);
      ctx.fillStyle = '#312E81';
      ctx.fill();
      ctx.strokeStyle = '#F5B014';
      ctx.lineWidth = 3;
      ctx.stroke();

      drawBubble(CANVAS_W / 2, CANVAS_H - 54, RADIUS, currentColorRef.current);

      // Update & draw particles
      particlesRef.current = particlesRef.current.filter((pt) => pt.life > 0.05);
      for (const pt of particlesRef.current) {
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life -= 0.04;
        ctx.globalAlpha = Math.max(0, pt.life);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.5 * pt.life, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [snapAndResolve]);

  const updateAim = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;
    const dx = x - CANVAS_W / 2;
    const dy = y - (CANVAS_H - 54);
    let angle = Math.atan2(dy, dx);
    angle = Math.max(-Math.PI + 0.18, Math.min(-0.18, angle));
    aimAngleRef.current = angle;
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="w-full max-w-[440px] flex items-center justify-between px-1">
        <div className="flex items-center gap-5 text-sm">
          <div>
            <span className="text-slate-400">Score </span>
            <span className="font-display font-bold text-white tabular-nums">{score.toLocaleString()}</span>
          </div>
          <div>
            <span className="text-slate-400">Shots </span>
            <span className="font-display font-bold text-amber-400 tabular-nums">{shots}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Next</span>
            <span
              className="inline-block h-4 w-4 rounded-full border border-white/50"
              style={{ backgroundColor: COLORS[nextColor] }}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (status === 'PLAYING') {
                statusRef.current = 'PAUSED';
                setStatus('PAUSED');
              } else if (status === 'PAUSED') {
                statusRef.current = 'PLAYING';
                setStatus('PLAYING');
              }
            }}
            aria-label={status === 'PAUSED' ? 'Resume game' : 'Pause game'}
            className="h-9 w-9 rounded-lg bg-[#182552] hover:bg-[#233267] flex items-center justify-center text-white cursor-pointer"
          >
            {status === 'PAUSED' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={resetGame}
            aria-label="Restart game"
            className="h-9 w-9 rounded-lg bg-[#182552] hover:bg-[#233267] flex items-center justify-center text-white cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="relative rounded-2xl overflow-hidden border border-[#233267] shadow-2xl w-full max-w-[440px]">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerMove={(e) => updateAim(e.clientX, e.clientY)}
          onPointerDown={(e) => {
            updateAim(e.clientX, e.clientY);
            fireBubble();
          }}
          className="block w-full h-auto touch-none cursor-crosshair select-none"
        />

        {(status === 'WON' || status === 'OVER' || status === 'PAUSED') && (
          <div className="absolute inset-0 bg-[#080E24]/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-display text-3xl font-extrabold text-white">
              {status === 'WON' ? 'Galaxy Cleared!' : status === 'PAUSED' ? 'Game Paused' : 'Round Over'}
            </h3>
            <p className="mt-2 text-slate-300 tabular-nums">
              {status === 'PAUSED' ? 'Take a breath and jump back in.' : `Final Score: ${score.toLocaleString()}`}
            </p>
            <button
              type="button"
              onClick={() => {
                if (status === 'PAUSED') {
                  statusRef.current = 'PLAYING';
                  setStatus('PLAYING');
                } else {
                  resetGame();
                }
              }}
              className="mt-6 px-7 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-display font-bold transition-colors cursor-pointer"
            >
              {status === 'PAUSED' ? 'Resume' : 'Play Again'}
            </button>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-400">Move to aim, tap or click to launch bubbles. Match 3 or more of the same color.</p>
    </div>
  );
};
