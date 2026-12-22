import React from 'react';
import type { GameId, PlayerState } from '../types';

export const BrandMark: React.FC<{ className?: string }> = ({ className = 'h-8 w-8' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="ge-c1" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="50%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#A855F7" />
      </linearGradient>
      <linearGradient id="ge-c2" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#67E8F9" />
        <stop offset="100%" stopColor="#7C3AED" />
      </linearGradient>
    </defs>
    <polygon points="32,8 42,26 32,54 22,26" fill="url(#ge-c2)" />
    <polygon points="8,18 24,26 28,50 14,42" fill="url(#ge-c1)" />
    <polygon points="56,18 40,26 36,50 50,42" fill="url(#ge-c1)" opacity="0.92" />
    <polygon points="18,12 32,32 22,26" fill="#E0F2FE" opacity="0.7" />
    <polygon points="46,12 32,32 42,26" fill="#F5D0FE" opacity="0.55" />
    <path d="M16 46 Q32 58 48 46" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.8" />
  </svg>
);

export const PlayerAvatar: React.FC<{
  avatarId: PlayerState['avatarId'];
  crystalUnlocked?: boolean;
  className?: string;
}> = ({ avatarId, crystalUnlocked = false, className = 'h-12 w-12' }) => {
  const palettes: Record<PlayerState['avatarId'], { bg1: string; bg2: string; shirt: string; accent: string; icon: string }> = {
    astro: { bg1: '#2563EB', bg2: '#7C3AED', shirt: '#1E293B', accent: '#38BDF8', icon: 'star' },
    sunny: { bg1: '#F59E0B', bg2: '#EA580C', shirt: '#7C2D12', accent: '#FDE68A', icon: 'sun' },
    berry: { bg1: '#EC4899', bg2: '#9333EA', shirt: '#4C1D95', accent: '#FBCFE8', icon: 'heart' },
    crystal: { bg1: '#06B6D4', bg2: '#4F46E5', shirt: '#0F172A', accent: '#A5F3FC', icon: 'crown' },
  };
  const p = palettes[avatarId] ?? palettes.astro;
  return (
    <div
      className={`relative rounded-full p-0.5 shrink-0 ${
        crystalUnlocked ? 'bg-gradient-to-tr from-cyan-400 via-violet-500 to-amber-300' : 'bg-gradient-to-tr from-violet-500 to-sky-400'
      } ${className}`}
    >
      <svg viewBox="0 0 80 80" className="w-full h-full rounded-full overflow-hidden">
        <defs>
          <linearGradient id={`av-${avatarId}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={p.bg1} />
            <stop offset="100%" stopColor={p.bg2} />
          </linearGradient>
        </defs>
        <rect width="80" height="80" fill={`url(#av-${avatarId})`} />
        <circle cx="40" cy="74" r="24" fill={p.shirt} />
        <circle cx="40" cy="36" r="17" fill="#FDE2C4" />
        {/* Hair */}
        <path d="M23 34 C23 18, 57 18, 57 34 C54 27, 46 24, 40 24 C34 24, 26 27, 23 34 Z" fill="#2A1B16" />
        {/* Eyes */}
        <circle cx="34" cy="36" r="2.2" fill="#1E293B" />
        <circle cx="46" cy="36" r="2.2" fill="#1E293B" />
        <circle cx="34.8" cy="35.2" r="0.8" fill="#FFFFFF" />
        <circle cx="46.8" cy="35.2" r="0.8" fill="#FFFFFF" />
        {/* Happy smile */}
        <path d="M33 43 Q40 49 47 43" stroke="#7C2D12" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        {/* Subtle emblem */}
        <circle cx="40" cy="66" r="4" fill={p.accent} opacity="0.9" />
      </svg>
    </div>
  );
};

export const TreasureChestArt: React.FC<{ className?: string }> = ({ className = 'w-44 h-36' }) => (
  <svg viewBox="0 0 220 170" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="chest-glow" cx="50%" cy="55%" r="50%">
        <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="wood-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#92400E" />
        <stop offset="100%" stopColor="#451A03" />
      </linearGradient>
      <linearGradient id="gold-trim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="50%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
    </defs>
    <ellipse cx="112" cy="108" rx="86" ry="52" fill="url(#chest-glow)" />
    {/* Scattered coins */}
    <ellipse cx="44" cy="136" rx="14" ry="7" fill="url(#gold-trim)" />
    <ellipse cx="64" cy="144" rx="12" ry="6" fill="#FBBF24" />
    <ellipse cx="176" cy="140" rx="14" ry="7" fill="url(#gold-trim)" />
    {/* Open lid */}
    <path d="M58 76 L72 34 Q112 18 154 34 L168 76 Z" fill="url(#wood-body)" stroke="url(#gold-trim)" strokeWidth="6" strokeLinejoin="round" />
    <path d="M74 36 Q112 24 152 36" stroke="#FEF08A" strokeWidth="3" fill="none" opacity="0.6" />
    {/* Coin pile peeking out */}
    <circle cx="88" cy="74" r="14" fill="#FBBF24" />
    <circle cx="108" cy="66" r="16" fill="#FDE047" />
    <circle cx="130" cy="72" r="15" fill="#F59E0B" />
    <circle cx="146" cy="78" r="11" fill="#FCD34D" />
    <polygon points="110,50 118,62 110,74 102,62" fill="#A855F7" stroke="#F5D0FE" strokeWidth="2" />
    {/* Main chest body */}
    <rect x="54" y="76" width="118" height="68" rx="10" fill="url(#wood-body)" stroke="url(#gold-trim)" strokeWidth="6" />
    <rect x="78" y="76" width="10" height="68" fill="url(#gold-trim)" />
    <rect x="138" y="76" width="10" height="68" fill="url(#gold-trim)" />
    <rect x="98" y="96" width="30" height="24" rx="6" fill="url(#gold-trim)" />
    <circle cx="113" cy="108" r="5" fill="#451A03" />
    {/* Sparkles */}
    <path d="M36 58 L39 66 L47 69 L39 72 L36 80 L33 72 L25 69 L33 66 Z" fill="#FEF08A" />
    <path d="M182 44 L184 50 L190 52 L184 54 L182 60 L180 54 L174 52 L180 50 Z" fill="#E0F2FE" />
  </svg>
);

export const GameCoverArt: React.FC<{ gameId: GameId; className?: string }> = ({
  gameId,
  className = 'w-full h-36',
}) => {
  switch (gameId) {
    case 'bubble-galaxy':
      return (
        <svg viewBox="0 0 280 180" className={className} preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="bg-bub" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1E1B4B" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
            <radialGradient id="orb-p" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#F0ABFC" />
              <stop offset="60%" stopColor="#9333EA" />
              <stop offset="100%" stopColor="#4C1D95" />
            </radialGradient>
            <radialGradient id="orb-c" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="60%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#0C4A6E" />
            </radialGradient>
            <radialGradient id="orb-g" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#BBF7D0" />
              <stop offset="60%" stopColor="#16A34A" />
              <stop offset="100%" stopColor="#14532D" />
            </radialGradient>
            <radialGradient id="orb-y" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="60%" stopColor="#EAB308" />
              <stop offset="100%" stopColor="#854D0E" />
            </radialGradient>
            <radialGradient id="orb-r" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#FECACA" />
              <stop offset="60%" stopColor="#EF4444" />
              <stop offset="100%" stopColor="#7F1D1D" />
            </radialGradient>
          </defs>
          <rect width="280" height="180" fill="url(#bg-bub)" />
          <circle cx="52" cy="40" r="26" fill="url(#orb-c)" />
          <circle cx="104" cy="40" r="26" fill="url(#orb-p)" />
          <circle cx="156" cy="40" r="26" fill="url(#orb-y)" />
          <circle cx="208" cy="40" r="26" fill="url(#orb-g)" />
          <circle cx="260" cy="40" r="26" fill="url(#orb-c)" />
          <circle cx="78" cy="84" r="26" fill="url(#orb-g)" />
          <circle cx="130" cy="84" r="26" fill="url(#orb-c)" />
          <circle cx="182" cy="84" r="26" fill="url(#orb-r)" />
          <circle cx="234" cy="84" r="26" fill="url(#orb-p)" />
          <circle cx="104" cy="128" r="24" fill="url(#orb-y)" />
          <circle cx="156" cy="128" r="24" fill="url(#orb-p)" />
          <circle cx="208" cy="128" r="24" fill="url(#orb-c)" />
          <circle cx="44" cy="30" r="6" fill="#FFFFFF" opacity="0.65" />
          <circle cx="96" cy="30" r="6" fill="#FFFFFF" opacity="0.65" />
          <circle cx="122" cy="74" r="6" fill="#FFFFFF" opacity="0.65" />
          <circle cx="174" cy="74" r="6" fill="#FFFFFF" opacity="0.65" />
        </svg>
      );
    case 'block-master':
      return (
        <svg viewBox="0 0 280 180" className={className} preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="bg-blk" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#312E81" />
            </linearGradient>
          </defs>
          <rect width="280" height="180" fill="url(#bg-blk)" />
          <g transform="translate(56, 22)">
            {[
              [0, 0, '#38BDF8'], [42, 0, '#38BDF8'], [84, 0, '#A855F7'], [126, 0, '#F59E0B'],
              [0, 42, '#22C55E'], [42, 42, '#EC4899'], [84, 42, '#A855F7'], [126, 42, '#F59E0B'],
              [0, 84, '#22C55E'], [42, 84, '#22C55E'], [84, 84, '#38BDF8'], [126, 84, '#EF4444'],
            ].map(([x, y, col], i) => (
              <g key={i} transform={`translate(${x}, ${y})`}>
                <rect width="38" height="38" rx="8" fill={String(col)} />
                <rect x="4" y="4" width="30" height="14" rx="4" fill="#FFFFFF" opacity="0.28" />
                <rect x="4" y="4" width="30" height="30" rx="5" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.5" fill="none" />
              </g>
            ))}
          </g>
        </svg>
      );
    case 'fruit-blast':
      return (
        <svg viewBox="0 0 280 180" className={className} preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="bg-frt" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1E1B4B" />
              <stop offset="100%" stopColor="#431407" />
            </linearGradient>
          </defs>
          <rect width="280" height="180" fill="url(#bg-frt)" />
          {/* Strawberry */}
          <g transform="translate(72, 66)">
            <path d="M0 -18 C22 -18, 28 12, 0 32 C-28 12, -22 -18, 0 -18 Z" fill="#EF4444" />
            <path d="M-12 -18 Q0 -30 12 -18 Q0 -10 -12 -18 Z" fill="#22C55E" />
            <circle cx="-7" cy="0" r="2" fill="#FEF08A" />
            <circle cx="7" cy="2" r="2" fill="#FEF08A" />
            <circle cx="0" cy="14" r="2" fill="#FEF08A" />
          </g>
          {/* Orange */}
          <g transform="translate(142, 66)">
            <circle r="27" fill="#F97316" />
            <circle cx="-8" cy="-9" r="7" fill="#FDBA74" opacity="0.6" />
            <path d="M0 -27 Q10 -38 18 -30 Q8 -20 0 -27 Z" fill="#4ADE80" />
          </g>
          {/* Grape cluster */}
          <g transform="translate(210, 62)">
            <circle cx="-10" cy="0" r="11" fill="#A855F7" />
            <circle cx="10" cy="0" r="11" fill="#9333EA" />
            <circle cx="0" cy="14" r="11" fill="#C084FC" />
            <circle cx="0" cy="-12" r="11" fill="#7E22CE" />
            <path d="M0 -24 Q10 -34 18 -26" stroke="#4ADE80" strokeWidth="4" strokeLinecap="round" fill="none" />
          </g>
          {/* Kiwi */}
          <g transform="translate(106, 132)">
            <circle r="24" fill="#84CC16" />
            <circle r="10" fill="#ECFCCB" />
            <circle cx="-12" cy="0" r="1.8" fill="#1F2937" />
            <circle cx="12" cy="0" r="1.8" fill="#1F2937" />
            <circle cx="0" cy="-12" r="1.8" fill="#1F2937" />
            <circle cx="0" cy="12" r="1.8" fill="#1F2937" />
          </g>
          {/* Blueberry */}
          <g transform="translate(178, 132)">
            <circle r="23" fill="#3B82F6" />
            <circle cx="-6" cy="-7" r="6" fill="#93C5FD" opacity="0.6" />
            <path d="M-8 -18 L0 -12 L8 -18" stroke="#1E3A8A" strokeWidth="3" strokeLinecap="round" fill="none" />
          </g>
        </svg>
      );
    case 'space-racer':
      return (
        <svg viewBox="0 0 280 180" className={className} preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="bg-spc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#091538" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>
          <rect width="280" height="180" fill="url(#bg-spc)" />
          <line x1="70" y1="0" x2="20" y2="180" stroke="#38BDF8" strokeOpacity="0.3" strokeWidth="2" />
          <line x1="210" y1="0" x2="260" y2="180" stroke="#38BDF8" strokeOpacity="0.3" strokeWidth="2" />
          <circle cx="48" cy="40" r="2" fill="#FFF" />
          <circle cx="220" cy="30" r="2.5" fill="#FDE047" />
          <circle cx="195" cy="95" r="2" fill="#FFF" />
          {/* Rocket */}
          <g transform="translate(140, 102) rotate(-14)">
            <path d="M0 -52 C20 -24, 24 14, 16 40 L-16 40 C-24 14, -20 -24, 0 -52 Z" fill="#E0F2FE" />
            <path d="M0 -52 C12 -32, 16 -8, 14 14 L-14 14 C-16 -8, -12 -32, 0 -52 Z" fill="#38BDF8" />
            <circle cx="0" cy="-6" r="10" fill="#1E293B" stroke="#7DD3FC" strokeWidth="3" />
            <path d="M-16 20 L-32 42 L-14 38 Z" fill="#7C3AED" />
            <path d="M16 20 L32 42 L14 38 Z" fill="#7C3AED" />
            <path d="M-10 40 Q0 72 10 40 Z" fill="#F59E0B" />
            <path d="M-5 40 Q0 58 5 40 Z" fill="#FEF08A" />
          </g>
          {/* Floating coin */}
          <circle cx="212" cy="70" r="14" fill="#F59E0B" stroke="#FEF08A" strokeWidth="3" />
          <circle cx="66" cy="118" r="12" fill="#64748B" />
        </svg>
      );
    case 'word-hunt':
      return (
        <svg viewBox="0 0 280 180" className={className} preserveAspectRatio="xMidYMid slice">
          <rect width="280" height="180" fill="#064E3B" />
          <rect x="28" y="20" width="224" height="140" rx="16" fill="#0F766E" opacity="0.55" />
          <g fontFamily="Outfit, sans-serif" fontWeight="700" fontSize="24" textAnchor="middle" fill="#ECFDF5">
            <rect x="44" y="34" width="144" height="36" rx="18" fill="#F59E0B" />
            <text x="64" y="60" fill="#064E3B">P</text>
            <text x="100" y="60" fill="#064E3B">L</text>
            <text x="136" y="60" fill="#064E3B">A</text>
            <text x="172" y="60" fill="#064E3B">Y</text>
            <text x="210" y="60" opacity="0.7">R</text>
            <text x="64" y="100" opacity="0.7">S</text>
            <text x="100" y="100" opacity="0.7">K</text>
            <text x="136" y="100" opacity="0.7">W</text>
            <text x="172" y="100" opacity="0.7">O</text>
            <text x="210" y="100" opacity="0.7">M</text>
            <rect x="116" y="114" width="112" height="36" rx="18" fill="#34D399" />
            <text x="64" y="140" opacity="0.7">T</text>
            <text x="100" y="140" opacity="0.7">E</text>
            <text x="136" y="140" fill="#064E3B">F</text>
            <text x="172" y="140" fill="#064E3B">U</text>
            <text x="210" y="140" fill="#064E3B">N</text>
          </g>
        </svg>
      );
    case 'memory-flip':
      return (
        <svg viewBox="0 0 280 180" className={className} preserveAspectRatio="xMidYMid slice">
          <rect width="280" height="180" fill="#4A044E" />
          <g transform="translate(52, 28) rotate(-8)">
            <rect width="74" height="104" rx="14" fill="#FFFFFF" />
            <circle cx="37" cy="52" r="22" fill="#F472B6" />
            <path d="M37 36 L42 48 L54 48 L44 56 L48 68 L37 60 L26 68 L30 56 L20 48 L32 48 Z" fill="#FEF08A" />
          </g>
          <g transform="translate(136, 36) rotate(7)">
            <rect width="74" height="104" rx="14" fill="#EC4899" stroke="#FBCFE8" strokeWidth="4" />
            <circle cx="37" cy="52" r="18" fill="#FCE7F3" opacity="0.3" />
            <text x="37" y="61" textAnchor="middle" fontFamily="Outfit" fontWeight="800" fontSize="34" fill="#FFFFFF">?</text>
          </g>
        </svg>
      );
    case 'sky-catch':
      return (
        <svg viewBox="0 0 280 180" className={className} preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="bg-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#BAE6FD" />
            </linearGradient>
          </defs>
          <rect width="280" height="180" fill="url(#bg-sky)" />
          <ellipse cx="64" cy="148" rx="68" ry="30" fill="#FFFFFF" opacity="0.85" />
          <ellipse cx="218" cy="152" rx="74" ry="32" fill="#FFFFFF" opacity="0.9" />
          <circle cx="96" cy="48" r="15" fill="#F59E0B" stroke="#FEF08A" strokeWidth="4" />
          <circle cx="176" cy="36" r="13" fill="#F59E0B" stroke="#FEF08A" strokeWidth="4" />
          <path d="M140 58 L146 72 L160 72 L149 82 L153 96 L140 87 L127 96 L131 82 L120 72 L134 72 Z" fill="#FDE047" />
          {/* Basket */}
          <path d="M98 118 L182 118 L170 154 L110 154 Z" fill="#B45309" stroke="#FBBF24" strokeWidth="4" strokeLinejoin="round" />
        </svg>
      );
    case 'brain-quest':
      return (
        <svg viewBox="0 0 280 180" className={className} preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="bg-brn" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3B0764" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>
          <rect width="280" height="180" fill="url(#bg-brn)" />
          <circle cx="140" cy="82" r="46" fill="#A855F7" opacity="0.28" />
          <path d="M140 34 C114 34, 96 52, 96 76 C96 92, 108 104, 118 112 L118 128 L162 128 L162 112 C172 104, 184 92, 184 76 C184 52, 166 34, 140 34 Z" fill="#FBBF24" />
          <rect x="122" y="130" width="36" height="10" rx="5" fill="#94A3B8" />
          <rect x="128" y="142" width="24" height="8" rx="4" fill="#64748B" />
          <text x="140" y="92" textAnchor="middle" fontFamily="Outfit" fontWeight="800" fontSize="42" fill="#3B0764">?</text>
        </svg>
      );
    case 'lucky-wheel':
    default:
      return (
        <svg viewBox="0 0 280 180" className={className} preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="bg-whl" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60B6F5" />
              <stop offset="100%" stopColor="#CBEAFF" />
            </linearGradient>
          </defs>
          <rect width="280" height="180" fill="url(#bg-whl)" />
          <ellipse cx="52" cy="148" rx="64" ry="26" fill="#FFFFFF" opacity="0.85" />
          <ellipse cx="228" cy="148" rx="68" ry="28" fill="#FFFFFF" opacity="0.85" />
          <g transform="translate(140, 92)">
            <circle r="64" fill="#F59E0B" stroke="#FEF08A" strokeWidth="6" />
            <path d="M0 0 L0 -58 A58 58 0 0 1 41 -41 Z" fill="#F26B1D" />
            <path d="M0 0 L41 -41 A58 58 0 0 1 58 0 Z" fill="#D9A726" />
            <path d="M0 0 L58 0 A58 58 0 0 1 41 41 Z" fill="#5A3CB3" />
            <path d="M0 0 L41 41 A58 58 0 0 1 0 58 Z" fill="#1A8C96" />
            <path d="M0 0 L0 58 A58 58 0 0 1 -41 41 Z" fill="#C8921E" />
            <path d="M0 0 L-41 41 A58 58 0 0 1 -58 0 Z" fill="#EE7B22" />
            <path d="M0 0 L-58 0 A58 58 0 0 1 -41 -41 Z" fill="#8A28A8" />
            <path d="M0 0 L-41 -41 A58 58 0 0 1 0 -58 Z" fill="#4F35A6" />
            <circle r="14" fill="#F59E0B" stroke="#FEF08A" strokeWidth="3" />
            <circle r="7" fill="#38BDF8" />
            <polygon points="0,-72 10,-50 -10,-50" fill="#A855F7" stroke="#FEF08A" strokeWidth="3" />
          </g>
        </svg>
      );
  }
};
