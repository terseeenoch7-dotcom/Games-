import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { sfx } from '../../lib/audio';

interface FruitBlastProps {
  onGameEnd: (result: { score: number; coinsEarned: number; won: boolean }) => void;
}

const SIZE = 7;
const TARGET_SCORE = 900;
const INITIAL_MOVES = 18;
const FRUIT_TYPES = [
  { id: 0, name: 'Berry', bg: '#7F1D1D', color: '#EF4444', glyph: 'S' },
  { id: 1, name: 'Citrus', bg: '#7C2D12', color: '#F97316', glyph: 'O' },
  { id: 2, name: 'Grape', bg: '#4C1D95', color: '#A855F7', glyph: 'G' },
  { id: 3, name: 'Kiwi', bg: '#365314', color: '#84CC16', glyph: 'K' },
  { id: 4, name: 'Blue', bg: '#1E3A8A', color: '#38BDF8', glyph: 'B' },
];

const FruitIcon: React.FC<{ kind: number }> = ({ kind }) => {
  switch (kind) {
    case 0: // Strawberry
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8">
          <path d="M18 9 C28 9, 30 22, 18 32 C6 22, 8 9, 18 9 Z" fill="#EF4444" />
          <path d="M12 9 Q18 3 24 9 Q18 13 12 9 Z" fill="#22C55E" />
          <circle cx="14" cy="18" r="1.4" fill="#FEF08A" />
          <circle cx="22" cy="18" r="1.4" fill="#FEF08A" />
          <circle cx="18" cy="24" r="1.4" fill="#FEF08A" />
        </svg>
      );
    case 1: // Orange
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8">
          <circle cx="18" cy="19" r="12" fill="#F97316" />
          <circle cx="14" cy="15" r="3" fill="#FDBA74" opacity="0.7" />
          <path d="M18 7 Q23 2 27 7 Q22 10 18 7 Z" fill="#4ADE80" />
        </svg>
      );
    case 2: // Grapes
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8">
          <circle cx="14" cy="18" r="5" fill="#A855F7" />
          <circle cx="22" cy="18" r="5" fill="#9333EA" />
          <circle cx="18" cy="24" r="5" fill="#C084FC" />
          <circle cx="18" cy="12" r="5" fill="#7E22CE" />
          <path d="M18 7 Q22 3 25 6" stroke="#4ADE80" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 3: // Kiwi
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8">
          <circle cx="18" cy="18" r="12" fill="#84CC16" />
          <circle cx="18" cy="18" r="5" fill="#ECFCCB" />
          <circle cx="12" cy="18" r="1.2" fill="#1E293B" />
          <circle cx="24" cy="18" r="1.2" fill="#1E293B" />
          <circle cx="18" cy="12" r="1.2" fill="#1E293B" />
          <circle cx="18" cy="24" r="1.2" fill="#1E293B" />
        </svg>
      );
    default: // Blueberry
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8">
          <circle cx="18" cy="19" r="11.5" fill="#3B82F6" />
          <circle cx="14" cy="15" r="3" fill="#BAE6FD" opacity="0.7" />
          <path d="M14 9 L18 12 L22 9" stroke="#1E3A8A" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
  }
};

function findMatches(grid: number[][]): Set<string> {
  const hits = new Set<string>();
  // Horizontal
  for (let r = 0; r < SIZE; r++) {
    let run = 1;
    for (let c = 1; c <= SIZE; c++) {
      if (c < SIZE && grid[r][c] === grid[r][c - 1]) {
        run++;
      } else {
        if (run >= 3) {
          for (let k = c - run; k < c; k++) hits.add(`${r},${k}`);
        }
        run = 1;
      }
    }
  }
  // Vertical
  for (let c = 0; c < SIZE; c++) {
    let run = 1;
    for (let r = 1; r <= SIZE; r++) {
      if (r < SIZE && grid[r][c] === grid[r - 1][c]) {
        run++;
      } else {
        if (run >= 3) {
          for (let k = r - run; k < r; k++) hits.add(`${k},${c}`);
        }
        run = 1;
      }
    }
  }
  return hits;
}

function createCleanBoard(): number[][] {
  const grid: number[][] = [];
  for (let r = 0; r < SIZE; r++) {
    const row: number[] = [];
    for (let c = 0; c < SIZE; c++) {
      let val = Math.floor(Math.random() * FRUIT_TYPES.length);
      while (
        (c >= 2 && row[c - 1] === val && row[c - 2] === val) ||
        (r >= 2 && grid[r - 1][c] === val && grid[r - 2][c] === val)
      ) {
        val = (val + 1) % FRUIT_TYPES.length;
      }
      row.push(val);
    }
    grid.push(row);
  }
  return grid;
}

