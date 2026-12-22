import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { sfx } from '../../lib/audio';

interface BlockMasterProps {
  onGameEnd: (result: { score: number; coinsEarned: number; won: boolean }) => void;
}

const SIZE = 8;
const BLOCK_COLORS = ['#38BDF8', '#A855F7', '#22C55E', '#F59E0B', '#EC4899', '#6366F1'];

interface Shape {
  id: string;
  cells: Array<[number, number]>;
  color: string;
}

const SHAPE_TEMPLATES: Array<Array<[number, number]>> = [
  [[0, 0]],
  [[0, 0], [0, 1]],
  [[0, 0], [1, 0]],
  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [1, 0], [1, 1]],
  [[0, 0], [1, 0], [1, 1]],
  [[0, 1], [1, 0], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [0, 3]],
];

function randomShapes(): Shape[] {
  return Array.from({ length: 3 }, (_, i) => ({
    id: `${Date.now()}-${i}-${Math.random()}`,
    cells: SHAPE_TEMPLATES[Math.floor(Math.random() * SHAPE_TEMPLATES.length)],
    color: BLOCK_COLORS[Math.floor(Math.random() * BLOCK_COLORS.length)],
  }));
}

function canPlace(board: Array<Array<string | null>>, shape: Shape, r0: number, c0: number): boolean {
  return shape.cells.every(([dr, dc]) => {
    const r = r0 + dr;
    const c = c0 + dc;
    return r >= 0 && r < SIZE && c >= 0 && c < SIZE && board[r][c] === null;
  });
}

function hasAnyMove(board: Array<Array<string | null>>, shapes: Shape[]): boolean {
  for (const shape of shapes) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (canPlace(board, shape, r, c)) return true;
      }
    }
  }
  return false;
}

