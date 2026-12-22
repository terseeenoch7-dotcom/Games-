import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, RotateCcw } from 'lucide-react';
import { sfx } from '../../lib/audio';

interface SkyCatchProps {
  onGameEnd: (result: { score: number; coinsEarned: number; won: boolean }) => void;
}

const W = 420;
const H = 500;

interface FallingItem {
  x: number;
  y: number;
  vy: number;
  kind: 'coin' | 'star' | 'storm';
}

export const SkyCatch: React.FC<SkyCatchProps> = ({ onGameEnd }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const basketXRef = useRef(W / 2);
  const itemsRef = useRef<FallingItem[]>([]);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const frameRef = useRef(0);
  const statusRef = useRef<'READY' | 'PLAYING' | 'OVER'>('READY');

  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [status, setStatus] = useState<'READY' | 'PLAYING' | 'OVER'>('READY');

  const start = useCallback(() => {
    itemsRef.current = [];
    scoreRef.current = 0;
    livesRef.current = 3;
    frameRef.current = 0;
    statusRef.current = 'PLAYING';
    setScore(0);
    setLives(3);
    setStatus('PLAYING');
    sfx.click();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const loop = () => {
      frameRef.current++;

      if (statusRef.current === 'PLAYING') {
        if (frameRef.current % Math.max(22, 42 - Math.floor(scoreRef.current / 250)) === 0) {
          const r = Math.random();
          const kind: FallingItem['kind'] = r < 0.62 ? 'coin' : r < 0.8 ? 'star' : 'storm';
          itemsRef.current.push({
            x: 36 + Math.random() * (W - 72),
            y: -24,
            vy: 3.1 + Math.min(4.2, scoreRef.current / 320),
            kind,
          });
        }

        const bx = basketXRef.current;
        const by = H - 56;
        const keep: FallingItem[] = [];

        for (const it of itemsRef.current) {
          it.y += it.vy;
          const hit = Math.abs(it.x - bx) < 44 && Math.abs(it.y - by) < 28;
          if (hit) {
            if (it.kind === 'coin') {
              scoreRef.current += 25;
              setScore(scoreRef.current);
              sfx.coin();
            } else if (it.kind === 'star') {
              scoreRef.current += 60;
              setScore(scoreRef.current);
              sfx.success();
            } else {
              livesRef.current -= 1;
              setLives(livesRef.current);
              sfx.wrong();
              if (livesRef.current <= 0) {
                statusRef.current = 'OVER';
                setStatus('OVER');
                onGameEnd({
                  score: scoreRef.current,
                  coinsEarned: Math.max(25, Math.min(200, Math.round(scoreRef.current / 5))),
                  won: scoreRef.current >= 350,
                });
              }
            }
            continue;
          }
          if (it.y < H + 30) keep.push(it);
        }

        itemsRef.current = keep;
      }

      // Draw sunny sky
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#4FA9F5');
      grad.addColorStop(1, '#CFEAFF');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Soft bottom clouds
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(60, H - 12, 65, 0, Math.PI * 2);
      ctx.arc(170, H - 4, 80, 0, Math.PI * 2);
      ctx.arc(290, H - 8, 72, 0, Math.PI * 2);
      ctx.arc(385, H - 12, 62, 0, Math.PI * 2);
      ctx.fill();

      // Falling items
      for (const it of itemsRef.current) {
        if (it.kind === 'coin') {
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(it.x, it.y, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 3;
          ctx.stroke();
        } else if (it.kind === 'star') {
          ctx.fillStyle = '#A855F7';
          ctx.beginPath();
          ctx.arc(it.x, it.y, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FDE047';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.font = 'bold 18px Outfit';
          ctx.textAlign = 'center';
          ctx.fillText('★', it.x, it.y + 6);
        } else {
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.arc(it.x - 10, it.y, 13, 0, Math.PI * 2);
          ctx.arc(it.x + 10, it.y, 13, 0, Math.PI * 2);
          ctx.arc(it.x, it.y - 8, 14, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Basket
      const bx = basketXRef.current;
      const by = H - 56;
      ctx.fillStyle = '#B45309';
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bx - 38, by - 12);
      ctx.lineTo(bx + 38, by - 12);
      ctx.lineTo(bx + 28, by + 22);
      ctx.lineTo(bx - 28, by + 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [onGameEnd]);

  const moveBasket = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    basketXRef.current = Math.max(42, Math.min(W - 42, x));
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="w-full max-w-[420px] flex items-center justify-between text-sm">
        <div className="flex items-center gap-4">
          <span>
            <span className="text-slate-400">Score </span>
            <strong className="font-display text-white tabular-nums">{score}</strong>
          </span>
          <span className="flex items-center gap-1">
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                className={`h-4 w-4 ${i < lives ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`}
              />
            ))}
          </span>
        </div>
        <button
          type="button"
          onClick={start}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#182552] hover:bg-[#233267] text-xs font-semibold text-white cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Restart</span>
        </button>
      </div>

      <div className="relative rounded-2xl overflow-hidden border border-white/30 shadow-2xl w-full max-w-[420px]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerMove={(e) => moveBasket(e.clientX)}
          onPointerDown={(e) => moveBasket(e.clientX)}
          className="block w-full h-auto touch-none cursor-ew-resize"
        />

        {status !== 'PLAYING' && (
          <div className="absolute inset-0 bg-sky-950/60 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-display text-3xl font-extrabold text-white">
              {status === 'READY' ? 'Sky Catch' : 'Sunny Finish!'}
            </h3>
            <p className="mt-2 text-sm text-sky-100">
              {status === 'READY'
                ? 'Slide your basket to catch falling coins and stars. Dodge gray clouds!'
                : `Final Score: ${score}`}
            </p>
            <button
              type="button"
              onClick={start}
              className="mt-5 px-7 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-display font-bold cursor-pointer"
            >
              {status === 'READY' ? 'Start Catching' : 'Play Again'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
