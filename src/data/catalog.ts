import type { GameMeta, RewardItem, TaskItem } from '../types';

export const GAMES_CATALOG: GameMeta[] = [
  {
    id: 'bubble-galaxy',
    title: 'Bubble Galaxy',
    subtitle: 'Aim, match, and burst glowing cosmic gems',
    description:
      'Line up sparkling bubble clusters with precision bank shots off the crystalline walls. Clear big groups to drop bonus chains and rack up cosmic combos.',
    category: 'Arcade',
    rating: 4.9,
    coinReward: 150,
    duration: '2–5 min',
    ageLabel: 'All ages',
    difficulty: 'Easy',
    featured: true,
    tags: ['bubbles', 'shooter', 'colorful', 'relaxing', 'gems', 'space', 'aiming', 'combo'],
    accentHex: '#8B5CF6',
    searchProfile:
      'Bubble Galaxy arcade shooter colorful glowing bubbles popping match 3 aiming wall bounce relaxing crystal space gems cosmic fun for kids and adults casual high score combos',
  },
  {
    id: 'block-master',
    title: 'Block Master',
    subtitle: 'Fit jewel shapes and clear full lines',
    description:
      'Arrange gleaming polyomino gem blocks across an 8x8 board. Fill complete rows or columns to trigger satisfying line blasts and multiply your streak.',
    category: 'Puzzle',
    rating: 4.8,
    coinReward: 150,
    duration: '3–8 min',
    ageLabel: 'All ages',
    difficulty: 'Medium',
    featured: true,
    tags: ['blocks', 'tetris', 'grid', 'strategy', 'logic', 'calm', 'brain'],
    accentHex: '#6366F1',
    searchProfile:
      'Block Master spatial grid puzzle jewel cubes tetris style fitting shapes clearing rows and columns calm strategic thinking relaxing brain teaser no timer',
  },
  {
    id: 'fruit-blast',
    title: 'Fruit Blast',
    subtitle: 'Swap juicy fruits for sweet cascade combos',
    description:
      'Match three or more crisp fruits—strawberries, citrus, berries, kiwi, and golden peaches—before your moves run out to reach each level target.',
    category: 'Puzzle',
    rating: 4.7,
    coinReward: 120,
    duration: '2–4 min',
    ageLabel: 'All ages',
    difficulty: 'Easy',
    tags: ['fruit', 'match-3', 'swap', 'sweet', 'candy', 'colorful', 'cheerful'],
    accentHex: '#F97316',
    searchProfile:
      'Fruit Blast match 3 swap puzzle juicy strawberry orange grape kiwi peach colorful sweet cascade combos cheerful playful casual game for children and families',
  },
  {
    id: 'space-racer',
    title: 'Space Racer',
    subtitle: 'Steer past asteroids and collect star coins',
    description:
      'Pilot a nimble star cruiser down three neon sky-lanes. Dodge tumbling asteroids, snatch magnetic shields, and boost through golden coin trails.',
    category: 'Action',
    rating: 4.8,
    coinReward: 200,
    duration: '1–4 min',
    ageLabel: 'Ages 6+',
    difficulty: 'Dynamic',
    tags: ['rocket', 'racing', 'fast', 'reflex', 'dodge', 'stars', 'spaceship'],
    accentHex: '#0EA5E9',
    searchProfile:
      'Space Racer fast action spaceship runner arcade racing dodging asteroids steering lanes collecting coins boosts adrenaline reflex speed game exciting sci-fi',
  },
  {
    id: 'word-hunt',
    title: 'Word Hunt',
    subtitle: 'Large-print word search with helpful hints',
    description:
      'Find hidden words across crisp, easy-to-read letter grids. Use our 4-step hint ladder anytime, or ask Gemini to craft a brand-new themed word board.',
    category: 'Word & Trivia',
    rating: 4.9,
    coinReward: 130,
    duration: '3–6 min',
    ageLabel: 'Kids & seniors',
    difficulty: 'Easy',
    tags: ['words', 'reading', 'calm', 'accessible', 'hints', 'ai', 'vocabulary'],
    accentHex: '#10B981',
    searchProfile:
      'Word Hunt calm relaxing word search puzzle large readable letters grandparents seniors kids family educational vocabulary spelling hints AI custom themes animals ocean baking',
  },
  {
    id: 'memory-flip',
    title: 'Memory Flip',
    subtitle: 'Match playful picture pairs at your own pace',
    description:
      'Flip bright illustrated cards to uncover matching pairs across Animals, Space, Arcade, and Sweets decks. Choose Easy, Classic, or Master boards.',
    category: 'Family',
    rating: 4.8,
    coinReward: 110,
    duration: '1–3 min',
    ageLabel: 'Kids & family',
    difficulty: 'Easy',
    tags: ['memory', 'cards', 'matching', 'kids', 'animals', 'gentle', 'brain'],
    accentHex: '#EC4899',
    searchProfile:
      'Memory Flip card matching pairs game young children kids toddlers gentle calm visual memory training animals space icons sweets cute fun colorful easy',
  },
  {
    id: 'sky-catch',
    title: 'Sky Catch',
    subtitle: 'Catch falling coins and star gems in the clouds',
    description:
      'Glide your golden basket across a sunny sky to catch raining coins, sparkles, and heart refills while dodging grumpy storm clouds.',
    category: 'Arcade',
    rating: 4.7,
    coinReward: 140,
    duration: '1–3 min',
    ageLabel: 'All ages',
    difficulty: 'Easy',
    tags: ['sky', 'clouds', 'basket', 'catch', 'sunny', 'coins', 'quick'],
    accentHex: '#38BDF8',
    searchProfile:
      'Sky Catch sunny bright blue clouds basket catching falling golden coins stars hearts cheerful reflex casual mini game kids friendly happy daytime',
  },
  {
    id: 'brain-quest',
    title: 'Brain Quest',
    subtitle: 'Fresh AI trivia rounds on any topic you pick',
    description:
      'Challenge yourself or the whole living room with brand-new trivia questions created on demand—from dinosaurs and outer space to movies and sports.',
    category: 'Word & Trivia',
    rating: 4.9,
    coinReward: 180,
    duration: '2–5 min',
    ageLabel: 'All ages',
    difficulty: 'Dynamic',
    tags: ['trivia', 'quiz', 'facts', 'learning', 'ai', 'family', 'knowledge'],
    accentHex: '#A855F7',
    searchProfile:
      'Brain Quest AI trivia quiz challenge knowledge fun facts learning family game night smart animals science space movies sports music multiplayer feeling',
  },
  {
    id: 'lucky-wheel',
    title: 'Lucky Sky Wheel',
    subtitle: 'Spin the sunlit golden wheel for bonus prizes',
    description:
      'Take a joyful spin beneath the floating clouds! Win extra Coins, bonus Energy, Reward Credits, Ad-Free boost time, or the $5.00 Demo Jackpot.',
    category: 'Family',
    rating: 4.9,
    coinReward: 500,
    duration: '30 sec',
    ageLabel: 'All ages',
    difficulty: 'Easy',
    tags: ['wheel', 'spin', 'bonus', 'sky', 'clouds', 'daily', 'jackpot', 'coins'],
    accentHex: '#F59E0B',
    searchProfile:
      'Lucky Sky Wheel daily bonus spin wheel golden sky blue clouds prize jackpot coins cash energy celebration casual luck game cheerful instant reward',
  },
];

