import React, { useMemo, useState } from 'react';
import { HelpCircle, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { DEFAULT_WORD_THEMES } from '../../data/catalog';
import { sfx } from '../../lib/audio';
import type { WordPackItem } from '../../types';

interface WordHuntProps {
  onGameEnd: (result: { score: number; coinsEarned: number; won: boolean }) => void;
}

const GRID_SIZE = 9;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

interface PlacedWord {
  word: string;
  clue: string;
  cells: Array<[number, number]>;
  direction: 'Horizontal' | 'Vertical' | 'Diagonal';
}

function buildPuzzle(words: WordPackItem[]): { grid: string[][]; placed: PlacedWord[] } {
  const grid: string[][] = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => ''),
  );
  const placed: PlacedWord[] = [];
  const dirs: Array<{ dr: number; dc: number; name: PlacedWord['direction'] }> = [
    { dr: 0, dc: 1, name: 'Horizontal' },
    { dr: 1, dc: 0, name: 'Vertical' },
    { dr: 1, dc: 1, name: 'Diagonal' },
  ];

  const sorted = [...words].sort((a, b) => b.word.length - a.word.length);

  for (const item of sorted) {
    const clean = item.word.toUpperCase().replace(/[^A-Z]/g, '');
    if (clean.length < 3 || clean.length > GRID_SIZE) continue;

    let success = false;
    for (let attempt = 0; attempt < 90 && !success; attempt++) {
      const dir = dirs[Math.floor(Math.random() * dirs.length)];
      const maxR = dir.dr === 0 ? GRID_SIZE - 1 : GRID_SIZE - clean.length;
      const maxC = dir.dc === 0 ? GRID_SIZE - 1 : GRID_SIZE - clean.length;
      const r0 = Math.floor(Math.random() * (maxR + 1));
      const c0 = Math.floor(Math.random() * (maxC + 1));

      let fits = true;
      const cells: Array<[number, number]> = [];
      for (let i = 0; i < clean.length; i++) {
        const r = r0 + dir.dr * i;
        const c = c0 + dir.dc * i;
        if (grid[r][c] !== '' && grid[r][c] !== clean[i]) {
          fits = false;
          break;
        }
        cells.push([r, c]);
      }

      if (fits) {
        cells.forEach(([r, c], i) => {
          grid[r][c] = clean[i];
        });
        placed.push({ word: clean, clue: item.clue, cells, direction: dir.name });
        success = true;
      }
    }
  }

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!grid[r][c]) {
        grid[r][c] = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
      }
    }
  }

  return { grid, placed };
}

