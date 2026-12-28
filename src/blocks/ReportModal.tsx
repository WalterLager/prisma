import React, { useState } from 'react';
import { Flag, X, Send, Check } from 'lucide-react';

interface ReportModalProps {
  nodeId: string;
  nodeTitle: string;
  onClose: () => void;
}

const REASONS = [
  'Фактическая ошибка или неточность',
  'Нейрослоп / вода без смысла',
  'Спам, реклама или нарушение правил',
  'Сломанная формула или картинка'
];

export const ReportModal: React.FC<ReportModalProps> = ({ nodeId, nodeTitle, onClose }) => {
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const reportText = [
      '🚨 ЖАЛОБА НА СТАТЬЮ PRISMA',
      `Статья: ${nodeTitle}`,
      `ID: ${nodeId}`,
      `Причина: ${reason}`,
      `Описание: ${details.trim() || 'Без дополнительного описания'}`
    ].join('\n');

    if (navigator.clipboard) {
      navigator.clipboard.writeText(reportText).catch(() => {});
    }

    const botUrl = 'https://' + 't.me/prisma_edu_bot?start=report_' + encodeURIComponent(nodeId);
    window.open(botUrl, '_blank', 'noopener,noreferrer');
    setSent(true);
  };

  return (
    <div className="quiz-modal-overlay">
      <div className="quiz-modal-sheet" style={{ maxWidth: '480px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '16px', color: '#C83E3E' }}>
            <Flag size={18} />
            <span>Сообщить о проблеме в статье</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: 'var(--text-primary)' }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '14px' }}>
          Материал: <strong style={{ color: 'var(--text-primary)' }}>{nodeTitle}</strong>
        </div>

        {sent ? (
          <div style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent)', borderRadius: '12px', padding: '16px', fontSize: '13.5px', lineHeight: 1.5 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, color: 'var(--accent)', marginBottom: '6px' }}>
              <Check size={16} /> Текст жалобы скопирован!
            </div>
            Вставь скопированное сообщение в открывшийся чат <strong>@prisma_edu_bot</strong> и отправь — модератор сразу получит уведомление.
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {REASONS.map((r) => (
                <label
                  key={r}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '9px 12px',
                    borderRadius: '9px',
                    border: reason === r ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                    background: reason === r ? 'var(--accent-soft)' : 'var(--bg-surface)',
                    fontSize: '13px',
                    fontWeight: reason === r ? 700 : 500,
                    cursor: 'pointer'
                  }}
                >
                  <input
                    type="radio"
                    name="reason"
                    checked={reason === r}
                    onChange={() => setReason(r)}
                    style={{ accentColor: 'var(--accent)' }}
                  />
                  <span>{r}</span>
                </label>
              ))}
            </div>

            <textarea
              rows={3}
              maxLength={400}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Кратко опиши, что именно не так (до 400 символов)..."
              style={{
                width: '100%',
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: '10px',
                padding: '10px 12px',
                color: 'var(--text-primary)',
                fontSize: '13.5px',
                resize: 'vertical',
                outline: 'none'
              }}
            />

            <button
              type="submit"
              style={{
                background: '#C83E3E',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '10px',
                padding: '11px 16px',
                fontSize: '13.5px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px'
              }}
            >
              <Send size={15} /> Отправить жалобу в бот
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
