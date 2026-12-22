export type AppTab = 'home' | 'games' | 'wheel' | 'tasks' | 'wallet' | 'profile';

export type GameCategory = 'All' | 'Arcade' | 'Puzzle' | 'Action' | 'Word & Trivia' | 'Family';

export type GameId =
  | 'bubble-galaxy'
  | 'block-master'
  | 'fruit-blast'
  | 'space-racer'
  | 'word-hunt'
  | 'memory-flip'
  | 'sky-catch'
  | 'brain-quest'
  | 'lucky-wheel';

export interface GameMeta {
  id: GameId;
  title: string;
  subtitle: string;
  description: string;
  category: Exclude<GameCategory, 'All'>;
  rating: number;
  coinReward: number;
  duration: string;
  ageLabel: string;
  difficulty: 'Easy' | 'Medium' | 'Dynamic';
  featured?: boolean;
  tags: string[];
  accentHex: string;
  searchProfile: string;
}

export interface SearchMatch {
  id: GameId;
  similarity: number;
  title: string;
  category: string;
}

export interface SearchResponse {
  matches: SearchMatch[];
  mode: 'semantic' | 'multimodal';
  queryLabel: string;
}

export interface AiRecommendation {
  headline: string;
  summary: string;
  dailyChallenge: string;
  picks: Array<{
    gameId: GameId;
    reason: string;
  }>;
}

export interface TriviaQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  funFact: string;
}

export interface WordPackItem {
  word: string;
  clue: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  category: 'Daily' | 'Play' | 'Social';
  coinReward: number;
  target: number;
  progressKey:
    | 'dailyCheckIn'
    | 'gamesPlayed'
    | 'wheelSpins'
    | 'smartSearches'
    | 'triviaCompleted'
    | 'inviteShared';
  actionTab: AppTab;
  actionLabel: string;
  claimed: boolean;
}

export interface TransactionItem {
  id: string;
  title: string;
  amountLabel: string;
  kind: 'coin_in' | 'cash_in' | 'redeem';
  timestamp: string;
}

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  coinCost: number;
  cashEquivalent: number;
  category: 'Avatar' | 'Voucher' | 'Boost';
  badgeText: string;
}

export interface PlayerState {
  playerName: string;
  avatarId: 'astro' | 'sunny' | 'berry' | 'crystal';
  coins: number;
  cashBalance: number;
  energy: number;
  maxEnergy: number;
  freeSpins: number;
  streakDays: number;
  lastCheckInDate: string | null;
  adFreeUntil: number | null;
  highScores: Partial<Record<GameId, number>>;
  gamesPlayedCount: number;
  wheelSpinsCount: number;
  smartSearchCount: number;
  triviaCompletedCount: number;
  inviteSharedCount: number;
  claimedTaskIds: string[];
  unlockedRewards: string[];
  transactions: TransactionItem[];
  soundEnabled: boolean;
}
