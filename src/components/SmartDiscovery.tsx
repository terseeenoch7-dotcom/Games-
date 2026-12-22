import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Search, Sparkles, X } from 'lucide-react';
import type { AiRecommendation, GameId, SearchMatch, SearchResponse } from '../types';
import { sfx } from '../lib/audio';

interface SmartDiscoveryProps {
  onMatches: (matches: SearchMatch[] | null, label: string) => void;
  onRecommendation: (rec: AiRecommendation | null) => void;
  onLaunchGame: (id: GameId) => void;
  onSearchUsed: () => void;
  recommendation: AiRecommendation | null;
}

const MOOD_PROMPTS = [
  'Calm puzzle for relaxing',
  'Fast action reflex game',
  'Fun game for kids and grandparents',
  'Colorful popping bubbles',
];

export const SmartDiscovery: React.FC<SmartDiscoveryProps> = ({
  onMatches,
  onRecommendation,
  onLaunchGame,
  onSearchUsed,
  recommendation,
}) => {
  const [query, setQuery] = useState('');
  const [selectedImage, setSelectedImage] = useState<{
    name: string;
    base64: string;
    mimeType: string;
    previewUrl: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [recLoading, setRecLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const [activeMode, setActiveMode] = useState<'semantic' | 'multimodal' | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const runSearch = async (textOverride?: string) => {
    const q = (textOverride ?? query).trim();
    if (!q && !selectedImage) {
      setErrorMsg('Type a mood or game idea, or add an image to match games.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    sfx.click();

    try {
      const res = await fetch('/api/games/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          imageBase64: selectedImage?.base64,
          imageMimeType: selectedImage?.mimeType,
        }),
      });
      const data = (await res.json()) as SearchResponse & { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || 'Smart search could not run right now.');
        return;
      }
      onMatches(data.matches, data.queryLabel);
      setActiveLabel(data.queryLabel);
      setActiveMode(data.mode);
      onSearchUsed();

      // Follow up with concise Gemini Concierge recommendation
      setRecLoading(true);
      try {
        const recRes = await fetch('/api/ai/recommend', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mood: data.queryLabel,
            ageGroup: 'kids and adults',
            topMatches: data.matches.slice(0, 3).map((m) => m.id),
          }),
        });
        const recData = await recRes.json();
        if (recRes.ok && recData.headline) {
          onRecommendation(recData as AiRecommendation);
        }
      } catch {
        // Optional concierge blurb
      } finally {
        setRecLoading(false);
      }
    } catch {
      setErrorMsg('Network issue reaching smart search.');
    } finally {
      setLoading(false);
    }
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please choose a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 3_500_000) {
      setErrorMsg('Please choose an image smaller than 3.5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : '';
      setSelectedImage({
        name: file.name,
        base64,
        mimeType: file.type,
        previewUrl: result,
      });
      setErrorMsg(null);
    };
    reader.readAsDataURL(file);
  };

  const clearAll = () => {
    setQuery('');
    setSelectedImage(null);
    setActiveLabel(null);
    setActiveMode(null);
    setErrorMsg(null);
    onMatches(null, '');
    onRecommendation(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="rounded-3xl bg-[#111A3A] border border-[#233267] p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-violet-400" />
            <span>Smart Game Finder</span>
          </h3>
          <p className="text-xs text-slate-400">
            Describe a mood, who is playing, or upload a photo to rank the closest games.
          </p>
        </div>
        {(activeLabel || selectedImage) && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-semibold text-slate-400 hover:text-white flex items-center gap-1 self-start sm:self-center cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>Clear match</span>
          </button>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runSearch();
        }}
        className="flex flex-col sm:flex-row gap-2.5"
      >
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try: relaxing word puzzle, space adventure, bright fruit match..."
            className="w-full rounded-xl bg-[#080E24] border border-[#233267] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-400"
          />
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleImagePick}
          className="hidden"
        />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-3.5 py-2.5 rounded-xl bg-[#182552] hover:bg-[#233267] border border-[#2B3E7E] text-sm font-medium text-slate-200 flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <ImagePlus className="h-4 w-4 text-sky-400" />
            <span>Image</span>
          </button>

          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-display font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span>Match Games</span>
          </button>
        </div>
      </form>

      {selectedImage && (
        <div className="flex items-center gap-3 rounded-xl bg-[#080E24] border border-[#233267] p-2.5">
          <img
            src={selectedImage.previewUrl}
            alt="Selected search vibe"
            referrerPolicy="no-referrer"
            className="h-12 w-12 rounded-lg object-cover border border-white/10"
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-white truncate">{selectedImage.name}</p>
            <p className="text-[11px] text-slate-400">Visual match ready for multimodal ranking</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedImage(null);
              if (fileRef.current) fileRef.current.value = '';
            }}
            aria-label="Remove uploaded image"
            className="h-8 w-8 rounded-lg hover:bg-[#182552] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Quick mood prompts */}
      <div className="flex flex-wrap items-center gap-2">
        {MOOD_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => {
              setQuery(prompt);
              void runSearch(prompt);
            }}
            className="px-3 py-1.5 rounded-lg bg-[#0B122C] hover:bg-[#182552] border border-[#233267] text-xs text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            {prompt}
          </button>
        ))}
      </div>

      {errorMsg && (
        <p className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800/60 px-3.5 py-2.5 rounded-xl">
          {errorMsg}
        </p>
      )}

      {/* Active match status & Gemini Concierge */}
      {activeLabel && (
        <div className="pt-2 border-t border-[#233267] space-y-3">
          <p className="text-xs text-sky-300">
            Ranked games by {activeMode === 'multimodal' ? 'visual + text similarity' : 'semantic similarity'} for{' '}
            <strong className="text-white">“{activeLabel}”</strong>
          </p>

          {recLoading && (
            <p className="text-xs text-slate-400 flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-400" />
              <span>Preparing personalized picks...</span>
            </p>
          )}

          {recommendation && (
            <div className="rounded-2xl bg-gradient-to-r from-[#172154] to-[#231B54] border border-violet-500/35 p-4 space-y-2.5">
              <div>
                <h4 className="font-display font-bold text-white text-base">{recommendation.headline}</h4>
                <p className="text-xs sm:text-sm text-slate-200 mt-0.5">{recommendation.summary}</p>
              </div>
              <p className="text-xs text-amber-300">
                Today&apos;s fun goal: {recommendation.dailyChallenge}
              </p>
              {recommendation.picks.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {recommendation.picks.map((pick) => (
                    <button
                      key={pick.gameId}
                      type="button"
                      onClick={() => onLaunchGame(pick.gameId)}
                      className="px-3 py-1.5 rounded-lg bg-violet-600/90 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                    >
                      Play {pick.gameId.replace('-', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
