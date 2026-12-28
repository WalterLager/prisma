import React from 'react';
import { getContributorRank } from '../core/gamification';

interface BookPointBadgeProps {
  points: number;
  compact?: boolean;
}

export const BookPointIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M4 5.5C4 4.12 5.12 3 6.5 3H19V18.5H6.5C5.12 18.5 4 19.62 4 21V5.5Z"
      fill="var(--accent-soft)"
      stroke="var(--accent)"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M4 19.5C4 18.67 4.67 18 5.5 18H19V21H5.5C4.67 21 4 20.33 4 19.5Z"
      fill="var(--accent)"
    />
    <path d="M12 6.5L13.2 9.1L16 9.5L13.9 11.4L14.4 14.2L12 12.8L9.6 14.2L10.1 11.4L8 9.5L10.8 9.1L12 6.5Z" fill="var(--accent)" />
  </svg>
);

export const BookPointBadge: React.FC<BookPointBadgeProps> = ({ points, compact = false }) => {
  const rank = getContributorRank(points);

  return (
    <span
      title={`${rank.title} — ${rank.subtitle} (${points} Книжных поинтов)`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: '7px',
        padding: compact ? '2px 7px' : '4px 10px',
        fontSize: compact ? '11px' : '12px',
        fontWeight: 700,
        color: 'var(--text-primary)'
      }}
    >
      <BookPointIcon size={compact ? 14 : 16} />
      <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>{points} BP</span>
      {!compact && <span style={{ color: 'var(--text-secondary)' }}>• {rank.title}</span>}
    </span>
  );
};