export const WordHunt: React.FC<WordHuntProps> = ({ onGameEnd }) => {
  const [themeIndex, setThemeIndex] = useState(0);
  const [themeName, setThemeName] = useState(DEFAULT_WORD_THEMES[0].theme);
  const [customTopic, setCustomTopic] = useState('');
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [puzzle, setPuzzle] = useState(() => buildPuzzle(DEFAULT_WORD_THEMES[0].words));
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [selectedStart, setSelectedStart] = useState<[number, number] | null>(null);
  const [hintTier, setHintTier] = useState<number>(0);
  const [hintWord, setHintWord] = useState<string | null>(null);

  const foundCellSet = useMemo(() => {
    const set = new Set<string>();
    puzzle.placed
      .filter((p) => foundWords.includes(p.word))
      .forEach((p) => p.cells.forEach(([r, c]) => set.add(`${r},${c}`)));
    return set;
  }, [puzzle.placed, foundWords]);

  const activeHintObj = puzzle.placed.find((p) => p.word === hintWord && !foundWords.includes(p.word)) ?? null;

  const hintHighlightSet = useMemo(() => {
    const set = new Set<string>();
    if (!activeHintObj) return set;
    if (hintTier >= 2) {
      set.add(`${activeHintObj.cells[0][0]},${activeHintObj.cells[0][1]}`);
    }
    if (hintTier >= 4) {
      activeHintObj.cells.forEach(([r, c]) => set.add(`${r},${c}`));
    }
    return set;
  }, [activeHintObj, hintTier]);

  const resetWithWords = (name: string, words: WordPackItem[]) => {
    setThemeName(name);
    setPuzzle(buildPuzzle(words));
    setFoundWords([]);
    setSelectedStart(null);
    setHintTier(0);
    setHintWord(null);
    setErrorMsg(null);
  };

  const handleNextTheme = () => {
    const next = (themeIndex + 1) % DEFAULT_WORD_THEMES.length;
    setThemeIndex(next);
    resetWithWords(DEFAULT_WORD_THEMES[next].theme, DEFAULT_WORD_THEMES[next].words);
    sfx.click();
  };

  const handleAiTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    const topic = customTopic.trim() || 'Space Adventure';
    setGenerating(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/trivia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'words', topic }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not generate a custom word board right now.');
        return;
      }
      resetWithWords(data.theme || topic, data.words);
      sfx.success();
    } catch {
      setErrorMsg('Network issue reaching the AI puzzle builder.');
    } finally {
      setGenerating(false);
    }
  };

  const handleHint = () => {
    const remaining = puzzle.placed.filter((p) => !foundWords.includes(p.word));
    if (!remaining.length) return;
    if (!activeHintObj) {
      setHintWord(remaining[0].word);
      setHintTier(1);
    } else {
      setHintTier((t) => Math.min(4, t + 1));
    }
    sfx.click();
  };

  const handleCellTap = (r: number, c: number) => {
    if (!selectedStart) {
      setSelectedStart([r, c]);
      sfx.click();
      return;
    }

    const [sr, sc] = selectedStart;
    if (sr === r && sc === c) {
      setSelectedStart(null);
      return;
    }

    const match = puzzle.placed.find((p) => {
      if (foundWords.includes(p.word)) return false;
      const first = p.cells[0];
      const last = p.cells[p.cells.length - 1];
      return (
        (first[0] === sr && first[1] === sc && last[0] === r && last[1] === c) ||
        (first[0] === r && first[1] === c && last[0] === sr && last[1] === sc)
      );
    });

    setSelectedStart(null);

    if (match) {
      const nextFound = [...foundWords, match.word];
      setFoundWords(nextFound);
      if (hintWord === match.word) {
        setHintWord(null);
        setHintTier(0);
      }
      sfx.coin();

      if (nextFound.length === puzzle.placed.length) {
        sfx.success();
        onGameEnd({ score: nextFound.length * 150, coinsEarned: 140, won: true });
      }
    } else {
      sfx.wrong();
    }
  };

  const allFound = foundWords.length === puzzle.placed.length && puzzle.placed.length > 0;

  return (
    <div className="flex flex-col items-center gap-5 w-full">
      {/* AI Custom Theme bar */}
      <form onSubmit={handleAiTheme} className="w-full max-w-[680px] flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={customTopic}
          onChange={(e) => setCustomTopic(e.target.value)}
          placeholder="Ask AI for any theme (e.g., Dinosaurs, Baking, Music)..."
          className="flex-1 rounded-xl bg-[#0D1634] border border-[#233267] px-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-400"
        />
        <button
          type="submit"
          disabled={generating}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
        >
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          <span>New AI Board</span>
        </button>
      </form>

      {errorMsg && (
        <p className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800/60 px-4 py-2 rounded-xl">
          {errorMsg}
        </p>
      )}

      <div className="w-full max-w-[740px] flex flex-col lg:flex-row items-start justify-center gap-6">
        {/* Large-print accessible grid */}
        <div className="w-full lg:w-auto flex flex-col items-center gap-3">
          <div className="w-full flex items-center justify-between text-sm">
            <span className="font-display font-bold text-white">
              {themeName} · {foundWords.length}/{puzzle.placed.length} found
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleHint}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>Hint</span>
              </button>
              <button
                type="button"
                onClick={handleNextTheme}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#182552] hover:bg-[#233267] text-white text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Swap</span>
              </button>
            </div>
          </div>

          <div className="p-2.5 rounded-2xl bg-[#F8FAFC] text-slate-900 shadow-2xl border border-slate-200">
            <div className="grid grid-cols-9 gap-1">
              {puzzle.grid.map((row, r) =>
                row.map((letter, c) => {
                  const key = `${r},${c}`;
                  const isFound = foundCellSet.has(key);
                  const isStart = selectedStart && selectedStart[0] === r && selectedStart[1] === c;
                  const isHint = hintHighlightSet.has(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleCellTap(r, c)}
                      className={`h-9 w-9 sm:h-11 sm:w-11 rounded-lg font-display font-bold text-base sm:text-xl flex items-center justify-center transition-colors cursor-pointer ${
                        isStart
                          ? 'bg-violet-600 text-white shadow-md'
                          : isFound
                            ? 'bg-emerald-500 text-white'
                            : isHint
                              ? 'bg-amber-300 text-slate-950'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-900'
                      }`}
                    >
                      {letter}
                    </button>
                  );
                }),
              )}
            </div>
          </div>

          {activeHintObj && (
            <p className="text-xs text-amber-300 text-center max-w-md">
              Hint {hintTier}/4 for <strong>{activeHintObj.word}</strong>: {activeHintObj.direction}
              {hintTier >= 3 ? ` · Starts on row ${activeHintObj.cells[0][0] + 1}, col ${activeHintObj.cells[0][1] + 1}` : ''}
            </p>
          )}
        </div>

        {/* Word list */}
        <div className="w-full lg:w-64 space-y-2.5">
          <h4 className="font-display font-bold text-sm text-slate-300">Words to Find</h4>
          <ul className="space-y-2">
            {puzzle.placed.map((item) => {
              const found = foundWords.includes(item.word);
              return (
                <li
                  key={item.word}
                  className={`rounded-xl px-3.5 py-2 border transition-colors ${
                    found
                      ? 'bg-emerald-950/50 border-emerald-700/50 text-emerald-300 line-through'
                      : 'bg-[#111A3A] border-[#233267] text-white'
                  }`}
                >
                  <div className="font-display font-bold text-sm tracking-wide">{item.word}</div>
                  <div className="text-xs text-slate-400 no-underline">{item.clue}</div>
                </li>
              );
            })}
          </ul>
          {allFound && (
            <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/50 p-3 text-center">
              <p className="font-display font-bold text-emerald-300">Every word found!</p>
              <button
                type="button"
                onClick={handleNextTheme}
                className="mt-2 px-4 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold cursor-pointer"
              >
                Next Board
              </button>
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-400">Tap the first letter and then the last letter of a word to highlight it.</p>
    </div>
  );
};