export const INITIAL_TASKS: Omit<TaskItem, 'claimed'>[] = [
  {
    id: 'daily-check-in',
    title: 'Daily Check-In',
    description: 'Stop by today to keep your streak glowing and grab bonus coins.',
    category: 'Daily',
    coinReward: 100,
    target: 1,
    progressKey: 'dailyCheckIn',
    actionTab: 'home',
    actionLabel: 'Check In',
  },
  {
    id: 'play-three',
    title: 'Play 3 Casual Games',
    description: 'Finish any three arcade, puzzle, or word rounds to unlock a treasure bonus.',
    category: 'Play',
    coinReward: 250,
    target: 3,
    progressKey: 'gamesPlayed',
    actionTab: 'games',
    actionLabel: 'Play Games',
  },
  {
    id: 'spin-wheel',
    title: 'Spin the Lucky Sky Wheel',
    description: 'Give the golden sky wheel at least one spin for extra rewards.',
    category: 'Daily',
    coinReward: 150,
    target: 1,
    progressKey: 'wheelSpins',
    actionTab: 'wheel',
    actionLabel: 'Spin Now',
  },
  {
    id: 'smart-discovery',
    title: 'Try Smart Search Match',
    description: 'Search by mood, activity, or image to discover your best game match.',
    category: 'Play',
    coinReward: 200,
    target: 1,
    progressKey: 'smartSearches',
    actionTab: 'games',
    actionLabel: 'Explore',
  },
  {
    id: 'trivia-round',
    title: 'Complete a Brain Quest',
    description: 'Finish a 5-question AI trivia pack and learn something surprising.',
    category: 'Play',
    coinReward: 300,
    target: 1,
    progressKey: 'triviaCompleted',
    actionTab: 'games',
    actionLabel: 'Start Quiz',
  },
  {
    id: 'invite-friends',
    title: 'Invite Friends & Family',
    description: 'Copy your play link to invite friends for friendly score battles.',
    category: 'Social',
    coinReward: 500,
    target: 1,
    progressKey: 'inviteShared',
    actionTab: 'profile',
    actionLabel: 'Copy Link',
  },
];

