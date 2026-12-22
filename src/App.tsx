import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Copy,
  Flame,
  Gamepad2,
  Gift,
  Home,
  ListChecks,
  Play,
  RotateCcw,
  Star,
  Trophy,
  User,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react';
import { GAMES_CATALOG, INITIAL_TASKS, REWARD_SHOP } from './data/catalog';
import type {
  AiRecommendation,
  AppTab,
  GameCategory,
  GameId,
  GameMeta,
  PlayerState,
  SearchMatch,
  TaskItem,
} from './types';
import { sfx } from './lib/audio';
import { formatTimestamp, getTodayString, loadPlayerState, savePlayerState } from './lib/storage';
import { BrandMark, GameCoverArt, PlayerAvatar, TreasureChestArt } from './components/GameArtwork';
import { GameStage } from './components/GameStage';
import { LuckySkyWheel } from './components/games/LuckySkyWheel';
import { SmartDiscovery } from './components/SmartDiscovery';

const CATEGORIES: GameCategory[] = ['All', 'Arcade', 'Puzzle', 'Action', 'Word & Trivia', 'Family'];

export default function App() {
  const [player, setPlayer] = useState<PlayerState>(() => loadPlayerState());
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [activeGameId, setActiveGameId] = useState<GameId | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<GameCategory>('All');
  const [taskFilter, setTaskFilter] = useState<'All' | 'Daily' | 'Play' | 'Social'>('All');
  const [searchMatches, setSearchMatches] = useState<SearchMatch[] | null>(null);
  const [recommendation, setRecommendation] = useState<AiRecommendation | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);

  useEffect(() => {
    savePlayerState(player);
    sfx.enabled = player.soundEnabled;
  }, [player]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const today = getTodayString();
  const checkedInToday = player.lastCheckInDate === today;

  const pushTransaction = (
    prev: PlayerState,
    title: string,
    amountLabel: string,
    kind: 'coin_in' | 'cash_in' | 'redeem',
  ) => [
    {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      amountLabel,
      kind,
      timestamp: formatTimestamp(),
    },
    ...prev.transactions.slice(0, 39),
  ];

  const handleDailyCheckIn = () => {
    if (checkedInToday) {
      showToast('Already checked in today! Come back tomorrow.');
      return;
    }
    sfx.success();
    setPlayer((prev) => ({
      ...prev,
      coins: prev.coins + 100,
      freeSpins: prev.freeSpins + 1,
      streakDays: prev.streakDays + 1,
      lastCheckInDate: today,
      transactions: pushTransaction(prev, 'Daily Check-In Bonus', '+100 Coins', 'coin_in'),
    }));
    showToast('Checked in! +100 Coins and +1 Lucky Wheel spin.');
  };

  const handleGameEnd = (
    game: GameMeta,
    result: { score: number; coinsEarned: number; won: boolean; isTrivia?: boolean },
  ) => {
    setPlayer((prev) => {
      const prevBest = prev.highScores[game.id] ?? 0;
      const nextBest = Math.max(prevBest, result.score);
      return {
        ...prev,
        coins: prev.coins + result.coinsEarned,
        gamesPlayedCount: prev.gamesPlayedCount + 1,
        triviaCompletedCount: prev.triviaCompletedCount + (result.isTrivia ? 1 : 0),
        highScores: { ...prev.highScores, [game.id]: nextBest },
        transactions: pushTransaction(prev, `${game.title} Reward`, `+${result.coinsEarned} Coins`, 'coin_in'),
      };
    });
  };

  const handleWheelPrize = (prize: {
    label: string;
    kind: 'coins' | 'cash' | 'energy' | 'spin';
    value: number;
  }) => {
    setPlayer((prev) => {
      const nextSpins = Math.max(0, prev.freeSpins - 1) + (prize.kind === 'spin' ? prize.value : 0);
      return {
        ...prev,
        freeSpins: nextSpins,
        wheelSpinsCount: prev.wheelSpinsCount + 1,
        coins: prev.coins + (prize.kind === 'coins' ? prize.value : 0),
        cashBalance: Number((prev.cashBalance + (prize.kind === 'cash' ? prize.value : 0)).toFixed(2)),
        energy: Math.min(prev.maxEnergy, prev.energy + (prize.kind === 'energy' ? prize.value : 0)),
        transactions: pushTransaction(
          prev,
          'Lucky Sky Wheel Prize',
          prize.kind === 'cash' ? `+$${prize.value.toFixed(2)}` : `+${prize.label}`,
          prize.kind === 'cash' ? 'cash_in' : 'coin_in',
        ),
      };
    });
  };

  const handleGrantBonusSpin = () => {
    setPlayer((prev) => ({
      ...prev,
      freeSpins: prev.freeSpins + 1,
    }));
    showToast('Bonus spin unlocked! Ready to spin again.');
  };

  const tasksWithProgress: Array<TaskItem & { progress: number; completed: boolean }> = useMemo(
    () =>
      INITIAL_TASKS.map((t) => {
        let progress = 0;
        switch (t.progressKey) {
          case 'dailyCheckIn':
            progress = checkedInToday ? 1 : 0;
            break;
          case 'gamesPlayed':
            progress = player.gamesPlayedCount;
            break;
          case 'wheelSpins':
            progress = player.wheelSpinsCount;
            break;
          case 'smartSearches':
            progress = player.smartSearchCount;
            break;
          case 'triviaCompleted':
            progress = player.triviaCompletedCount;
            break;
          case 'inviteShared':
            progress = player.inviteSharedCount;
            break;
        }
        const claimed = player.claimedTaskIds.includes(t.id);
        return {
          ...t,
          progress: Math.min(t.target, progress),
          completed: progress >= t.target,
          claimed,
        };
      }),
    [player, checkedInToday],
  );

  const handleClaimTask = (task: TaskItem) => {
    if (player.claimedTaskIds.includes(task.id)) return;
    sfx.coin();
    setPlayer((prev) => ({
      ...prev,
      coins: prev.coins + task.coinReward,
      claimedTaskIds: [...prev.claimedTaskIds, task.id],
      transactions: pushTransaction(prev, `Task: ${task.title}`, `+${task.coinReward} Coins`, 'coin_in'),
    }));
    showToast(`Claimed +${task.coinReward} Coins for ${task.title}!`);
  };

  const handleRedeem = (itemId: string) => {
    const item = REWARD_SHOP.find((r) => r.id === itemId);
    if (!item) return;
    if (player.coins < item.coinCost) {
      sfx.wrong();
      showToast(`Need ${item.coinCost - player.coins} more coins to redeem ${item.title}.`);
      return;
    }
    sfx.success();
    setPlayer((prev) => ({
      ...prev,
      coins: prev.coins - item.coinCost,
      cashBalance: Number((prev.cashBalance + item.cashEquivalent).toFixed(2)),
      freeSpins: prev.freeSpins + (item.id === 'energy-pack' ? 2 : 0),
      unlockedRewards: prev.unlockedRewards.includes(item.id)
        ? prev.unlockedRewards
        : [...prev.unlockedRewards, item.id],
      transactions: pushTransaction(prev, `Redeemed: ${item.title}`, `-${item.coinCost} Coins`, 'redeem'),
    }));
    showToast(`Enjoy your ${item.title}!`);
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // Fallback ignored inside restricted iframe
    }
    setInviteCopied(true);
    setPlayer((prev) => ({ ...prev, inviteSharedCount: prev.inviteSharedCount + 1 }));
    sfx.coin();
    showToast('Invite link copied! Share it with friends and family.');
    window.setTimeout(() => setInviteCopied(false), 2400);
  };

  const launchGame = (id: GameId) => {
    sfx.click();
    if (id === 'lucky-wheel') {
      setActiveGameId(null);
      setActiveTab('wheel');
      return;
    }
    setActiveGameId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateTab = (tab: AppTab) => {
    sfx.click();
    setActiveGameId(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayedGames = useMemo(() => {
    const matchMap = new Map(searchMatches?.map((m) => [m.id, m.similarity]) ?? []);
    const base = categoryFilter === 'All' ? GAMES_CATALOG : GAMES_CATALOG.filter((g) => g.category === categoryFilter);
    const enriched = base.map((g) => ({ game: g, matchPct: matchMap.get(g.id) ?? null }));
    if (searchMatches) {
      enriched.sort((a, b) => (b.matchPct ?? 0) - (a.matchPct ?? 0));
    }
    return enriched;
  }, [categoryFilter, searchMatches]);

  const activeGame = activeGameId ? GAMES_CATALOG.find((g) => g.id === activeGameId) ?? null : null;
  const featuredGames = GAMES_CATALOG.filter((g) => g.featured);
  const claimableCount = tasksWithProgress.filter((t) => t.completed && !t.claimed).length;

  const navItems: Array<{ id: AppTab; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'Home', icon: <Home className="h-5 w-5" /> },
    { id: 'games', label: 'Games', icon: <Gamepad2 className="h-5 w-5" /> },
    { id: 'tasks', label: 'Tasks', icon: <ListChecks className="h-5 w-5" /> },
    { id: 'wallet', label: 'Wallet', icon: <Wallet className="h-5 w-5" /> },
    { id: 'profile', label: 'Profile', icon: <User className="h-5 w-5" /> },
  ];

  const renderGameCard = (game: GameMeta, matchPct?: number | null) => (
    <article
      key={game.id}
      className="group rounded-2xl bg-[#111A3A] border border-[#233267] hover:border-violet-400/70 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 shadow-lg"
    >
      <div className="relative overflow-hidden bg-[#0D1634]">
        <GameCoverArt gameId={game.id} className="w-full h-40 transition-transform duration-300 group-hover:scale-105" />
      </div>
      <div className="p-4 flex-1 flex flex-col gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-white leading-snug">{game.title}</h3>
          <p className="mt-1 text-xs text-slate-400 leading-relaxed">{game.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300 tabular-nums mt-auto">
          <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {game.rating.toFixed(1)}
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>{game.category}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-amber-300 font-semibold">+{game.coinReward} Coins</span>
          {matchPct !== null && matchPct !== undefined && (
            <>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-sky-300 font-semibold">{matchPct}% match</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => launchGame(game.id)}
          className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-purple-500 hover:from-violet-500 hover:to-purple-400 text-white font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>Play</span>
        </button>
      </div>
    </article>
  );

  return (
    <div className="min-h-screen bg-[#080E24] text-[#F4F7FF] flex flex-col pb-20 md:pb-10">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#080E24]/92 backdrop-blur-md border-b border-[#1D2B5A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Title */}
          <button
            type="button"
            onClick={() => navigateTab('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandMark className="h-8 w-8 shrink-0" />
            <span className="font-display text-xl font-extrabold tracking-tight bg-gradient-to-r from-sky-300 via-violet-300 to-purple-400 bg-clip-text text-transparent">
              GameEarn
            </span>
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => {
              const active = !activeGame && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-amber-300 border-amber-400 font-semibold'
                      : 'text-slate-300 border-transparent hover:text-white'
                  }`}
                >
                  {item.label}
                  {item.id === 'tasks' && claimableCount > 0 ? ` (${claimableCount})` : ''}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary action */}
          <button
            type="button"
            onClick={() => navigateTab('wheel')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-amber-950 font-display font-bold text-xs sm:text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            Spin Wheel
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeGame ? (
          <GameStage
            game={activeGame}
            coins={player.coins}
            freeSpins={player.freeSpins}
            highScore={player.highScores[activeGame.id] ?? 0}
            soundEnabled={player.soundEnabled}
            onToggleSound={() => setPlayer((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
            onBack={() => setActiveGameId(null)}
            onGameEnd={(res) => handleGameEnd(activeGame, res)}
            onWheelPrize={handleWheelPrize}
            onGrantBonusSpin={handleGrantBonusSpin}
          />
        ) : activeTab === 'wheel' ? (
          <div className="max-w-4xl mx-auto space-y-4">
            <LuckySkyWheel
              coins={player.coins}
              freeSpins={player.freeSpins}
              onClose={() => navigateTab('home')}
              onPrizeWon={handleWheelPrize}
              onGrantBonusSpin={handleGrantBonusSpin}
            />
          </div>
        ) : activeTab === 'home' ? (
          <div className="space-y-8">
            {/* Greeting & Balances Strip */}
            <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <PlayerAvatar
                  avatarId={player.avatarId}
                  crystalUnlocked={player.unlockedRewards.includes('avatar-crystal')}
                  className="h-14 w-14"
                />
                <div>
                  <p className="text-sm text-slate-400">Welcome back,</p>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    {player.playerName}
                  </h1>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1 lg:max-w-2xl">
                <div className="rounded-2xl bg-[#111A3A] border border-[#233267] p-4">
                  <div className="text-xs text-slate-400">Play Coins</div>
                  <div className="mt-1 font-display text-xl font-extrabold text-amber-400 tabular-nums">
                    {player.coins.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#111A3A] border border-[#233267] p-4">
                  <div className="text-xs text-slate-400">Demo Credit</div>
                  <div className="mt-1 font-display text-xl font-extrabold text-emerald-400 tabular-nums">
                    ${player.cashBalance.toFixed(2)}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#111A3A] border border-[#233267] p-4">
                  <div className="text-xs text-slate-400">Daily Streak</div>
                  <div className="mt-1 font-display text-xl font-extrabold text-orange-300 tabular-nums flex items-center gap-1.5">
                    <Flame className="h-4 w-4 text-orange-400" />
                    {player.streakDays} Days
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDailyCheckIn}
                  className={`rounded-2xl border p-4 text-left transition-colors cursor-pointer ${
                    checkedInToday
                      ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-300'
                      : 'bg-gradient-to-br from-amber-500/20 to-violet-600/20 border-amber-400/50 hover:border-amber-300 text-white'
                  }`}
                >
                  <div className="text-xs opacity-80">{checkedInToday ? 'Checked In' : 'Daily Gift'}</div>
                  <div className="mt-1 font-display text-base font-extrabold">
                    {checkedInToday ? 'Claimed ✓' : 'Claim +100'}
                  </div>
                </button>
              </div>
            </section>

            {/* Hero Banner matching GameEarn screenshot */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#2D1B8E] via-[#4C2AB5] to-[#1D3B9E] border border-violet-400/30 p-6 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl">
              <div className="max-w-xl space-y-3 text-center md:text-left">
                <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-[1.08] text-balance">
                  Dream Big, Play More, Collect Rewards
                </h2>
                <p className="text-sm sm:text-base text-violet-100/90 max-w-lg">
                  Jump into colorful arcade classics, calm brain puzzles, AI trivia packs, and the sunlit Lucky Sky Wheel—built for kids, families, and adults alike.
                </p>
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigateTab('games')}
                    className="px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-display font-extrabold text-sm transition-colors cursor-pointer"
                  >
                    Browse All 9 Games
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTab('wheel')}
                    className="px-6 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-display font-bold text-sm transition-colors cursor-pointer"
                  >
                    Lucky Sky Wheel ({player.freeSpins} spins)
                  </button>
                </div>
              </div>
              <div className="shrink-0 animate-float-gentle">
                <TreasureChestArt className="w-48 h-36 sm:w-60 sm:h-44 drop-shadow-2xl" />
              </div>
            </section>

            {/* Featured Games */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-white">Featured Games</h2>
                <button
                  type="button"
                  onClick={() => navigateTab('games')}
                  className="text-sm font-semibold text-sky-300 hover:text-white transition-colors cursor-pointer"
                >
                  See all games →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {featuredGames.concat(GAMES_CATALOG.slice(2, 4)).map((g) => renderGameCard(g))}
              </div>
            </section>

            {/* Smart Discovery right on Home */}
            <section>
              <SmartDiscovery
                onMatches={(m) => setSearchMatches(m)}
                onRecommendation={setRecommendation}
                recommendation={recommendation}
                onLaunchGame={launchGame}
                onSearchUsed={() => setPlayer((p) => ({ ...p, smartSearchCount: p.smartSearchCount + 1 }))}
              />
            </section>

            {/* Quick Actions Row */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={handleDailyCheckIn}
                className="rounded-2xl bg-[#111A3A] hover:bg-[#16234D] border border-[#233267] p-5 flex items-center gap-4 text-left transition-colors cursor-pointer"
              >
                <div className="h-12 w-12 rounded-2xl bg-emerald-500/15 flex items-center justify-center text-emerald-400 shrink-0">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <div className="font-display font-bold text-white">Daily Check-In</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {checkedInToday ? 'Collected today' : '+100 Coins + 1 Free Spin'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => navigateTab('wheel')}
                className="rounded-2xl bg-[#111A3A] hover:bg-[#16234D] border border-[#233267] p-5 flex items-center gap-4 text-left transition-colors cursor-pointer"
              >
                <div className="h-12 w-12 rounded-2xl bg-amber-500/15 flex items-center justify-center text-amber-400 shrink-0">
                  <Gift className="h-6 w-6" />
                </div>
                <div>
                  <div className="font-display font-bold text-white">Lucky Sky Wheel</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {player.freeSpins} spins ready under the clouds
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={handleCopyInvite}
                className="rounded-2xl bg-[#111A3A] hover:bg-[#16234D] border border-[#233267] p-5 flex items-center gap-4 text-left transition-colors cursor-pointer"
              >
                <div className="h-12 w-12 rounded-2xl bg-violet-500/15 flex items-center justify-center text-violet-400 shrink-0">
                  <Copy className="h-6 w-6" />
                </div>
                <div>
                  <div className="font-display font-bold text-white">
                    {inviteCopied ? 'Link Copied!' : 'Invite Friends'}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">Share for a +500 Coin social task</div>
                </div>
              </button>
            </section>
          </div>
        ) : activeTab === 'games' ? (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-extrabold text-white">Games Library</h1>
                <p className="text-sm text-slate-400 mt-1">
                  Nine ready-to-play arcade, puzzle, word, and family favorites.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 bg-[#111A3A] border border-[#233267] p-1 rounded-xl">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <SmartDiscovery
              onMatches={(m) => setSearchMatches(m)}
              onRecommendation={setRecommendation}
              recommendation={recommendation}
              onLaunchGame={launchGame}
              onSearchUsed={() => setPlayer((p) => ({ ...p, smartSearchCount: p.smartSearchCount + 1 }))}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {displayedGames.map(({ game, matchPct }) => renderGameCard(game, matchPct))}
            </div>
          </div>
        ) : activeTab === 'tasks' ? (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-extrabold text-white">Daily Tasks &amp; Quests</h1>
                <p className="text-sm text-slate-400 mt-1">
                  Complete fun play goals to collect extra coins and bonus wheel spins.
                </p>
              </div>
              <div className="flex items-center gap-1 bg-[#111A3A] border border-[#233267] p-1 rounded-xl">
                {(['All', 'Daily', 'Play', 'Social'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setTaskFilter(cat)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      taskFilter === cat ? 'bg-violet-600 text-white' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {tasksWithProgress
                .filter((t) => taskFilter === 'All' || t.category === taskFilter)
                .map((task) => {
                  const pct = Math.min(100, Math.round((task.progress / task.target) * 100));
                  return (
                    <div
                      key={task.id}
                      className="rounded-2xl bg-[#111A3A] border border-[#233267] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-lg font-bold text-white">{task.title}</h3>
                          <span className="text-xs text-slate-400">· {task.category}</span>
                        </div>
                        <p className="text-sm text-slate-400">{task.description}</p>
                        <div className="flex items-center gap-3 pt-1">
                          <div className="h-2 flex-1 max-w-xs rounded-full bg-[#080E24] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs text-slate-300 tabular-nums">
                            {task.progress}/{task.target}
                          </span>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <span className="font-display font-bold text-amber-400 tabular-nums">
                          +{task.coinReward} Coins
                        </span>
                        {task.claimed ? (
                          <span className="px-4 py-2 rounded-xl bg-emerald-950/60 border border-emerald-700/50 text-emerald-300 text-xs font-bold">
                            Claimed ✓
                          </span>
                        ) : task.completed ? (
                          <button
                            type="button"
                            onClick={() => handleClaimTask(task)}
                            className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-display font-bold cursor-pointer"
                          >
                            Claim Reward
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (task.id === 'daily-check-in') handleDailyCheckIn();
                              else if (task.id === 'invite-friends') void handleCopyInvite();
                              else navigateTab(task.actionTab);
                            }}
                            className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-display font-bold cursor-pointer"
                          >
                            {task.actionLabel}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        ) : activeTab === 'wallet' ? (
          <div className="max-w-5xl mx-auto space-y-8">
            <div>
              <h1 className="font-display text-3xl font-extrabold text-white">My Wallet</h1>
              <p className="text-sm text-slate-400 mt-1">
                Track your play coins, demo reward credits, and recent game payouts.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="rounded-3xl bg-gradient-to-br from-[#2C1F6E] to-[#141D42] border border-violet-400/30 p-6 flex items-center justify-between">
                <div>
                  <div className="text-sm text-violet-200">Play Coins</div>
                  <div className="mt-1 font-display text-4xl font-extrabold text-white tabular-nums">
                    {player.coins.toLocaleString()}
                  </div>
                  <div className="mt-2 text-xs text-slate-300">100 Coins = $1.00 demo reward credit</div>
                </div>
                <div className="h-14 w-14 rounded-2xl bg-amber-400/20 flex items-center justify-center text-amber-400">
                  <Coins className="h-8 w-8" />
                </div>
              </div>

              <div className="rounded-3xl bg-gradient-to-br from-[#0F4C46] to-[#10263D] border border-emerald-400/30 p-6 flex items-center justify-between">
                <div>
                  <div className="text-sm text-emerald-200">Demo Reward Balance</div>
                  <div className="mt-1 font-display text-4xl font-extrabold text-white tabular-nums">
                    ${player.cashBalance.toFixed(2)}
                  </div>
                  <div className="mt-2 text-xs text-slate-300">Simulated in-app credits for family fun</div>
                </div>
                <div className="h-14 w-14 rounded-2xl bg-emerald-400/20 flex items-center justify-center text-emerald-400">
                  <Trophy className="h-8 w-8" />
                </div>
              </div>
            </div>

            {/* Reward Shop */}
            <section className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-white">Rewards Shop</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {REWARD_SHOP.map((item) => {
                  const unlocked = item.id === 'avatar-crystal' && player.unlockedRewards.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-[#111A3A] border border-[#233267] p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display font-bold text-white text-lg">{item.title}</h3>
                          <span className="text-xs text-amber-300 font-semibold">{item.badgeText}</span>
                        </div>
                        <p className="mt-1 text-sm text-slate-400">{item.description}</p>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-display font-bold text-amber-400 tabular-nums">
                          {item.coinCost.toLocaleString()} Coins
                        </span>
                        <button
                          type="button"
                          disabled={unlocked}
                          onClick={() => handleRedeem(item.id)}
                          className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-300 text-amber-950 font-display font-bold text-xs cursor-pointer"
                        >
                          {unlocked ? 'Unlocked' : 'Redeem'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Recent Transactions */}
            <section className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-white">Recent Activity</h2>
              <div className="rounded-2xl bg-[#111A3A] border border-[#233267] divide-y divide-[#1D2B5A]">
                {player.transactions.slice(0, 10).map((tx) => (
                  <div key={tx.id} className="px-5 py-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold text-sm text-white">{tx.title}</div>
                      <div className="text-xs text-slate-400">{tx.timestamp}</div>
                    </div>
                    <div
                      className={`font-display font-bold text-sm tabular-nums ${
                        tx.kind === 'redeem'
                          ? 'text-rose-300'
                          : tx.kind === 'cash_in'
                            ? 'text-emerald-400'
                            : 'text-amber-400'
                      }`}
                    >
                      {tx.amountLabel}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-6">
            <h1 className="font-display text-3xl font-extrabold text-white">Player Profile</h1>

            <div className="rounded-3xl bg-[#111A3A] border border-[#233267] p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                <PlayerAvatar
                  avatarId={player.avatarId}
                  crystalUnlocked={player.unlockedRewards.includes('avatar-crystal')}
                  className="h-20 w-20"
                />
                <div className="flex-1 space-y-2">
                  <label htmlFor="player-name" className="block text-xs text-slate-400">
                    Display Name
                  </label>
                  <input
                    id="player-name"
                    type="text"
                    maxLength={24}
                    value={player.playerName}
                    onChange={(e) => setPlayer((p) => ({ ...p, playerName: e.target.value || 'Champion' }))}
                    className="w-full max-w-xs rounded-xl bg-[#080E24] border border-[#233267] px-3.5 py-2 text-white font-display font-bold focus:outline-none focus:border-violet-400"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs text-slate-400">Choose Avatar</div>
                <div className="flex flex-wrap gap-3">
                  {(['astro', 'sunny', 'berry', 'crystal'] as const).map((av) => (
                    <button
                      key={av}
                      type="button"
                      onClick={() => {
                        setPlayer((p) => ({ ...p, avatarId: av }));
                        sfx.click();
                      }}
                      className={`p-1.5 rounded-2xl border transition-all cursor-pointer ${
                        player.avatarId === av ? 'border-amber-400 bg-[#182552]' : 'border-[#233267] hover:border-slate-500'
                      }`}
                    >
                      <PlayerAvatar avatarId={av} className="h-12 w-12" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#233267]">
                <button
                  type="button"
                  onClick={() => setPlayer((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
                  className="px-4 py-2.5 rounded-xl bg-[#182552] hover:bg-[#233267] text-sm font-semibold text-white flex items-center gap-2 cursor-pointer"
                >
                  {player.soundEnabled ? <Volume2 className="h-4 w-4 text-emerald-400" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
                  <span>Sound {player.soundEnabled ? 'On' : 'Off'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white flex items-center gap-2 cursor-pointer"
                >
                  <Copy className="h-4 w-4" />
                  <span>{inviteCopied ? 'Invite Copied!' : 'Copy Invite Link'}</span>
                </button>
              </div>
            </div>

            {/* Personal High Scores */}
            <div className="rounded-2xl bg-[#111A3A] border border-[#233267] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-white">Best Scores</h2>
                <button
                  type="button"
                  onClick={() => {
                    window.localStorage.removeItem('gameearn_player_state_v1');
                    setPlayer(loadPlayerState());
                    showToast('Progress reset to starter arcade values.');
                  }}
                  className="text-xs text-slate-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Progress</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {GAMES_CATALOG.filter((g) => g.id !== 'lucky-wheel').map((g) => (
                  <div
                    key={g.id}
                    className="rounded-xl bg-[#0B122C] border border-[#1D2B5A] px-4 py-3 flex items-center justify-between text-sm"
                  >
                    <span className="text-slate-300">{g.title}</span>
                    <span className="font-display font-bold text-amber-300 tabular-nums">
                      {(player.highScores[g.id] ?? 0).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Quiet Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 animate-pop-in rounded-xl bg-slate-900 border border-amber-400/50 px-5 py-2.5 text-sm font-semibold text-white shadow-2xl whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      {/* Mobile Bottom Navigation (matches screenshot 2, <=60px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-15 bg-[#0A112A]/95 backdrop-blur-md border-t border-[#1D2B5A] grid grid-cols-5"
      >
        {navItems.map((item) => {
          const active = !activeGame && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
                active ? 'text-amber-400' : 'text-slate-400'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
