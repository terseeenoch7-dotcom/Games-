import React, { useState } from 'react';
import { CheckCircle2, Loader2, Sparkles, XCircle } from 'lucide-react';
import { DEFAULT_TRIVIA_PACK } from '../../data/catalog';
import { sfx } from '../../lib/audio';
import type { TriviaQuestion } from '../../types';

interface BrainQuestProps {
  onGameEnd: (result: { score: number; coinsEarned: number; won: boolean; isTrivia?: boolean }) => void;
}

const TOPICS = ['Animals & Nature', 'Outer Space', 'Food & Sweets', 'Sports & Games', 'Science Magic', 'World Wonder'];

export const BrainQuest: React.FC<BrainQuestProps> = ({ onGameEnd }) => {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [difficulty, setDifficulty] = useState<'Kids' | 'Family' | 'Genius'>('Family');
  const [questions, setQuestions] = useState<TriviaQuestion[]>(DEFAULT_TRIVIA_PACK);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const current = questions[index];

  const loadAiPack = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/trivia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'trivia', topic, difficulty }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.questions)) {
        setErrorMsg(data.error || 'Could not generate a new trivia pack right now.');
        return;
      }
      setQuestions(data.questions);
      setIndex(0);
      setSelected(null);
      setScore(0);
      setCorrectCount(0);
      setFinished(false);
      sfx.success();
    } catch {
      setErrorMsg('Network issue reaching the AI quiz creator.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (optIdx: number) => {
    if (selected !== null || !current) return;
    setSelected(optIdx);
    const isRight = optIdx === current.correctIndex;
    if (isRight) {
      setScore((s) => s + 200);
      setCorrectCount((c) => c + 1);
      sfx.coin();
    } else {
      sfx.wrong();
    }
  };

  const handleNext = () => {
    if (index + 1 >= questions.length) {
      setFinished(true);
      const finalCoins = 60 + correctCount * 35;
      sfx.success();
      onGameEnd({ score, coinsEarned: finalCoins, won: correctCount >= 3, isTrivia: true });
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
      sfx.click();
    }
  };

  return (
    <div className="w-full max-w-[620px] mx-auto space-y-5">
      {/* Topic & Difficulty selector */}
      <div className="rounded-2xl bg-[#111A3A] border border-[#233267] p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopic(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                topic === t ? 'bg-violet-600 text-white' : 'bg-[#182552] text-slate-300 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 bg-[#0D1634] p-1 rounded-xl">
            {(['Kids', 'Family', 'Genius'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDifficulty(lvl)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  difficulty === lvl ? 'bg-amber-400 text-amber-950' : 'text-slate-300'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={loadAiPack}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>Generate Fresh AI Quiz</span>
          </button>
        </div>

        {errorMsg && (
          <p className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800/60 px-3 py-2 rounded-xl">
            {errorMsg}
          </p>
        )}
      </div>

      {/* Question Card */}
      {!finished && current ? (
        <div className="rounded-2xl bg-[#111A3A] border border-[#233267] p-6 space-y-5 shadow-xl">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              Question {index + 1} of {questions.length}
            </span>
            <span className="font-semibold text-amber-400 tabular-nums">Score {score}</span>
          </div>

          <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
            {current.question}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {current.options.map((opt, idx) => {
              const chosen = selected === idx;
              const isCorrect = idx === current.correctIndex;
              let style = 'bg-[#182552] border-[#233267] hover:border-violet-400 text-white';
              if (selected !== null) {
                if (isCorrect) style = 'bg-emerald-900/60 border-emerald-400 text-emerald-100';
                else if (chosen) style = 'bg-rose-900/60 border-rose-400 text-rose-100';
                else style = 'bg-[#121C40] border-[#233267] text-slate-400';
              }
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selected !== null}
                  onClick={() => handleAnswer(idx)}
                  className={`p-4 rounded-xl border text-left text-sm font-semibold transition-all flex items-center justify-between gap-2 cursor-pointer ${style}`}
                >
                  <span>{opt}</span>
                  {selected !== null && isCorrect && <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />}
                  {selected !== null && chosen && !isCorrect && <XCircle className="h-5 w-5 text-rose-400 shrink-0" />}
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <div className="animate-pop-in rounded-xl bg-[#0D1634] border border-[#233267] p-4 space-y-3">
              <p className="text-sm text-slate-200">
                <strong className={selected === current.correctIndex ? 'text-emerald-400' : 'text-amber-300'}>
                  {selected === current.correctIndex ? 'Awesome! ' : 'Fun fact: '}
                </strong>
                {current.funFact}
              </p>
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-display font-bold cursor-pointer"
              >
                {index + 1 >= questions.length ? 'Finish Quiz' : 'Next Question'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-[#111A3A] border border-[#233267] p-8 text-center space-y-4">
          <h3 className="font-display text-3xl font-extrabold text-white">Quiz Complete!</h3>
          <p className="text-slate-300 tabular-nums">
            You got <strong className="text-emerald-400">{correctCount} / {questions.length}</strong> right for{' '}
            <strong className="text-amber-400">{score} points</strong>.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={loadAiPack}
              disabled={loading}
              className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-display font-bold cursor-pointer"
            >
              {loading ? 'Creating...' : 'Play Fresh AI Round'}
            </button>
            <button
              type="button"
              onClick={() => {
                setIndex(0);
                setSelected(null);
                setScore(0);
                setCorrectCount(0);
                setFinished(false);
              }}
              className="px-6 py-2.5 rounded-xl bg-[#182552] hover:bg-[#233267] text-white font-display font-bold cursor-pointer"
            >
              Replay Same Pack
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