export const REWARD_SHOP: RewardItem[] = [
  {
    id: 'voucher-5',
    title: '$5.00 Gift Voucher (Demo)',
    description: 'Redeem 500 Coins for a simulated in-app digital reward voucher.',
    coinCost: 500,
    cashEquivalent: 5.0,
    category: 'Voucher',
    badgeText: 'Popular',
  },
  {
    id: 'voucher-10',
    title: '$10.00 Fun Pass (Demo)',
    description: 'Redeem 1,000 Coins for a simulated arcade store reward pass.',
    coinCost: 1000,
    cashEquivalent: 10.0,
    category: 'Voucher',
    badgeText: 'Best value',
  },
  {
    id: 'energy-pack',
    title: '2 Extra Wheel Spins',
    description: 'Stock up on instant spins for the Lucky Sky Wheel anytime.',
    coinCost: 150,
    cashEquivalent: 0,
    category: 'Boost',
    badgeText: 'Instant',
  },
  {
    id: 'avatar-crystal',
    title: 'Crystal Champion Badge',
    description: 'Unlock the shimmering sapphire crystal frame on your player profile.',
    coinCost: 300,
    cashEquivalent: 0,
    category: 'Avatar',
    badgeText: 'Collectible',
  },
];

export const DEFAULT_WORD_THEMES: Array<{ theme: string; words: Array<{ word: string; clue: string }> }> = [
  {
    theme: 'Ocean Wonder',
    words: [
      { word: 'WHALE', clue: 'Gentle ocean giant' },
      { word: 'CORAL', clue: 'Colorful reef builder' },
      { word: 'SHELL', clue: 'Seaside spiral treasure' },
      { word: 'PEARL', clue: 'Glossy gem inside an oyster' },
      { word: 'TIDE', clue: 'Rise and fall of sea waves' },
      { word: 'SEAL', clue: 'Playful whiskered swimmer' },
      { word: 'KELP', clue: 'Tall underwater forest plant' },
      { word: 'CRAB', clue: 'Side-walking beach friend' },
    ],
  },
  {
    theme: 'Sunny Picnic',
    words: [
      { word: 'APPLE', clue: 'Crisp red orchard fruit' },
      { word: 'GRAPE', clue: 'Sweet purple cluster' },
      { word: 'BREAD', clue: 'Fresh bakery loaf' },
      { word: 'HONEY', clue: 'Golden bee treat' },
      { word: 'JUICE', clue: 'Cool citrus drink' },
      { word: 'BLANKET', clue: 'Soft cloth on the grass' },
      { word: 'SUNNY', clue: 'Bright warm weather' },
      { word: 'SMILE', clue: 'Best thing to share' },
    ],
  },
];

export const DEFAULT_TRIVIA_PACK: Array<{
  question: string;
  options: string[];
  correctIndex: number;
  funFact: string;
}> = [
  {
    question: 'Which planet is famous for its wide, sparkling ice rings?',
    options: ['Mars', 'Saturn', 'Venus', 'Mercury'],
    correctIndex: 1,
    funFact: 'Saturn has thousands of ring bands made of billions of ice and rock chunks!',
  },
  {
    question: 'How many hearts does an octopus have?',
    options: ['One', 'Two', 'Three', 'Four'],
    correctIndex: 2,
    funFact: 'Two hearts pump blood to the gills, and the third pumps it to the rest of its body.',
  },
  {
    question: 'Which fruit floats in water because about 25% of its volume is air?',
    options: ['Apple', 'Grape', 'Banana', 'Mango'],
    correctIndex: 0,
    funFact: 'That is why bobbing for apples works so well at fall parties!',
  },
  {
    question: 'What is the tallest type of grass on Earth?',
    options: ['Wheat', 'Bamboo', 'Sugarcane', 'Corn'],
    correctIndex: 1,
    funFact: 'Some species of bamboo can grow up to 35 inches in a single day.',
  },
  {
    question: 'Which animal is known to sleep standing up?',
    options: ['Dog', 'Cat', 'Horse', 'Penguin'],
    correctIndex: 2,
    funFact: 'Horses have a special leg locking mechanism so they can safely doze while upright.',
  },
];

export const WHEEL_SEGMENTS = [
  { id: 'coins-100', label: '100', sublabel: 'Coins', color: '#4F35A6', textColor: '#FFFFFF', kind: 'coins' as const, value: 100 },
  { id: 'cash-50', label: '$0.50', sublabel: 'Credit', color: '#F26B1D', textColor: '#FFFFFF', kind: 'cash' as const, value: 0.5 },
  { id: 'energy', label: 'Bonus', sublabel: 'Energy', color: '#D9A726', textColor: '#FFFFFF', kind: 'energy' as const, value: 3 },
  { id: 'coins-25', label: '25', sublabel: 'Coins', color: '#5A3CB3', textColor: '#FFFFFF', kind: 'coins' as const, value: 25 },
  { id: 'cash-25', label: '$0.25', sublabel: 'Credit', color: '#1A8C96', textColor: '#FFFFFF', kind: 'cash' as const, value: 0.25 },
  { id: 'ad-free', label: 'Boost', sublabel: 'Free Spin', color: '#C8921E', textColor: '#FFFFFF', kind: 'spin' as const, value: 1 },
  { id: 'coins-50', label: '50', sublabel: 'Coins', color: '#EE7B22', textColor: '#FFFFFF', kind: 'coins' as const, value: 50 },
  { id: 'jackpot', label: 'Jackpot', sublabel: '$5.00', color: '#8A28A8', textColor: '#FFE566', kind: 'cash' as const, value: 5.0 },
];
