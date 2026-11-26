import React from 'react';
import { AchievementBadgeShape, AchievementTier } from '../types/game';

interface AchievementBadgeProps {
  shape: AchievementBadgeShape;
  tier: AchievementTier;
  accentColor: string;
  unlocked: boolean;
  size?: number;
}

const TIER_FRAME_COLORS: Record<AchievementTier, { stroke: string; bg: string; rim: string }> = {
  bronze: { stroke: '#d97706', bg: '#451a03', rim: '#f59e0b' },
  silver: { stroke: '#94a3b8', bg: '#1e293b', rim: '#e2e8f0' },
  gold: { stroke: '#eab308', bg: '#422006', rim: '#fef08a' },
  cosmic: { stroke: '#a855f7', bg: '#2e1065', rim: '#38bdf8' },
};

export const AchievementBadge: React.FC<AchievementBadgeProps> = ({
  shape,
  tier,
  accentColor,
  unlocked,
  size = 52,
}) => {
  const frame = TIER_FRAME_COLORS[tier];
  const primary = unlocked ? accentColor : '#475569';
  const strokeCol = unlocked ? frame.stroke : '#334155';
  const bgCol = unlocked ? frame.bg : '#0f172a';
  const rimCol = unlocked ? frame.rim : '#475569';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={unlocked ? 'shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]' : 'shrink-0 opacity-60'}
    >
      {/* Outer Shield / Hexagon Crest */}
      <polygon
        points="32,3 57,17 57,47 32,61 7,47 7,17"
        fill={bgCol}
        stroke={strokeCol}
        strokeWidth="2.5"
      />
      <polygon
        points="32,8 52,19.5 52,44.5 32,56 12,44.5 12,19.5"
        fill="none"
        stroke={rimCol}
        strokeOpacity={unlocked ? 0.5 : 0.25}
        strokeWidth="1"
      />

      {/* Inner Emblem by badgeShape */}
      {shape === 'prism' && (
        <g>
          <polygon
            points="32,14 45,32 32,50 19,32"
            fill={primary}
            fillOpacity={unlocked ? 0.25 : 0.12}
            stroke={primary}
            strokeWidth="2"
          />
          <line x1="32" y1="14" x2="32" y2="50" stroke={rimCol} strokeWidth="1.4" />
          <line x1="19" y1="32" x2="45" y2="32" stroke={rimCol} strokeWidth="1.4" />
        </g>
      )}

      {shape === 'orb' && (
        <g>
          <circle
            cx="32"
            cy="32"
            r="11"
            fill={primary}
            fillOpacity={unlocked ? 0.28 : 0.12}
            stroke={primary}
            strokeWidth="2"
          />
          <ellipse
            cx="32"
            cy="32"
            rx="18"
            ry="6"
            transform="rotate(-25 32 32)"
            stroke={rimCol}
            strokeWidth="1.5"
          />
          <circle cx="32" cy="32" r="3.5" fill={rimCol} />
        </g>
      )}

      {shape === 'crown' && (
        <g>
          <path
            d="M17 41L15 24L25 31L32 19L39 31L49 24L47 41H17Z"
            fill={primary}
            fillOpacity={unlocked ? 0.3 : 0.12}
            stroke={primary}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="17" y="43" width="30" height="3.5" rx="1.5" fill={rimCol} />
          <circle cx="32" cy="17" r="2.2" fill={rimCol} />
        </g>
      )}

      {shape === 'anvil' && (
        <g>
          <path
            d="M16 26H48L44 33H37L39 43H25L27 33H20L16 26Z"
            fill={primary}
            fillOpacity={unlocked ? 0.3 : 0.12}
            stroke={primary}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M25 20L32 15L39 20" stroke={rimCol} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {shape === 'nebula' && (
        <g>
          <polygon
            points="32,14 36,27 49,32 36,37 32,50 28,37 15,32 28,27"
            fill={primary}
            fillOpacity={unlocked ? 0.32 : 0.12}
            stroke={primary}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="32" r="4" fill={rimCol} />
        </g>
      )}

      {shape === 'spire' && (
        <g>
          <polygon
            points="32,14 41,44 23,44"
            fill={primary}
            fillOpacity={unlocked ? 0.28 : 0.12}
            stroke={primary}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="20" y1="47" x2="44" y2="47" stroke={rimCol} strokeWidth="2" strokeLinecap="round" />
          <circle cx="32" cy="28" r="2.5" fill={rimCol} />
        </g>
      )}

      {/* Tier Corner Pip */}
      {unlocked && (
        <circle cx="32" cy="56" r="2.5" fill={rimCol} />
      )}
    </svg>
  );
};
