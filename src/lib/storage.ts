import type { PlayerState } from '../types';

const STORAGE_KEY = 'gameearn_player_state_v1';

export const getTodayString = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

export const createInitialPlayerState = (): PlayerState => ({
  playerName: 'Champion',
  avatarId: 'astro',
  coins: 1250,
  cashBalance: 12.5,
  energy: 5,
  maxEnergy: 5,
  freeSpins: 3,
  streakDays: 7,
  lastCheckInDate: null,
  adFreeUntil: null,
  highScores: {
    'bubble-galaxy': 12450,
    'block-master': 1840,
    'fruit-blast': 960,
    'space-racer': 1420,
  },
  gamesPlayedCount: 0,
  wheelSpinsCount: 0,
  smartSearchCount: 0,
  triviaCompletedCount: 0,
  inviteSharedCount: 0,
  claimedTaskIds: [],
  unlockedRewards: [],
  transactions: [
    {
      id: 'tx-welcome-1',
      title: 'Welcome Arcade Bonus',
      amountLabel: '+1,000 Coins',
      kind: 'coin_in',
      timestamp: 'Today, just now',
    },
    {
      id: 'tx-welcome-2',
      title: 'Starter Reward Credit',
      amountLabel: '+$12.50',
      kind: 'cash_in',
      timestamp: 'Demo starter balance',
    },
  ],
  soundEnabled: true,
});

export function loadPlayerState(): PlayerState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialPlayerState();
    const parsed = JSON.parse(raw) as Partial<PlayerState>;
    return {
      ...createInitialPlayerState(),
      ...parsed,
      highScores: {
        ...createInitialPlayerState().highScores,
        ...(parsed.highScores ?? {}),
      },
      transactions: Array.isArray(parsed.transactions)
        ? parsed.transactions.slice(0, 40)
        : createInitialPlayerState().transactions,
      claimedTaskIds: Array.isArray(parsed.claimedTaskIds) ? parsed.claimedTaskIds : [],
      unlockedRewards: Array.isArray(parsed.unlockedRewards) ? parsed.unlockedRewards : [],
    };
  } catch {
    return createInitialPlayerState();
  }
}

export function savePlayerState(state: PlayerState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export const formatTimestamp = (): string => {
  const now = new Date();
  return `Today, ${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
};
