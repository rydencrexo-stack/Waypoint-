import React, { useId } from 'react';
import type { BadgeMotif, BadgeTier, SkillDifficulty } from '../../types/waypoint';
import { cn } from '../../lib/utils';

export interface WaypointBadgeProps {
  title: string;
  skill: string;
  difficulty: SkillDifficulty;
  tier?: BadgeTier;
  motif?: BadgeMotif;
  palette?: {
    primary: string;
    secondary: string;
    accent: string;
    dark: string;
  };
  verificationId?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const DEFAULT_PALETTES: Record<SkillDifficulty, { primary: string; secondary: string; accent: string; dark: string }> = {
  Beginner: { primary: '#0ea5e9', secondary: '#0284c7', accent: '#67e8f9', dark: '#0c2340' },
  Intermediate: { primary: '#2563eb', secondary: '#0891b2', accent: '#38bdf8', dark: '#0b1936' },
  Advanced: { primary: '#0f172a', secondary: '#1d4ed8', accent: '#f59e0b', dark: '#060c1b' },
};

function wrapTitle(text: string, maxChars: number): [string, string] {
  const clean = (text || 'Verified Skill').replace(/\s+Certification$/i, '').trim();
  if (clean.length <= maxChars) return [clean, ''];
  const words = clean.split(/\s+/);
  let line1 = '';
  let line2 = '';
  for (const w of words) {
    if ((line1 + ' ' + w).trim().length <= maxChars && !line2) {
      line1 = (line1 + ' ' + w).trim();
    } else {
      line2 = (line2 + ' ' + w).trim();
    }
  }
  if (line2.length > maxChars + 2) line2 = `${line2.slice(0, maxChars - 1)}…`;
  return [line1, line2];
}

function renderMotif(motif: BadgeMotif, color: string) {
  switch (motif) {
    case 'shield':
      return (
        <g transform="translate(152, 22)" opacity="0.9">
          <path d="M12 2L22 6V12.5C22 17.5 18 21.5 12 23.2C6 21.5 2 17.5 2 12.5V6L12 2Z" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.6" />
          <path d="M8 12.5L11 15.5L16.5 9.5" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case 'hex':
      return (
        <g transform="translate(152, 22)" opacity="0.9">
          <polygon points="12,1 22,6.8 22,18.2 12,24 2,18.2 2,6.8" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="1.6" />
          <circle cx="12" cy="12.5" r="3.5" fill={color} />
        </g>
      );
    case 'circuit':
      return (
        <g transform="translate(152, 22)" opacity="0.9" stroke={color} strokeWidth="1.6" fill="none">
          <rect x="6" y="6" width="12" height="12" rx="3" fill={color} fillOpacity="0.2" />
          <path d="M12 2V6M12 18V22M2 12H6M18 12H22" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2.2" fill={color} stroke="none" />
        </g>
      );
    case 'prism':
      return (
        <g transform="translate(152, 22)" opacity="0.9">
          <polygon points="12,2 22,20 2,20" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 2V20" stroke={color} strokeWidth="1.2" opacity="0.7" />
        </g>
      );
    case 'nodes':
      return (
        <g transform="translate(152, 22)" opacity="0.9" stroke={color} strokeWidth="1.4" fill={color}>
          <line x1="6" y1="6" x2="18" y2="10" />
          <line x1="6" y1="6" x2="10" y2="18" />
          <line x1="18" y1="10" x2="10" y2="18" />
          <circle cx="6" cy="6" r="2.5" />
          <circle cx="18" cy="10" r="2.5" />
          <circle cx="10" cy="18" r="2.5" />
        </g>
      );
    default:
      return (
        <g transform="translate(148, 25)" opacity="0.9" stroke={color} strokeWidth="1.8" strokeLinecap="round">
          <line x1="2" y1="10" x2="2" y2="10" />
          <line x1="7" y1="6" x2="7" y2="14" />
          <line x1="12" y1="2" x2="12" y2="18" />
          <line x1="17" y1="7" x2="17" y2="13" />
          <line x1="22" y1="4" x2="22" y2="16" />
          <line x1="27" y1="10" x2="27" y2="10" />
        </g>
      );
  }
}

/**
 * Original Cisco/Credly-inspired WAYPOINT digital credential badge artwork.
 * Visually distinct across Foundation (Beginner), Professional (Intermediate),
 * and Expert (Advanced) tiers with dynamic per-skill colors and motifs.
 */
export function WaypointBadge({
  title,
  skill,
  difficulty,
  tier,
  motif = 'waves',
  palette,
  size = 'md',
  className,
}: WaypointBadgeProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const resolvedTier: BadgeTier =
    tier || (difficulty === 'Advanced' ? 'Expert' : difficulty === 'Intermediate' ? 'Professional' : 'Foundation');
  const pal = palette || DEFAULT_PALETTES[difficulty];
  const isExpert = resolvedTier === 'Expert';
  const isPro = resolvedTier === 'Professional';
  const [line1, line2] = wrapTitle(title || skill, 19);

  const dims =
    size === 'sm'
      ? 'w-[104px] h-[104px]'
      : size === 'lg'
      ? 'w-[186px] h-[186px]'
      : size === 'xl'
      ? 'w-[228px] h-[228px]'
      : 'w-[146px] h-[146px]';

  const borderStroke = isExpert ? '#f59e0b' : isPro ? '#38bdf8' : pal.accent;
  const wave1 = isExpert ? '#1e3a8a' : pal.secondary;
  const wave2 = isExpert ? '#0ea5e9' : pal.primary;
  const wave3 = isExpert ? '#e0f2fe' : '#e0f7ff';

  return (
    <svg
      viewBox="0 0 200 200"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(dims, 'shrink-0 drop-shadow-[0_10px_20px_rgba(2,132,199,0.22)] select-none', className)}
      role="img"
      aria-label={`${title} — ${resolvedTier} Verified Badge by WAYPOINT`}
    >
      <defs>
        <linearGradient id={`bg_${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={isExpert ? '#0a1428' : pal.primary} />
          <stop offset="55%" stopColor={isExpert ? '#12264d' : pal.secondary} />
          <stop offset="100%" stopColor={isExpert ? '#050a14' : pal.dark} />
        </linearGradient>
        <linearGradient id={`rim_${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={isExpert ? '#fde68a' : borderStroke} />
          <stop offset="50%" stopColor={isExpert ? '#f59e0b' : '#ffffff'} stopOpacity="0.9" />
          <stop offset="100%" stopColor={isExpert ? '#38bdf8' : pal.secondary} />
        </linearGradient>
        <clipPath id={`clip_${uid}`}>
          <rect x="8" y="8" width="184" height="184" rx={isExpert ? 22 : isPro ? 26 : 30} />
        </clipPath>
      </defs>

      {/* Outer crisp rim */}
      <rect
        x="4"
        y="4"
        width="192"
        height="192"
        rx={isExpert ? 25 : isPro ? 29 : 33}
        fill={`url(#rim_${uid})`}
      />

      {/* Clipped inner credential body */}
      <g clipPath={`url(#clip_${uid})`}>
        <rect x="8" y="8" width="184" height="184" fill={`url(#bg_${uid})`} />

        {/* Subtle geometric top sheen */}
        <circle cx="42" cy="18" r="88" fill="#ffffff" fillOpacity="0.09" />

        {/* Header signal bars + WAYPOINT wordmark */}
        <g transform="translate(22, 22)">
          <rect x="0" y="7" width="3" height="8" rx="1.5" fill="#e0f2fe" />
          <rect x="5" y="4" width="3" height="14" rx="1.5" fill="#7dd3fc" />
          <rect x="10" y="1" width="3" height="20" rx="1.5" fill="#ffffff" />
          <rect x="15" y="5" width="3" height="12" rx="1.5" fill="#7dd3fc" />
          <text
            x="24"
            y="12"
            fill="#ffffff"
            fontFamily="Inter, system-ui, sans-serif"
            fontSize="11.5"
            fontWeight="800"
            letterSpacing="1.1"
          >
            WAYPOINT
          </text>
          <text
            x="24"
            y="22"
            fill="#bae6fd"
            fontFamily="Inter, system-ui, sans-serif"
            fontSize="7.4"
            fontWeight="600"
            letterSpacing="1.3"
          >
            {resolvedTier.toUpperCase()} CREDENTIAL
          </text>
        </g>

        {/* Domain vector motif */}
        {renderMotif(motif, isExpert ? '#fcd34d' : '#e0f2fe')}

        {/* Flowing Cisco/Credly-style layered wave bands */}
        <path
          d="M0 98 C45 78, 92 122, 148 92 C172 79, 190 82, 200 88 L200 200 L0 200 Z"
          fill={wave1}
          fillOpacity="0.72"
        />
        <path
          d="M0 116 C52 94, 102 138, 156 106 C178 93, 192 98, 200 102 L200 200 L0 200 Z"
          fill={wave2}
          fillOpacity="0.88"
        />
        <path
          d="M0 134 C58 118, 118 152, 170 124 C184 117, 194 120, 200 124 L200 200 L0 200 Z"
          fill={pal.accent}
          fillOpacity="0.58"
        />
        <path
          d="M0 148 C62 134, 128 164, 200 140 L200 200 L0 200 Z"
          fill={wave3}
        />

        {/* Dark Navy "Verified" ribbon band cutting across upper-middle (reference match) */}
        <g transform="translate(0, 62)">
          <path d="M8 0 H108 L96 24 H8 Z" fill="#06122a" />
          <path d="M8 23 H96.5" stroke={isExpert ? '#f59e0b' : '#38bdf8'} strokeWidth="1.5" />
          <text
            x="22"
            y="16"
            fill="#ffffff"
            fontFamily="Inter, system-ui, sans-serif"
            fontSize="11.5"
            fontWeight="700"
            letterSpacing="0.4"
          >
            Verified
          </text>
          {/* Check seal dot */}
          <circle cx="80" cy="12" r="5.5" fill={isExpert ? '#f59e0b' : '#06b6d4'} />
          <path d="M77.6 12L79.3 13.7L82.5 10.3" stroke="#06122a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* Tier stars for Professional (2) / Expert (3) */}
        {(isPro || isExpert) && (
          <g transform={`translate(${isExpert ? 132 : 148}, 69)`}>
            {Array.from({ length: isExpert ? 3 : 2 }, (_, i) => (
              <polygon
                key={i}
                transform={`translate(${i * 15}, 0) scale(0.55)`}
                points="10,1 12.9,7 19.5,7.8 14.6,12.4 15.9,19 10,15.7 4.1,19 5.4,12.4 0.5,7.8 7.1,7"
                fill={isExpert ? '#fbbf24' : '#e0f2fe'}
              />
            ))}
          </g>
        )}

        {/* Bottom certification name printed sharply on the light wave band */}
        <g textAnchor="middle">
          <text
            x="100"
            y={line2 ? 168 : 174}
            fill="#0b1936"
            fontFamily="Inter, system-ui, sans-serif"
            fontSize={line1.length > 15 ? '11.2' : '12.8'}
            fontWeight="800"
          >
            {line1}
          </text>
          {line2 && (
            <text
              x="100"
              y="181"
              fill="#0b1936"
              fontFamily="Inter, system-ui, sans-serif"
              fontSize="10.4"
              fontWeight="700"
            >
              {line2}
            </text>
          )}
        </g>
      </g>

      {/* Bottom difficulty micro-seal pill */}
      <rect x="64" y="185" width="72" height="12" rx="6" fill="#06122a" stroke={borderStroke} strokeWidth="0.9" />
      <text
        x="100"
        y="193.5"
        textAnchor="middle"
        fill={isExpert ? '#fcd34d' : '#7dd3fc'}
        fontFamily="Inter, system-ui, sans-serif"
        fontSize="6.4"
        fontWeight="800"
        letterSpacing="1.1"
      >
        {difficulty.toUpperCase()}
      </text>
    </svg>
  );
}

/**
 * Exports a clean high-resolution 800×800 PNG of the WAYPOINT digital badge
 * directly in the browser without external servers.
 */
export function downloadBadgePng(
  svgElement: SVGSVGElement | null,
  fileBaseName: string
): void {
  if (!svgElement) return;
  const serialized = new XMLSerializer().serializeToString(svgElement);
  const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, 800, 800);
      canvas.toBlob((blob) => {
        if (blob) {
          const dlUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = dlUrl;
          a.download = `${fileBaseName.replace(/[^a-zA-Z0-9_-]/g, '_')}_badge.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);
        }
      }, 'image/png');
    }
    URL.revokeObjectURL(url);
  };
  img.src = url;
}