function resolveCascades(startGrid: number[][]): { grid: number[][]; cleared: number; combos: number } {
  const grid = startGrid.map((r) => [...r]);
  let totalCleared = 0;
  let combos = 0;

  while (combos < 8) {
    const matches = findMatches(grid);
    if (matches.size === 0) break;
    combos++;
    totalCleared += matches.size;

    for (let c = 0; c < SIZE; c++) {
      const survivors: number[] = [];
      for (let r = SIZE - 1; r >= 0; r--) {
        if (!matches.has(`${r},${c}`)) survivors.push(grid[r][c]);
      }
      for (let r = SIZE - 1; r >= 0; r--) {
        const idx = SIZE - 1 - r;
        grid[r][c] = idx < survivors.length ? survivors[idx] : Math.floor(Math.random() * FRUIT_TYPES.length);
      }
    }
  }

  return { grid, cleared: totalCleared, combos };
}

export const FruitBlast: React.FC<FruitBlastProps> = ({ onGameEnd }) => {
  const [board, setBoard] = useState<number[][]>(() => createCleanBoard());
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(INITIAL_MOVES);
  const [status, setStatus] = useState<'PLAYING' | 'WON' | 'OVER'>('PLAYING');
  const [lastCombo, setLastCombo] = useState(0);

  const reset = () => {
    setBoard(createCleanBoard());
    setSelected(null);
    setScore(0);
    setMoves(INITIAL_MOVES);
    setStatus('PLAYING');
    setLastCombo(0);
    sfx.click();
  };

  const handleTileClick = (r: number, c: number) => {
    if (status !== 'PLAYING') return;
    if (!selected) {
      setSelected([r, c]);
      sfx.click();
      return;
    }
    const [sr, sc] = selected;
    if (sr === r && sc === c) {
      setSelected(null);
      return;
    }
    const dist = Math.abs(sr - r) + Math.abs(sc - c);
    if (dist !== 1) {
      setSelected([r, c]);
      sfx.click();
      return;
    }

    // Try swapping
    const swapped = board.map((row) => [...row]);
    const tmp = swapped[sr][sc];
    swapped[sr][sc] = swapped[r][c];
    swapped[r][c] = tmp;

    if (findMatches(swapped).size === 0) {
      sfx.wrong();
      setSelected(null);
      return;
    }

    const { grid: nextBoard, cleared, combos } = resolveCascades(swapped);
    const gained = cleared * 35 * Math.max(1, combos);
    const nextScore = score + gained;
    const nextMoves = moves - 1;

    setBoard(nextBoard);
    setSelected(null);
    setScore(nextScore);
    setMoves(nextMoves);
    setLastCombo(combos);
    sfx.pop();
    if (combos >= 2) setTimeout(() => sfx.coin(), 90);

    if (nextScore >= TARGET_SCORE) {
      setStatus('WON');
      sfx.success();
      onGameEnd({ score: nextScore, coinsEarned: 150 + nextMoves * 10, won: true });
    } else if (nextMoves <= 0) {
      setStatus('OVER');
      sfx.blast();
      onGameEnd({ score: nextScore, coinsEarned: Math.max(25, Math.round(nextScore / 15)), won: false });
    }
  };

  const progress = Math.min(100, Math.round((score / TARGET_SCORE) * 100));

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="w-full max-w-[380px] space-y-2">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-slate-400">Score </span>
              <span className="font-display font-bold text-white tabular-nums">
                {score} / {TARGET_SCORE}
              </span>
            </div>
            <div>
              <span className="text-slate-400">Moves </span>
              <span className="font-display font-bold text-amber-400 tabular-nums">{moves}</span>
            </div>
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
        <div className="h-2.5 w-full rounded-full bg-[#182552] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="relative p-2.5 rounded-2xl bg-[#0D1634] border border-[#233267] shadow-2xl">
        <div className="grid grid-cols-7 gap-1.5">
          {board.map((row, r) =>
            row.map((val, c) => {
              const isSelected = selected && selected[0] === r && selected[1] === c;
              const info = FRUIT_TYPES[val];
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handleTileClick(r, c)}
                  aria-label={`${info.name} at row ${r + 1} column ${c + 1}`}
                  className={`h-11 w-11 sm:h-12 sm:w-12 rounded-xl flex items-center justify-center transition-transform cursor-pointer border ${
                    isSelected
                      ? 'border-amber-300 scale-110 shadow-lg shadow-amber-500/30 z-10'
                      : 'border-white/10 hover:scale-105'
                  }`}
                  style={{ backgroundColor: '#16224C' }}
                >
                  <FruitIcon kind={val} />
                </button>
              );
            }),
          )}
        </div>

        {status !== 'PLAYING' && (
          <div className="absolute inset-0 rounded-2xl bg-[#080E24]/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-display text-3xl font-extrabold text-white">
              {status === 'WON' ? 'Sweet Victory!' : 'Out of Moves'}
            </h3>
            <p className="mt-2 text-slate-300 tabular-nums">Score: {score.toLocaleString()}</p>
            <button
              type="button"
              onClick={reset}
              className="mt-5 px-7 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-display font-bold cursor-pointer"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-400">
        {lastCombo >= 2
          ? `Nice ${lastCombo}x cascade combo! Keep swapping adjacent fruits.`
          : 'Tap two neighboring fruits to swap and match 3 or more.'}
      </p>
    </div>
  );
};
