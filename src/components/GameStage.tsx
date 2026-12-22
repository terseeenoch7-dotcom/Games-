import React, { useState } from 'react';
import { ArrowLeft, Coins, Loader2, Sparkles, Trophy, Volume2, VolumeX } from 'lucide-react';
import type { GameMeta } from '../types';
import { BubbleGalaxy } from './games/BubbleGalaxy';
import { BlockMaster } from './games/BlockMaster';
import { FruitBlast } from './games/FruitBlast';
import { SpaceRacer } from './games/SpaceRacer';
import { WordHunt } from './games/WordHunt';
import { MemoryFlip } from './games/MemoryFlip';
import { SkyCatch } from './games/SkyCatch';
import { BrainQuest } from './games/BrainQuest';
import { LuckySkyWheel } from './games/LuckySkyWheel';

interface GameStageProps {
  game: GameMeta;
  coins: number;
  freeSpins: number;
  highScore: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBack: () => void;
  onGameEnd: (result: { score: number; coinsEarned: number; won: boolean; isTrivia?: boolean }) => void;
  onWheelPrize: (prize: { label: string; kind: 'coins' | 'cash' | 'energy' | 'spin'; value: number }) => void;
  onGrantBonusSpin: () => void;
}

export const GameStage: React.FC<GameStageProps> = ({
  game,
  coins,
  freeSpins,
  highScore,
  soundEnabled,
  onToggleSound,
  onBack,
  onGameEnd,
  onWheelPrize,
  onGrantBonusSpin,
}) => {
  const [lastResult, setLastResult] = useState<{ score: number; coinsEarned: number; won: boolean } | null>(null);
  const [coachMessage, setCoachMessage] = useState<string | null>(null);
  const [coachLoading, setCoachLoading] = useState(false);

  const handleEnd = async (result: { score: number; coinsEarned: number; won: boolean; isTrivia?: boolean }) => {
    setLastResult(result);
    onGameEnd(result);

    setCoachLoading(true);
    setCoachMessage(null);
    try {
      const res = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameTitle: game.title,
          score: result.score,
          bestScore: highScore,
          coinsEarned: result.coinsEarned,
          won: result.won,
        }),
      });
      const data = await res.json();
      if (res.ok && data.message) {
        setCoachMessage(data.message);
      }
    } catch {
      // Quietly omit optional coach blurb if offline
    } finally {
      setCoachLoading(false);
    }
  };

  if (game.id === 'lucky-wheel') {
    return (
      <div className="max-w-4xl mx-auto">
        <LuckySkyWheel
          coins={coins}
          freeSpins={freeSpins}
          onClose={onBack}
          onPrizeWon={onWheelPrize}
          onGrantBonusSpin={onGrantBonusSpin}
        />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Clean focused game HUD bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#233267]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="h-10 w-10 rounded-xl bg-[#111A3A] hover:bg-[#182552] border border-[#233267] flex items-center justify-center text-white transition-colors cursor-pointer"
            aria-label="Back to Games"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold text-white leading-tight">{game.title}</h1>
            <p className="text-xs text-slate-400">
              {game.category} · {game.ageLabel} · Best {highScore.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl bg-[#111A3A] border border-[#233267] px-3.5 py-2 text-sm font-semibold text-amber-300 tabular-nums">
            <Coins className="h-4 w-4 text-amber-400" />
            <span>{coins.toLocaleString()}</span>
          </div>
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            className="h-10 w-10 rounded-xl bg-[#111A3A] hover:bg-[#182552] border border-[#233267] flex items-center justify-center text-white cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5 text-slate-400" />}
          </button>
        </div>
      </div>

      {/* Reward & AI Coach banner when a round completes */}
      {lastResult && (
        <div className="animate-pop-in rounded-2xl bg-[#111A3A] border border-amber-400/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-400/15 flex items-center justify-center text-amber-400 shrink-0">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display font-bold text-white text-sm sm:text-base tabular-nums">
                +{lastResult.coinsEarned} Coins earned · Score {lastResult.score.toLocaleString()}
              </p>
              {coachLoading ? (
                <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Getting your arcade tip...</span>
                </p>
              ) : coachMessage ? (
                <p className="text-xs sm:text-sm text-sky-200 mt-0.5 flex items-start gap-1.5">
                  <Sparkles className="h-4 w-4 text-violet-400 shrink-0 mt-0.5" />
                  <span>{coachMessage}</span>
                </p>
              ) : (
                <p className="text-xs text-slate-400 mt-0.5">Play another round anytime to beat your personal best.</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLastResult(null)}
            className="text-xs font-semibold text-slate-400 hover:text-white cursor-pointer self-end sm:self-center"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Active Game Arena */}
      <div className="rounded-3xl bg-[#0D1530] border border-[#233267] p-4 sm:p-8 flex flex-col items-center justify-center min-h-[540px]">
        {game.id === 'bubble-galaxy' && <BubbleGalaxy onGameEnd={handleEnd} />}
        {game.id === 'block-master' && <BlockMaster onGameEnd={handleEnd} />}
        {game.id === 'fruit-blast' && <FruitBlast onGameEnd={handleEnd} />}
        {game.id === 'space-racer' && <SpaceRacer onGameEnd={handleEnd} />}
        {game.id === 'word-hunt' && <WordHunt onGameEnd={handleEnd} />}
        {game.id === 'memory-flip' && <MemoryFlip onGameEnd={handleEnd} />}
        {game.id === 'sky-catch' && <SkyCatch onGameEnd={handleEnd} />}
        {game.id === 'brain-quest' && <BrainQuest onGameEnd={handleEnd} />}
      </div>
    </div>
  );
};
