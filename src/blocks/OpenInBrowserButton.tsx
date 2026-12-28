import React from 'react';
import { ExternalLink } from 'lucide-react';

export const OpenInBrowserButton: React.FC = () => {
  const tg = (window as unknown as { Telegram?: { WebApp?: { initData?: string; openLink?: (url: string) => void } } }).Telegram?.WebApp;
  const isInsideTelegram = Boolean(tg && tg.initData && tg.initData.length > 0);

  if (!isInsideTelegram) return null;

  const handleOpenExternal = () => {
    const currentUrl = window.location.href;
    if (tg?.openLink) {
      tg.openLink(currentUrl);
    } else {
      window.open(currentUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <button
      type="button"
      onClick={handleOpenExternal}
      title="Открыть текущую страницу в Safari / браузере"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        background: 'var(--bg-card)',
        color: 'var(--text-primary)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        padding: '6px 10px',
        fontSize: '12px',
        fontWeight: 700,
        cursor: 'pointer',
        whiteSpace: 'nowrap'
      }}
    >
      <ExternalLink size={13} color="var(--accent)" />
      <span>В браузере</span>
    </button>
  );
};
