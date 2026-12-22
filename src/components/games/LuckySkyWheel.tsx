import React, { useEffect, useRef, useState } from 'react';
import { Coins, Sparkles, Video, X, Zap, Gift } from 'lucide-react';
import { WHEEL_SEGMENTS } from '../../data/catalog';
import { sfx } from '../../lib/audio';

interface LuckySkyWheelProps {
  coins: number;
  freeSpins: number;
  onClose?: () => void;
  onPrizeWon: (prize: {
    label: string;
    kind: 'coins' | 'cash' | 'energy' | 'spin';
    value: number;
  }) => void;
  onGrantBonusSpin: () => void;
}

const SLICE_COUNT = WHEEL_SEGMENTS.length;
const SLICE_DEG = 360 / SLICE_COUNT;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export const LuckySkyWheel: React.FC<LuckySkyWheelProps> = ({
  coins,
  freeSpins,
  onClose,
  onPrizeWon,
  onGrantBonusSpin,
}) => {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [lastWin, setLastWin] = useState<(typeof WHEEL_SEGMENTS)[number] | null>(null);
  const [bonusTimer, setBonusTimer] = useState<number | null>(null);
  const [confetti, setConfetti] = useState<Array<{ id: number; left: number; color: string; delay: number }>>([]);
  const rafRef = useRef<number | null>(null);
  const lastSliceRef = useRef<number>(-1);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (bonusTimer === null) return;
    if (bonusTimer <= 0) {
      setBonusTimer(null);
      onGrantBonusSpin();
      sfx.coin();
      return;
    }
    const id = window.setTimeout(() => setBonusTimer((t) => (t !== null ? t - 1 : null)), 1000);
    return () => window.clearTimeout(id);
  }, [bonusTimer, onGrantBonusSpin]);

  const handleSpin = () => {
    if (isSpinning || freeSpins <= 0) return;
    setLastWin(null);
    setConfetti([]);
    setIsSpinning(true);
    sfx.click();

    const winningIndex = Math.floor(Math.random() * SLICE_COUNT);
    const startRot = rotation;
    // Align center of winning slice under the top pointer (0 deg)
    const sliceCenter = winningIndex * SLICE_DEG + SLICE_DEG / 2;
    const normalizedCurrent = ((startRot % 360) + 360) % 360;
    const targetMod = (360 - sliceCenter) % 360;
    let delta = targetMod - normalizedCurrent;
    if (delta < 0) delta += 360;
    const jitter = (Math.random() - 0.5) * (SLICE_DEG * 0.45);
    const totalDelta = 360 * 6 + delta + jitter;
    const duration = 4200;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out with dramatic deceleration
      const ease = 1 - Math.pow(1 - t, 4);
      const currentRot = startRot + totalDelta * ease;
      setRotation(currentRot);

      const pointerAngle = ((360 - (currentRot % 360)) % 360 + 360) % 360;
      const currentSlice = Math.floor(pointerAngle / SLICE_DEG) % SLICE_COUNT;
      if (currentSlice !== lastSliceRef.current) {
        lastSliceRef.current = currentSlice;
        sfx.tick();
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        setIsSpinning(false);
        const prize = WHEEL_SEGMENTS[winningIndex];
        setLastWin(prize);
        onPrizeWon({
          label: `${prize.label} ${prize.sublabel}`,
          kind: prize.kind,
          value: prize.value,
        });
        sfx.success();
        setConfetti(
          Array.from({ length: 24 }, (_, i) => ({
            id: i,
            left: 8 + Math.random() * 84,
            color: ['#F59E0B', '#A855F7', '#10B981', '#38BDF8', '#EC4899'][i % 5],
            delay: Math.random() * 0.4,
          })),
        );
      }
    };

    rafRef.current = requestAnimationFrame(animate);
  };

  const handleBonusSpin = () => {
    if (isSpinning || bonusTimer !== null) return;
    sfx.click();
    setBonusTimer(3);
  };

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#55AEF3] via-[#91CEF9] to-[#D4EEFF] text-slate-900 shadow-2xl border border-white/40">
      {/* Top sunlit bar */}
      <div className="relative z-20 flex items-center justify-between px-5 sm:px-8 py-4 bg-white/75 backdrop-blur-md border-b border-white/60">
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Lucky Sky Wheel"
            className="h-10 w-10 rounded-full bg-slate-900/10 hover:bg-slate-900/20 flex items-center justify-center text-slate-800 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <div className="w-10" />
        )}

        <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          Lucky Sky Wheel
        </h2>

        <div className="flex items-center gap-2 rounded-full bg-sky-100/90 border border-sky-200 px-3.5 py-1.5 text-sm font-semibold text-slate-900 tabular-nums">
          <span className="h-5 w-5 rounded-full bg-amber-400 flex items-center justify-center text-amber-950">
            <Coins className="h-3.5 w-3.5" />
          </span>
          <span>{coins.toLocaleString()}</span>
        </div>
      </div>

      {/* Decorative sky clouds & floating coins */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-16 bottom-6 w-72 h-32 rounded-full bg-white/65 blur-[2px]" />
        <div className="absolute left-1/4 -bottom-10 w-96 h-40 rounded-full bg-white/75 blur-[2px]" />
        <div className="absolute -right-20 bottom-4 w-80 h-36 rounded-full bg-white/70 blur-[2px]" />
        <div className="absolute top-24 left-8 w-44 h-16 rounded-full bg-white/35 blur-[1px]" />
        <div className="absolute top-28 right-12 w-52 h-20 rounded-full bg-white/30 blur-[1px]" />

        <div className="hidden sm:flex absolute top-28 right-[14%] h-12 w-12 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 shadow-lg border-2 border-yellow-100 items-center justify-center animate-float-gentle">
          <div className="h-4 w-4 rotate-45 border-2 border-amber-700/60" />
        </div>
        <div
          className="hidden sm:flex absolute bottom-32 left-[12%] h-14 w-14 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 shadow-lg border-2 border-yellow-100 items-center justify-center animate-float-gentle"
          style={{ animationDelay: '1.1s' }}
        >
          <div className="h-5 w-5 rotate-45 border-2 border-amber-700/60" />
        </div>
        <div
          className="hidden sm:flex absolute bottom-24 right-[10%] h-11 w-11 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 shadow-lg border-2 border-yellow-100 items-center justify-center animate-float-gentle"
          style={{ animationDelay: '2s' }}
        >
          <div className="h-3.5 w-3.5 rotate-45 border-2 border-amber-700/60" />
        </div>
      </div>

      {/* Confetti burst */}
      {confetti.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden" aria-hidden="true">
          {confetti.map((piece) => (
            <span
              key={piece.id}
              className="absolute top-1/3 h-3 w-2 rounded-sm animate-bounce"
              style={{
                left: `${piece.left}%`,
                backgroundColor: piece.color,
                animationDelay: `${piece.delay}s`,
                transform: `rotate(${piece.id * 28}deg)`,
              }}
            />
          ))}
        </div>
      )}

      {/* Main Wheel Area */}
      <div className="relative z-10 flex flex-col items-center justify-center px-4 pt-10 pb-10 sm:pt-12 sm:pb-12">
        <div className="relative w-[300px] h-[300px] sm:w-[372px] sm:h-[372px] flex items-center justify-center">
          {/* Jewel Pointer at top */}
          <div className="absolute -top-5 left-1/2 -translate-x-1/2 z-30 drop-shadow-lg">
            <svg viewBox="0 0 60 76" className="w-12 h-16 sm:w-14 sm:h-[72px]">
              <defs>
                <linearGradient id="ptr-gold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FEF08A" />
                  <stop offset="50%" stopColor="#F59E0B" />
                  <stop offset="100%" stopColor="#B45309" />
                </linearGradient>
                <linearGradient id="ptr-gem" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="50%" stopColor="#A855F7" />
                  <stop offset="100%" stopColor="#EC4899" />
                </linearGradient>
              </defs>
              <path d="M30 72 L8 28 Q6 6 30 6 Q54 6 52 28 Z" fill="url(#ptr-gold)" stroke="#FFFBEB" strokeWidth="2.5" />
              <polygon points="30,15 43,27 30,43 17,27" fill="url(#ptr-gem)" stroke="#FFFFFF" strokeWidth="1.5" />
              <polygon points="30,15 37,27 30,31 23,27" fill="#FFFFFF" opacity="0.45" />
            </svg>
          </div>

          {/* Outer golden rim shadow */}
          <div className="absolute inset-0 rounded-full bg-gradient-to-b from-yellow-200 via-amber-400 to-amber-600 p-3 sm:p-3.5 shadow-[0_18px_45px_rgba(14,58,104,0.35)]">
            <div className="relative w-full h-full rounded-full overflow-hidden bg-slate-900">
              <svg
                viewBox="0 0 400 400"
                className="w-full h-full will-change-transform"
                style={{ transform: `rotate(${rotation}deg)` }}
              >
                {WHEEL_SEGMENTS.map((seg, i) => {
                  const startAngle = i * SLICE_DEG;
                  const endAngle = (i + 1) * SLICE_DEG;
                  const midAngle = startAngle + SLICE_DEG / 2;
                  const textPos = polarToCartesian(200, 200, 128, midAngle);
                  return (
                    <g key={seg.id}>
                      <path
                        d={describeSlice(200, 200, 198, startAngle, endAngle)}
                        fill={seg.color}
                        stroke="#FDE68A"
                        strokeWidth="2.5"
                      />
                      <g transform={`translate(${textPos.x}, ${textPos.y}) rotate(${midAngle})`}>
                        <text
                          textAnchor="middle"
                          dy="-4"
                          fill={seg.textColor}
                          fontFamily="Outfit, sans-serif"
                          fontWeight="800"
                          fontSize="24"
                        >
                          {seg.label}
                        </text>
                        <text
                          textAnchor="middle"
                          dy="18"
                          fill={seg.textColor}
                          opacity="0.95"
                          fontFamily="Plus Jakarta Sans, sans-serif"
                          fontWeight="700"
                          fontSize="16"
                        >
                          {seg.sublabel}
                        </text>
                      </g>
                    </g>
                  );
                })}
                {/* Inner rim ring */}
                <circle cx="200" cy="200" r="196" fill="none" stroke="#F59E0B" strokeWidth="6" />
              </svg>
            </div>
          </div>

          {/* Center turquoise jewel hub */}
          <div className="relative z-20 h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-700 p-2 shadow-xl flex items-center justify-center">
            <div className="h-full w-full rounded-full bg-gradient-to-br from-cyan-200 via-teal-400 to-cyan-700 border-2 border-white/80 shadow-inner" />
          </div>
        </div>

        {/* Win announcement */}
        <div className="min-h-[54px] mt-5 flex items-center justify-center">
          {lastWin ? (
            <div className="animate-pop-in flex items-center gap-2.5 rounded-2xl bg-white/90 px-5 py-2.5 shadow-lg border border-amber-300 text-slate-900">
              <Gift className="h-5 w-5 text-violet-600 shrink-0" />
              <span className="font-display font-bold text-base sm:text-lg">
                You won {lastWin.label} {lastWin.sublabel}!
              </span>
            </div>
          ) : (
            <p className="text-sm font-semibold text-sky-950/80 flex items-center gap-2 tabular-nums">
              <Zap className="h-4 w-4 text-amber-600" />
              <span>{freeSpins} {freeSpins === 1 ? 'spin' : 'spins'} ready</span>
            </p>
          )}
        </div>

        {/* Action buttons matching screenshot 1 */}
        <div className="mt-2 flex flex-col items-center gap-3 w-full max-w-[270px]">
          <button
            type="button"
            disabled={isSpinning || freeSpins <= 0}
            onClick={handleSpin}
            className="w-full py-3.5 px-8 rounded-full font-display font-extrabold text-2xl tracking-wide text-white bg-gradient-to-b from-[#C06BFF] via-[#9B42F5] to-[#7422D4] border-4 border-[#F6C851] shadow-[0_8px_0_#4E1A8F,0_14px_26px_rgba(78,26,143,0.35)] active:translate-y-1 active:shadow-[0_3px_0_#4E1A8F] hover:brightness-105 disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
          >
            {isSpinning ? 'SPINNING...' : freeSpins > 0 ? 'SPIN' : 'NO SPINS'}
          </button>

          <button
            type="button"
            disabled={isSpinning || bonusTimer !== null}
            onClick={handleBonusSpin}
            className="w-full py-2.5 px-5 rounded-xl font-display font-bold text-sm sm:text-base text-amber-950 bg-gradient-to-b from-[#FFF2BD] via-[#F7D774] to-[#E5B03B] border-2 border-[#C78D1F] shadow-md hover:brightness-105 active:translate-y-0.5 disabled:opacity-70 transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            {bonusTimer !== null ? (
              <>
                <Sparkles className="h-4 w-4 text-amber-800 animate-spin" />
                <span>Unlocking spin in {bonusTimer}s...</span>
              </>
            ) : (
              <>
                <Video className="h-4 w-4 text-amber-900" />
                <span>Extra Spin Bonus</span>
              </>
            )}
          </button>
          <p className="text-xs text-sky-950/65 text-center">
            Demo reward credits &amp; play coins are for in-app fun.
          </p>
        </div>
      </div>
    </div>
  );
};
