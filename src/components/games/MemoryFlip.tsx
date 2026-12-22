import React, { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { sfx } from '../../lib/audio';

interface MemoryFlipProps {
  onGameEnd: (result: { score: number; coinsEarned: number; won: boolean }) => void;
}

const DECKS: Record<'Animals' | 'Space' | 'Treats', Array<{ label: string; color: string; symbol: string }>> = {
  Animals: [
    { label: 'Cat', color: '#F97316', symbol: '🐱' },
    { label: 'Dog', color: '#EAB308', symbol: '🐶' },
    { label: 'Fox', color: '#EA580C', symbol: '🦊' },
    { label: 'Panda', color: '#64748B', symbol: '🐼' },
    { label: 'Frog', color: '#22C55E', symbol: '🐸' },
    { label: 'Owl', color: '#8B5CF6', symbol: '🦉' },
    { label: 'Bear', color: '#B45309', symbol: '🐻' },
    { label: 'Bunny', color: '#EC4899', symbol: '🐰' },
  ],
  Space: [
    { label: 'Rocket', color: '#38BDF8', symbol: '🚀' },
    { label: 'Moon', color: '#FACC15', symbol: '🌙' },
    { label: 'Planet', color: '#A855F7', symbol: '🪐' },
    { label: 'Star', color: '#F59E0B', symbol: '⭐' },
    { label: 'Comet', color: '#22D3EE', symbol: '☄️' },
    { label: 'UFO', color: '#10B981', symbol: '🛸' },
    { label: 'Sun', color: '#FB923C', symbol: '☀️' },
    { label: 'Spark', color: '#EC4899', symbol: '✨' },
  ],
  Treats: [
    { label: 'Berry', color: '#EF4444', symbol: '🍓' },
    { label: 'Donut', color: '#EC4899', symbol: '🍩' },
    { label: 'Cone', color: '#38BDF8', symbol: '🍦' },
    { label: 'Cupcake', color: '#A855F7', symbol: '🧁' },
    { label: 'Cookie', color: '#D97706', symbol: '🍪' },
    { label: 'Watermelon', color: '#22C55E', symbol: '🍉' },
    { label: 'Cherry', color: '#F43F5E', symbol: '🍒' },
    { label: 'Honey', color: '#F59E0B', symbol: '🍯' },
  ],
};

interface CardItem {
  uid: string;
  pairId: number;
  label: string;
  color: string;
  symbol: string;
}

function buildDeck(deckName: keyof typeof DECKS, pairCount: number): CardItem[] {
  const source = DECKS[deckName].slice(0, pairCount);
  const doubled = [...source, ...source].map((item, idx) => ({
    uid: `${deckName}-${idx}-${Math.random()}`,
    pairId: idx % pairCount,
    ...item,
  }));
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

export const MemoryFlip: React.FC<MemoryFlipProps> = ({ onGameEnd }) => {
  const [deckName, setDeckName] = useState<keyof typeof DECKS>('Animals');
  const [pairCount, setPairCount] = useState<6 | 8>(6);
  const [cards, setCards] = useState<CardItem[]>(() => buildDeck('Animals', 6));
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  const startNew = (nextDeck = deckName, nextPairs = pairCount) => {
    setDeckName(nextDeck);
    setPairCount(nextPairs);
    setCards(buildDeck(nextDeck, nextPairs));
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setLocked(false);
    sfx.click();
  };

  useEffect(() => {
    if (flipped.length !== 2) return;
    setLocked(true);
    const [aUid, bUid] = flipped;
    const cardA = cards.find((c) => c.uid === aUid);
    const cardB = cards.find((c) => c.uid === bUid);

    if (cardA && cardB && cardA.pairId === cardB.pairId) {
      const nextMatched = [...matched, cardA.pairId];
      setMatched(nextMatched);
      setFlipped([]);
      setLocked(false);
      sfx.coin();

      if (nextMatched.length === pairCount) {
        const finalScore = Math.max(200, pairCount * 200 - moves * 18);
        sfx.success();
        onGameEnd({ score: finalScore, coinsEarned: pairCount === 8 ? 140 : 100, won: true });
      }
    } else {
      sfx.wrong();
      const id = window.setTimeout(() => {
        setFlipped([]);
        setLocked(false);
      }, 650);
      return () => window.clearTimeout(id);
    }
  }, [flipped, cards, matched, pairCount, moves, onGameEnd]);

  const handleFlip = (card: CardItem) => {
    if (locked || flipped.includes(card.uid) || matched.includes(card.pairId)) return;
    sfx.pop();
    const nextFlipped = [...flipped, card.uid];
    setFlipped(nextFlipped);
    if (nextFlipped.length === 2) setMoves((m) => m + 1);
  };

  const won = matched.length === pairCount;

  return (
    <div className="flex flex-col items-center gap-5 w-full">
      <div className="w-full max-w-[460px] flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-1 bg-[#111A3A] border border-[#233267] p-1 rounded-xl">
          {(['Animals', 'Space', 'Treats'] as const).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => startNew(name, pairCount)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                deckName === name ? 'bg-pink-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => startNew(deckName, pairCount === 6 ? 8 : 6)}
            className="px-3 py-1.5 rounded-lg bg-[#182552] hover:bg-[#233267] text-xs font-semibold text-white cursor-pointer"
          >
            {pairCount === 6 ? 'Easy (12)' : 'Classic (16)'}
          </button>
          <button
            type="button"
            onClick={() => startNew()}
            aria-label="Restart memory game"
            className="h-8 w-8 rounded-lg bg-[#182552] hover:bg-[#233267] flex items-center justify-center text-white cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-6 text-sm">
        <span className="text-slate-400">
          Pairs <strong className="text-white tabular-nums">{matched.length}/{pairCount}</strong>
        </span>
        <span className="text-slate-400">
          Moves <strong className="text-amber-400 tabular-nums">{moves}</strong>
        </span>
      </div>

      <div
        className={`grid gap-3 w-full max-w-[440px] ${pairCount === 8 ? 'grid-cols-4' : 'grid-cols-4'}`}
      >
        {cards.map((card) => {
          const isOpen = flipped.includes(card.uid) || matched.includes(card.pairId);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(card)}
              aria-label={isOpen ? card.label : 'Hidden card'}
              className="perspective-card h-24 sm:h-28 w-full cursor-pointer"
            >
              <div className={`flip-inner relative h-full w-full ${isOpen ? 'is-flipped' : ''}`}>
                <div className="flip-face absolute inset-0 rounded-2xl bg-gradient-to-br from-pink-500 to-violet-700 border-2 border-white/25 flex items-center justify-center shadow-lg">
                  <span className="font-display font-extrabold text-2xl text-white/90">?</span>
                </div>
                <div
                  className="flip-face flip-back absolute inset-0 rounded-2xl bg-white border-2 flex flex-col items-center justify-center shadow-lg"
                  style={{ borderColor: card.color }}
                >
                  <span className="text-3xl sm:text-4xl" role="img" aria-label={card.label}>
                    {card.symbol}
                  </span>
                  <span className="mt-1 text-[11px] font-bold text-slate-700">{card.label}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {won && (
        <div className="text-center">
          <p className="font-display font-bold text-emerald-400">
            All pairs matched in {moves} moves!
          </p>
          <button
            type="button"
            onClick={() => startNew()}
            className="mt-2 px-6 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-display font-bold cursor-pointer"
          >
            Play Again
          </button>
        </div>
      )}
    </div>
  );
};
