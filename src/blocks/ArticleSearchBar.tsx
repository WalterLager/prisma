import React, { useEffect, useRef } from 'react';
import { Search, X, ChevronUp, ChevronDown } from 'lucide-react';

interface ArticleSearchBarProps {
  query: string;
  matchCount: number;
  activeMatchIdx: number;
  onChangeQuery: (q: string) => void;
  onStepMatch: (dir: -1 | 1) => void;
  onClose: () => void;
}

export const ArticleSearchBar: React.FC<ArticleSearchBarProps> = ({
  query,
  matchCount,
  activeMatchIdx,
  onChangeQuery,
  onStepMatch,
  onClose
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div style={{
      position: 'sticky',
      top: '76px',
      zIndex: 18,
      background: 'var(--bg-card)',
      border: '1.5px solid var(--accent)',
      borderRadius: '12px',
      padding: '8px 12px',
      marginBottom: '18px',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      flexWrap: 'wrap',
      boxShadow: '0 6px 20px rgba(0, 0, 0, 0.08)'
    }}>
      <Search size={15} color="var(--accent)" />
      <input
        ref={inputRef}
        value={query}
        onChange={(e) => onChangeQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onStepMatch(e.shiftKey ? -1 : 1);
          } else if (e.key === 'Escape') {
            onClose();
          }
        }}
        placeholder="Найти термин или формулу в конспекте..."
        style={{
          flex: 1,
          minWidth: '170px',
          background: 'transparent',
          border: 'none',
          outline: 'none',
          color: 'var(--text-primary)',
          fontSize: '13.5px',
          fontWeight: 500
        }}
      />

      {query.trim().length >= 2 && (
        <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: matchCount > 0 ? 'var(--accent)' : 'var(--text-secondary)', fontWeight: 700 }}>
          {matchCount > 0 ? `${activeMatchIdx + 1} / ${matchCount}` : '0 совпадений'}
        </span>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <button
          onClick={() => onStepMatch(-1)}
          disabled={matchCount === 0}
          title="Предыдущее совпадение"
          style={navIconBtn(matchCount > 0)}
        >
          <ChevronUp size={15} />
        </button>
        <button
          onClick={() => onStepMatch(1)}
          disabled={matchCount === 0}
          title="Следующее совпадение"
          style={navIconBtn(matchCount > 0)}
        >
          <ChevronDown size={15} />
        </button>
        <button onClick={onClose} title="Закрыть поиск (Esc)" style={navIconBtn(true)}>
          <X size={15} />
        </button>
      </div>
    </div>
  );
};

const navIconBtn = (enabled: boolean): React.CSSProperties => ({
  width: '28px',
  height: '28px',
  borderRadius: '7px',
  border: '1px solid var(--border)',
  background: 'var(--bg-surface)',
  color: 'var(--text-primary)',
  opacity: enabled ? 1 : 0.4,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: enabled ? 'pointer' : 'default'
});
