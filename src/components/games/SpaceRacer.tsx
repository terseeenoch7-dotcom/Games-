import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Shield } from 'lucide-react';
import { sfx } from '../../lib/audio';

interface SpaceRacerProps {
  onGameEnd: (result: { score: number; coinsEarned: number; won: boolean }) => void;
}

const W = 400;
const H = 520;
const LANES = [90, 200, 310];

interface Entity {
  lane: number;
  y: number;
  kind: 'asteroid' | 'coin' | 'shield';
  r: number;
}

export const SpaceRacer: React.FC<SpaceRacerProps> = ({ onGameEnd }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const laneRef = useRef(1);
  const xPosRef = useRef(LANES[1]);
  const entitiesRef = useRef<Entity[]>([]);
  const scoreRef = useRef(0);
  const coinsRef = useRef(0);
  const speedRef = useRef(4.6);
  const shieldRef = useRef(false);
  const statusRef = useRef<'READY' | 'PLAYING' | 'OVER'>('READY');
  const frameRef = useRef(0);

  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [hasShield, setHasShield] = useState(false);
  const [status, setStatus] = useState<'READY' | 'PLAYING' | 'OVER'>('READY');

  const moveLane = useCallback((dir: -1 | 1) => {
    if (statusRef.current === 'READY') {
      statusRef.current = 'PLAYING';
      setStatus('PLAYING');
    }
    if (statusRef.current !== 'PLAYING') return;
    laneRef.current = Math.max(0, Math.min(2, laneRef.current + dir));
    sfx.click();
  }, []);

  const reset = useCallback(() => {
    laneRef.current = 1;
    xPosRef.current = LANES[1];
    entitiesRef.current = [];
    scoreRef.current = 0;
    coinsRef.current = 0;
    speedRef.current = 4.6;
    shieldRef.current = false;
    frameRef.current = 0;
    statusRef.current = 'PLAYING';
    setScore(0);
    setCoins(0);
    setHasShield(false);
    setStatus('PLAYING');
    sfx.click();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        moveLane(-1);
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        moveLane(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moveLane]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stars = Array.from({ length: 42 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      size: 1 + Math.random() * 2,
      speed: 1 + Math.random() * 2.5,
    }));

    let rafId = 0;

    const loop = () => {
      frameRef.current++;

      // Smooth ship horizontal tween
      const targetX = LANES[laneRef.current];
      xPosRef.current += (targetX - xPosRef.current) * 0.24;

      if (statusRef.current === 'PLAYING') {
        speedRef.current = Math.min(9.5, 4.6 + scoreRef.current / 1400);
        scoreRef.current += 1;
        if (frameRef.current % 4 === 0) setScore(scoreRef.current);

        // Spawn logic
        if (frameRef.current % Math.max(24, Math.round(44 - speedRef.current * 2)) === 0) {
          const lane = Math.floor(Math.random() * 3);
          const roll = Math.random();
          if (roll < 0.56) {
            entitiesRef.current.push({ lane, y: -32, kind: 'asteroid', r: 22 });
          } else if (roll < 0.92) {
            entitiesRef.current.push({ lane, y: -26, kind: 'coin', r: 16 });
          } else {
            entitiesRef.current.push({ lane, y: -26, kind: 'shield', r: 16 });
          }
        }

        const shipY = H - 84;
        const alive: Entity[] = [];
        let crashed = false;

        for (const ent of entitiesRef.current) {
          ent.y += speedRef.current;
          const dist = Math.hypot(LANES[ent.lane] - xPosRef.current, ent.y - shipY);

          if (dist < ent.r + 20) {
            if (ent.kind === 'coin') {
              coinsRef.current += 10;
              scoreRef.current += 40;
              setCoins(coinsRef.current);
              setScore(scoreRef.current);
              sfx.coin();
              continue;
            }
            if (ent.kind === 'shield') {
              shieldRef.current = true;
              setHasShield(true);
              sfx.success();
              continue;
            }
            if (ent.kind === 'asteroid') {
              if (shieldRef.current) {
                shieldRef.current = false;
                setHasShield(false);
                sfx.pop();
                continue;
              }
              crashed = true;
              continue;
            }
          }

          if (ent.y < H + 40) alive.push(ent);
        }

        entitiesRef.current = alive;

        if (crashed) {
          statusRef.current = 'OVER';
          setStatus('OVER');
          sfx.blast();
          const reward = Math.max(25, Math.min(240, coinsRef.current + Math.round(scoreRef.current / 35)));
          onGameEnd({ score: scoreRef.current, coinsEarned: reward, won: scoreRef.current >= 900 });
        }
      }

      // Draw sky/space
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#070E28');
      bg.addColorStop(1, '#152A6B');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Scrolling stars
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (const s of stars) {
        if (statusRef.current === 'PLAYING') s.y += s.speed * (speedRef.current * 0.45);
        if (s.y > H) s.y = -4;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lane guide lines
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 2;
      ctx.setLineDash([16, 18]);
      [145, 255].forEach((lx) => {
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, H);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // Draw entities
      for (const ent of entitiesRef.current) {
        const ex = LANES[ent.lane];
        if (ent.kind === 'asteroid') {
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.arc(ex, ent.y, ent.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.arc(ex - 6, ent.y - 5, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(ex + 8, ent.y + 6, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (ent.kind === 'coin') {
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(ex, ent.y, ent.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.fillStyle = '#FEF3C7';
          ctx.fillRect(ex - 4, ent.y - 4, 8, 8);
        } else {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.9)';
          ctx.beginPath();
          ctx.arc(ex, ent.y, ent.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#E0F2FE';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }

      // Draw ship
      const sx = xPosRef.current;
      const sy = H - 84;
      if (shieldRef.current) {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sx, sy, 34, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Thruster flame
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(sx - 8, sy + 20);
      ctx.lineTo(sx, sy + 36 + Math.random() * 10);
      ctx.lineTo(sx + 8, sy + 20);
      ctx.fill();

      // Ship body
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 26);
      ctx.lineTo(sx + 18, sy + 18);
      ctx.lineTo(sx, sy + 12);
      ctx.lineTo(sx - 18, sy + 18);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 2, 6, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [onGameEnd]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="w-full max-w-[400px] flex items-center justify-between text-sm">
        <div className="flex items-center gap-4">
          <div>
            <span className="text-slate-400">Score </span>
            <span className="font-display font-bold text-white tabular-nums">{score.toLocaleString()}</span>
          </div>
          <div>
            <span className="text-slate-400">Coins </span>
            <span className="font-display font-bold text-amber-400 tabular-nums">{coins}</span>
          </div>
          {hasShield && (
            <span className="flex items-center gap-1 text-sky-400 text-xs font-semibold">
              <Shield className="h-3.5 w-3.5" /> Shield
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={reset}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#182552] hover:bg-[#233267] text-xs font-semibold text-white cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Restart</span>
        </button>
      </div>

      <div className="relative rounded-2xl overflow-hidden border border-[#233267] shadow-2xl w-full max-w-[400px]">
        <canvas ref={canvasRef} width={W} height={H} className="block w-full h-auto touch-none" />

        {status === 'READY' && (
          <div className="absolute inset-0 bg-[#080E24]/70 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-display text-3xl font-extrabold text-white">Space Racer</h3>
            <p className="mt-2 text-sm text-slate-300">Steer left or right to dodge asteroids and grab coins.</p>
            <button
              type="button"
              onClick={reset}
              className="mt-5 px-7 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold cursor-pointer"
            >
              Launch Ship
            </button>
          </div>
        )}

        {status === 'OVER' && (
          <div className="absolute inset-0 bg-[#080E24]/82 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-display text-3xl font-extrabold text-white">Flight Complete</h3>
            <p className="mt-2 text-slate-300 tabular-nums">
              Score {score.toLocaleString()} · {coins} Coins grabbed
            </p>
            <button
              type="button"
              onClick={reset}
              className="mt-5 px-7 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold cursor-pointer"
            >
              Fly Again
            </button>
          </div>
        )}
      </div>

      {/* Friendly touch buttons */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => moveLane(-1)}
          aria-label="Steer left"
          className="h-12 w-24 rounded-xl bg-[#182552] hover:bg-[#233267] text-white flex items-center justify-center border border-[#2D3F80] cursor-pointer"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <button
          type="button"
          onClick={() => moveLane(1)}
          aria-label="Steer right"
          className="h-12 w-24 rounded-xl bg-[#182552] hover:bg-[#233267] text-white flex items-center justify-center border border-[#2D3F80] cursor-pointer"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
};
