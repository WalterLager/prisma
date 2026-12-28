import React, { useState } from 'react';
import { PrismaUser } from '../core/types';
import { AVATAR_PRESETS, getAvatarSymbol, updateUserProfile } from '../auth/authService';
import { Check, Edit3, LogOut } from 'lucide-react';
import { BookPointBadge } from './BookPointBadge';

interface InlineProfileBarProps {
  user: PrismaUser;
  onUpdate: (user: PrismaUser) => void;
  onLogout: () => void;
}

export const InlineProfileBar: React.FC<InlineProfileBarProps> = ({ user, onUpdate, onLogout }) => {
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(user.displayName);
  const [avatarId, setAvatarId] = useState(user.avatarId);
  const [error, setError] = useState<string | null>(null);

  const handleSave = () => {
    const res = updateUserProfile(user, { displayName, avatarId });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    onUpdate(res.user);
    setEditing(false);
  };

  if (!editing) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '9px',
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: '10px',
        padding: '6px 12px',
        fontSize: '13px',
        flexWrap: 'wrap'
      }}>
        <span style={{
          width: '28px',
          height: '28px',
          borderRadius: '7px',
          background: 'var(--accent)',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 800,
          fontSize: '13px'
        }}>
          {getAvatarSymbol(user.avatarId)}
        </span>

        <span style={{ fontWeight: 700 }}>{user.displayName}</span>
        <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--accent)', background: 'var(--accent-soft)', padding: '2px 7px', borderRadius: '5px', fontWeight: 700 }}>
          {user.publicHash}
        </span>

        <BookPointBadge points={user.bookPoints || 0} compact />

        <button
          onClick={() => {
            setDisplayName(user.displayName);
            setAvatarId(user.avatarId);
            setEditing(true);
          }}
          title="Изменить имя или символ"
          style={iconBtnStyle}
        >
          <Edit3 size={13} />
        </button>

        <button onClick={onLogout} title="Выйти" style={iconBtnStyle}>
          <LogOut size={13} />
        </button>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      background: 'var(--bg-card)',
      border: '1px solid var(--accent)',
      borderRadius: '10px',
      padding: '4px 8px',
      flexWrap: 'wrap'
    }}>
      <div style={{ display: 'flex', gap: '3px' }}>
        {AVATAR_PRESETS.map((av) => (
          <button
            key={av.id}
            onClick={() => setAvatarId(av.id)}
            title={av.label}
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '6px',
              border: avatarId === av.id ? '1px solid var(--accent)' : '1px solid var(--border)',
              background: avatarId === av.id ? 'var(--accent)' : 'var(--bg-surface)',
              color: avatarId === av.id ? '#FFFFFF' : 'var(--text-primary)',
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            {av.symbol}
          </button>
        ))}
      </div>

      <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Введите имя" style={inlineInputStyle} />

      <button
        onClick={handleSave}
        style={{
          background: 'var(--accent)',
          color: '#FFFFFF',
          border: 'none',
          borderRadius: '6px',
          padding: '4px 9px',
          fontSize: '12px',
          fontWeight: 700,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '4px'
        }}
      >
        <Check size={13} /> ОК
      </button>

      {error && <span style={{ color: '#C83E3E', fontSize: '11px', fontWeight: 600 }}>{error}</span>}
    </div>
  );
};

const iconBtnStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: 'var(--text-secondary)',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  padding: '2px'
};

const inlineInputStyle: React.CSSProperties = {
  background: 'var(--bg-surface)',
  border: '1px solid var(--border)',
  borderRadius: '6px',
  padding: '3px 8px',
  fontSize: '12px',
  color: 'var(--text-primary)',
  width: '130px'
};