export const BlockMaster: React.FC<BlockMasterProps> = ({ onGameEnd }) => {
  const [board, setBoard] = useState<Array<Array<string | null>>>(() =>
    Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => null)),
  );
  const [tray, setTray] = useState<Shape[]>(() => randomShapes());
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const [score, setScore] = useState(0);
  const [linesCleared, setLinesCleared] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const selectedShape = tray[selectedIdx] ?? null;

  const previewSet = useMemo(() => {
    const set = new Set<string>();
    if (!hoverCell || !selectedShape || gameOver) return set;
    const [hr, hc] = hoverCell;
    if (!canPlace(board, selectedShape, hr, hc)) return set;
    selectedShape.cells.forEach(([dr, dc]) => set.add(`${hr + dr},${hc + dc}`));
    return set;
  }, [board, hoverCell, selectedShape, gameOver]);

  const reset = () => {
    setBoard(Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => null)));
    setTray(randomShapes());
    setSelectedIdx(0);
    setScore(0);
    setLinesCleared(0);
    setGameOver(false);
    sfx.click();
  };

  const placeAt = (r0: number, c0: number) => {
    if (gameOver || !selectedShape) return;
    if (!canPlace(board, selectedShape, r0, c0)) {
      sfx.wrong();
      return;
    }

    const next = board.map((row) => [...row]);
    selectedShape.cells.forEach(([dr, dc]) => {
      next[r0 + dr][c0 + dc] = selectedShape.color;
    });

    // Detect full rows and columns
    const fullRows: number[] = [];
    const fullCols: number[] = [];
    for (let r = 0; r < SIZE; r++) {
      if (next[r].every((cell) => cell !== null)) fullRows.push(r);
    }
    for (let c = 0; c < SIZE; c++) {
      if (next.every((row) => row[c] !== null)) fullCols.push(c);
    }

    fullRows.forEach((r) => {
      for (let c = 0; c < SIZE; c++) next[r][c] = null;
    });
    fullCols.forEach((c) => {
      for (let r = 0; r < SIZE; r++) next[r][c] = null;
    });

    const cleared = fullRows.length + fullCols.length;
    const gained = selectedShape.cells.length * 10 + cleared * cleared * 120;
    const nextScore = score + gained;
    setBoard(next);
    setScore(nextScore);
    setLinesCleared((prev) => prev + cleared);

    if (cleared > 0) sfx.coin();
    else sfx.pop();

    let nextTray = tray.filter((_, idx) => idx !== selectedIdx);
    if (nextTray.length === 0) {
      nextTray = randomShapes();
    }
    setTray(nextTray);
    setSelectedIdx(0);

    if (!hasAnyMove(next, nextTray)) {
      setGameOver(true);
      sfx.blast();
      onGameEnd({
        score: nextScore,
        coinsEarned: Math.max(25, Math.min(240, Math.round(nextScore / 15))),
        won: nextScore >= 800,
      });
    }
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="w-full max-w-[384px] flex items-center justify-between text-sm">
        <div className="flex items-center gap-5">
          <div>
            <span className="text-slate-400">Score </span>
            <span className="font-display font-bold text-white tabular-nums">{score.toLocaleString()}</span>
          </div>
          <div>
            <span className="text-slate-400">Lines </span>
            <span className="font-display font-bold text-emerald-400 tabular-nums">{linesCleared}</span>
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

      {/* 8x8 Board */}
      <div className="relative p-2.5 rounded-2xl bg-[#0D1634] border border-[#233267] shadow-2xl">
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }}
          onMouseLeave={() => setHoverCell(null)}
        >
          {board.map((row, r) =>
            row.map((cell, c) => {
              const isPreview = previewSet.has(`${r},${c}`);
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onMouseEnter={() => setHoverCell([r, c])}
                  onClick={() => placeAt(r, c)}
                  aria-label={`Grid cell row ${r + 1} column ${c + 1}`}
                  className="h-9 w-9 sm:h-11 sm:w-11 rounded-lg transition-transform duration-100 cursor-pointer border border-white/5"
                  style={{
                    backgroundColor: cell ?? (isPreview ? selectedShape?.color : '#16224C'),
                    opacity: cell ? 1 : isPreview ? 0.55 : 1,
                    boxShadow: cell ? 'inset 0 2px 0 rgba(255,255,255,0.35)' : 'none',
                  }}
                />
              );
            }),
          )}
        </div>

        {gameOver && (
          <div className="absolute inset-0 rounded-2xl bg-[#080E24]/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-display text-3xl font-extrabold text-white">No More Moves</h3>
            <p className="mt-2 text-slate-300 tabular-nums">Final Score: {score.toLocaleString()}</p>
            <button
              type="button"
              onClick={reset}
              className="mt-5 px-7 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-display font-bold cursor-pointer"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* Shape tray */}
      <div className="flex items-center justify-center gap-3 flex-wrap">
        {tray.map((shape, idx) => {
          const maxR = Math.max(...shape.cells.map(([r]) => r)) + 1;
          const maxC = Math.max(...shape.cells.map(([, c]) => c)) + 1;
          const active = idx === selectedIdx;
          return (
            <button
              key={shape.id}
              type="button"
              onClick={() => {
                setSelectedIdx(idx);
                sfx.click();
              }}
              className={`min-w-[86px] min-h-[76px] p-3 rounded-xl border transition-all flex items-center justify-center cursor-pointer ${
                active
                  ? 'bg-[#1D2D66] border-violet-400 scale-105 shadow-lg shadow-violet-900/40'
                  : 'bg-[#111A3A] border-[#233267] hover:border-slate-500'
              }`}
            >
              <div
                className="grid gap-1"
                style={{ gridTemplateColumns: `repeat(${maxC}, 16px)` }}
              >
                {Array.from({ length: maxR * maxC }).map((_, i) => {
                  const r = Math.floor(i / maxC);
                  const c = i % maxC;
                  const filled = shape.cells.some(([sr, sc]) => sr === r && sc === c);
                  return (
                    <span
                      key={i}
                      className="h-4 w-4 rounded-[4px]"
                      style={{ backgroundColor: filled ? shape.color : 'transparent' }}
                    />
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-slate-400">Pick a shape below, then tap any open spot on the board to place it.</p>
    </div>
  );
};
