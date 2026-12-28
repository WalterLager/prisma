import React, { useState, useMemo } from 'react';
import { KnowledgeNode } from '../core/types';
import { renderMathText } from '../core/parser';
import { X, Users, Copy, Check, CheckCircle2, XCircle, Trophy, RotateCcw } from 'lucide-react';

interface ClassroomQuizModalProps {
  node: KnowledgeNode;
  allNodes: KnowledgeNode[];
  onClose: () => void;
}

interface ParsedQuestion {
  sourceTitle: string;
  question: string;
  options: { label: string; explanation?: string; isCorrect: boolean }[];
}

export const ClassroomQuizModal: React.FC<ClassroomQuizModalProps> = ({ node, allNodes, onClose }) => {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [finished, setFinished] = useState(false);
  const [copied, setCopied] = useState(false);

  const roomCode = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < node.id.length; i++) {
      hash = (hash * 31 + node.id.charCodeAt(i)) % 9000;
    }
    return String(1000 + Math.abs(hash));
  }, [node.id]);

  const questions: ParsedQuestion[] = useMemo(() => {
    const extractFromNode = (target: KnowledgeNode): ParsedQuestion[] =>
      target.blocks
        .filter((b) => b.type === 'quiz')
        .map((b) => {
          const lines = b.content.split('\n').map((l) => l.trim()).filter(Boolean);
          const qLines: string[] = [];
          const opts: { label: string; explanation?: string; isCorrect: boolean }[] = [];

          for (const line of lines) {
            const m = line.match(/^-\s*\[(x|X|\s)\]\s*(.+)$/);
            if (m) {
              const parts = m[2].split(/\s+—\s+/);
              opts.push({
                label: parts[0],
                explanation: parts.slice(1).join(' — ') || undefined,
                isCorrect: m[1].toLowerCase() === 'x'
              });
            } else {
              qLines.push(line);
            }
          }

          return { sourceTitle: target.title, question: qLines.join(' '), options: opts };
        })
        .filter((q) => q.options.length > 0);

    const own = extractFromNode(node);
    const sameSubject = allNodes
      .filter((n) => n.id !== node.id && n.subject === node.subject)
      .flatMap(extractFromNode);

    return [...own, ...sameSubject].slice(0, 5);
  }, [node, allNodes]);

  const shareQuizLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?node=${encodeURIComponent(node.id)}&quiz=1`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const correctCount = questions.reduce((acc, q, idx) => {
    const picked = answers[idx];
    if (picked !== undefined && q.options[picked]?.isCorrect) {
      return acc + 1;
    }
    return acc;
  }, 0);

  return (
    <div className="quiz-modal-overlay">
      <div className="quiz-modal-sheet">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '16px' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '4px' }}>
              <Users size={14} /> БЛИЦ-КВИЗ • КОМНАТА #{roomCode}
            </div>
            <h2 className="quiz-modal-title">{node.subject}: экспресс-проверка</h2>
          </div>

          <button onClick={onClose} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '9px', padding: '8px', cursor: 'pointer', color: 'var(--text-primary)', flexShrink: 0 }}>
            <X size={18} />
          </button>
        </div>

        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: '12px',
          padding: '12px 14px',
          marginBottom: '18px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          fontSize: '12.5px'
        }}>
          <span style={{ color: 'var(--text-secondary)', flex: 1, minWidth: '200px' }}>
            Ученики открывают ссылку без регистрации и сразу проходят тест на телефоне или ПК.
          </span>
          <button
            onClick={shareQuizLink}
            style={{
              background: 'var(--accent-soft)',
              color: 'var(--accent)',
              border: '1px solid var(--accent)',
              borderRadius: '8px',
              padding: '8px 12px',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px'
            }}
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            {copied ? 'Ссылка скопирована' : 'Ссылка для класса'}
          </button>
        </div>

        {questions.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '14px' }}>
            Для этого раздела пока не добавлены контрольные вопросы. Добавь их через Визуальный конструктор!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {questions.map((q, qIdx) => {
              const picked = answers[qIdx];
              return (
                <div key={qIdx} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '16px 18px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Вопрос {qIdx + 1} из {questions.length} • {q.sourceTitle}
                  </div>
                  <div
                    style={{ fontSize: '15px', fontWeight: 700, marginBottom: '12px', lineHeight: 1.45 }}
                    dangerouslySetInnerHTML={{ __html: renderMathText(q.question) }}
                  />

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {q.options.map((opt, oIdx) => {
                      const isSelected = picked === oIdx;
                      let border = 'var(--border)';
                      let bg = 'var(--bg-surface)';

                      if (finished) {
                        if (opt.isCorrect) {
                          border = '#2E7D32';
                          bg = 'rgba(46, 125, 50, 0.1)';
                        } else if (isSelected) {
                          border = '#C83E3E';
                          bg = 'rgba(200, 62, 62, 0.1)';
                        }
                      } else if (isSelected) {
                        border = 'var(--accent)';
                        bg = 'var(--accent-soft)';
                      }

                      return (
                        <button
                          key={oIdx}
                          disabled={finished}
                          onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                          style={{
                            textAlign: 'left',
                            padding: '12px 14px',
                            minHeight: '44px',
                            borderRadius: '10px',
                            border: `1.5px solid ${border}`,
                            background: bg,
                            color: 'var(--text-primary)',
                            fontSize: '13.5px',
                            fontWeight: isSelected ? 700 : 500,
                            cursor: finished ? 'default' : 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '8px'
                          }}
                        >
                          <span dangerouslySetInnerHTML={{ __html: renderMathText(opt.label) }} />
                          {finished && opt.isCorrect && <CheckCircle2 size={16} color="#2E7D32" style={{ flexShrink: 0 }} />}
                          {finished && isSelected && !opt.isCorrect && <XCircle size={16} color="#C83E3E" style={{ flexShrink: 0 }} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {!finished ? (
              <button
                onClick={() => setFinished(true)}
                disabled={Object.keys(answers).length < questions.length}
                style={{
                  background: Object.keys(answers).length < questions.length ? 'var(--bg-surface)' : 'var(--accent)',
                  color: Object.keys(answers).length < questions.length ? 'var(--text-secondary)' : '#FFFFFF',
                  border: '1px solid var(--border)',
                  borderRadius: '11px',
                  padding: '13px 20px',
                  fontSize: '14px',
                  fontWeight: 800,
                  cursor: Object.keys(answers).length < questions.length ? 'default' : 'pointer'
                }}
              >
                {Object.keys(answers).length < questions.length
                  ? `Ответьте на все вопросы (${Object.keys(answers).length}/${questions.length})`
                  : 'Завершить блиц и проверить результат'}
              </button>
            ) : (
              <div style={{
                background: 'var(--accent-soft)',
                border: '1.5px solid var(--accent)',
                borderRadius: '14px',
                padding: '16px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Trophy size={24} color="var(--accent)" style={{ flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--accent)' }}>
                      Результат: {correctCount} из {questions.length} ({Math.round((correctCount / questions.length) * 100)}%)
                    </div>
                    <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                      Все правильные ответы подсвечены зелёным выше.
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => { setAnswers({}); setFinished(false); }}
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: '9px',
                    padding: '9px 14px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <RotateCcw size={14} /> Пройти заново
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
