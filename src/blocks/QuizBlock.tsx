import React, { useState, useMemo } from 'react';
import { renderMathText } from '../core/parser';
import { HelpCircle, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';

interface QuizOption {
  label: string;
  explanation?: string;
  isCorrect: boolean;
}

export const QuizBlock: React.FC<{ title?: string; content: string }> = ({ title, content }) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const parsed = useMemo(() => {
    const lines = content.split('\n').map((l) => l.trim()).filter(Boolean);
    const questionLines: string[] = [];
    const options: QuizOption[] = [];

    for (const line of lines) {
      const optMatch = line.match(/^-\s*\[(x|X|\s)\]\s*(.+)$/);
      if (optMatch) {
        const isCorrect = optMatch[1].toLowerCase() === 'x';
        const rawText = optMatch[2];
        const parts = rawText.split(/\s+—\s+/);
        options.push({
          label: parts[0],
          explanation: parts.slice(1).join(' — ') || undefined,
          isCorrect
        });
      } else {
        questionLines.push(line);
      }
    }

    return {
      question: questionLines.join(' '),
      options
    };
  }, [content]);

  const chosen = selectedIdx !== null ? parsed.options[selectedIdx] : null;

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1.5px solid var(--border)',
      borderRadius: '16px',
      padding: '22px 24px',
      margin: '26px 0'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent)' }}>
          <HelpCircle size={14} /> {title || 'ТЕСТЕР САМОПРОВЕРКИ'}
        </span>

        {selectedIdx !== null && (
          <button
            onClick={() => setSelectedIdx(null)}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
          >
            <RotateCcw size={12} /> Сбросить
          </button>
        )}
      </div>

      <div
        style={{ fontSize: '16px', fontWeight: 700, lineHeight: 1.5, marginBottom: '16px' }}
        dangerouslySetInnerHTML={{ __html: renderMathText(parsed.question) }}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {parsed.options.map((opt, idx) => {
          const isPicked = selectedIdx === idx;
          let borderColor = 'var(--border)';
          let bgColor = 'var(--bg-surface)';

          if (isPicked) {
            borderColor = opt.isCorrect ? '#2E7D32' : '#C83E3E';
            bgColor = opt.isCorrect ? 'rgba(46, 125, 50, 0.1)' : 'rgba(200, 62, 62, 0.1)';
          } else if (selectedIdx !== null && opt.isCorrect) {
            borderColor = '#2E7D32';
          }

          return (
            <button
              key={idx}
              onClick={() => setSelectedIdx(idx)}
              style={{
                textAlign: 'left',
                padding: '11px 14px',
                borderRadius: '10px',
                border: `1.5px solid ${borderColor}`,
                background: bgColor,
                color: 'var(--text-primary)',
                fontSize: '14px',
                fontWeight: isPicked ? 700 : 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px'
              }}
            >
              <span dangerouslySetInnerHTML={{ __html: renderMathText(opt.label) }} />
              {isPicked && (
                opt.isCorrect
                  ? <CheckCircle2 size={17} color="#2E7D32" style={{ flexShrink: 0 }} />
                  : <XCircle size={17} color="#C83E3E" style={{ flexShrink: 0 }} />
              )}
            </button>
          );
        })}
      </div>

      {chosen && (
        <div style={{
          marginTop: '14px',
          padding: '12px 14px',
          borderRadius: '10px',
          background: chosen.isCorrect ? 'rgba(46, 125, 50, 0.08)' : 'rgba(200, 62, 62, 0.08)',
          fontSize: '13.5px',
          lineHeight: 1.5
        }}>
          <strong style={{ color: chosen.isCorrect ? '#2E7D32' : '#C83E3E' }}>
            {chosen.isCorrect ? 'Верно! ' : 'Не совсем так. '}
          </strong>
          {chosen.explanation && (
            <span dangerouslySetInnerHTML={{ __html: renderMathText(chosen.explanation) }} />
          )}
        </div>
      )}
    </div>
  );
};
