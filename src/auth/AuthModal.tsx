import React, { useState, useEffect } from 'react';
import { PrismaUser } from '../core/types';
import { AVATAR_PRESETS, deriveAnonymousPrismaId, getTelegramWebApp, saveUserSession } from './authService';
import { Shield, X, Check, Send, ExternalLink } from 'lucide-react';

interface AuthModalProps {
  onClose: () => void;
  onLogin: (user: PrismaUser) => void;
}

const TELEGRAM_BOT_USERNAME = 'prisma_edu_bot';

export const AuthModal: React.FC<AuthModalProps> = ({ onClose, onLogin }) => {
  const [anonHash, setAnonHash] = useState<string>('PRZ-••••-••••');
  const [isInsideTelegram, setIsInsideTelegram] = useState<boolean>(false);
  const [displayName, setDisplayName] = useState<string>('');
  const [avatarId, setAvatarId] = useState<string>('prism');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const tg = getTelegramWebApp();
    const tgId = tg?.initDataUnsafe?.user?.id;
    if (tgId) {
      setIsInsideTelegram(true);
      deriveAnonymousPrismaId(String(tgId)).then((hash) => setAnonHash(hash));
    } else {
      setIsInsideTelegram(false);
      deriveAnonymousPrismaId(`browser_${Date.now()}_${Math.random()}`).then((hash) => setAnonHash(hash));
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim();
    if (cleanName.length < 2) {
      setError('Укажи имя (минимум 2 символа)');
      return;
    }

    const user: PrismaUser = {
      publicHash: anonHash,
      provider: 'telegram',
      nickname: anonHash.toLowerCase(),
      displayName: cleanName,
      avatarId,
      role: 'contributor',
      bookPoints: 100,
      badges: [
        {
          hash: `SBT-ZK-${anonHash.slice(-4)}`,
          title: isInsideTelegram ? 'TG Zero-Knowledge Паспорт' : 'Участник архива Prisma',
          section: 'Приватный контур',
          signature: `sha256:${anonHash.toLowerCase()}`
        }
      ]
    };

    saveUserSession(user);
    onLogin(user);
    onClose();
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0, 0, 0, 0.52)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 100,
      padding: '16px'
    }}>
      <form
        onSubmit={handleSubmit}
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: '18px',
          padding: '26px 28px',
          maxWidth: '420px',
          width: '100%'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '16px' }}>
            <Shield size={18} color="var(--accent)" />
            <span>Приватный паспорт Prisma</span>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: '10px',
          padding: '10px 12px',
          marginBottom: '14px',
          fontSize: '12px',
          lineHeight: 1.5
        }}>
          <div style={{ fontWeight: 800, color: 'var(--accent)', fontFamily: 'var(--font-mono)', marginBottom: '2px' }}>
            ВАШ УНИКАЛЬНЫЙ ID: {anonHash}
          </div>
          <div style={{ color: 'var(--text-secondary)' }}>
            {isInsideTelegram
              ? 'Сгенерирован локально через SHA-256 из сессии Telegram. Личные данные и исходный ID нигде не сохраняются.'
              : 'Для привязки постоянного анонимного ID откройте Prisma через Telegram Mini App.'}
          </div>
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
            ВАШЕ ИМЯ В PRISMA
          </label>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Введите имя"
            style={inputStyle}
          />
        </div>

        <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
          АВАТАР-СИМВОЛ
        </div>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '16px' }}>
          {AVATAR_PRESETS.map((av) => (
            <button
              key={av.id}
              type="button"
              onClick={() => setAvatarId(av.id)}
              style={{
                padding: '6px 10px',
                borderRadius: '8px',
                border: avatarId === av.id ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                background: avatarId === av.id ? 'var(--accent-soft)' : 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              <span>{av.symbol}</span>
              <span style={{ fontSize: '11px' }}>{av.label}</span>
            </button>
          ))}
        </div>

        {error && (
          <div style={{ color: '#C83E3E', fontSize: '12.5px', fontWeight: 600, marginBottom: '12px' }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          style={{
            width: '100%',
            background: 'var(--accent)',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '10px',
            padding: '11px 16px',
            fontSize: '14px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            marginBottom: isInsideTelegram ? '0' : '10px'
          }}
        >
          <Check size={16} /> Создать приватный паспорт
        </button>

        {!isInsideTelegram && (
          <a
            href={'https://' + 't.me/' + TELEGRAM_BOT_USERNAME}
            target="_blank"
            rel="noreferrer"
            style={{
              width: '100%',
              background: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border)',
              borderRadius: '10px',
              padding: '9px 14px',
              fontSize: '12.5px',
              fontWeight: 700,
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            <Send size={13} color="var(--accent)" />
            <span>Открыть через Telegram Mini App</span>
            <ExternalLink size={12} />
          </a>
        )}
      </form>
    </div>
  );
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: 'var(--bg-surface)',
  border: '1px solid var(--border)',
  borderRadius: '9px',
  padding: '9px 12px',
  fontSize: '13.5px',
  color: 'var(--text-primary)'
};
