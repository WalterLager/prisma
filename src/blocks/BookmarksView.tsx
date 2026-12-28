import React from 'react';
import { KnowledgeNode } from '../core/types';
import { formatCharVolume, getLevelMeta, getNodeCharCount } from '../core/subjects';
import { ArrowUpRight } from 'lucide-react';

interface BookmarksViewProps {
  nodes: KnowledgeNode[];
  onOpenNode: (node: KnowledgeNode) => void;
}

export const BookmarksView: React.FC<BookmarksViewProps> = ({ nodes, onOpenNode }) => {
  return (
    <div style={{ padding: '24px 28px 72px', maxWidth: '1440px', margin: '0 auto' }}>
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '16px', padding: '20px 24px', marginBottom: '20px' }}>
        <div style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--accent)', textTransform: 'uppercase', marginBottom: '4px' }}>
          ЛОКАЛЬНЫЙ АРХИВ УСТРОЙСТВА (LOCALSTORAGE + COOKIE)
        </div>
        <h1 style={{ fontSize: '23px', fontWeight: 800 }}>Избранные учебные модули ({nodes.length})</h1>
      </div>

      {nodes.length === 0 ? (
        <div style={{ background: 'var(--bg-card)', border: '1px dashed var(--border)', borderRadius: '14px', padding: '36px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '14px' }}>
          В избранном пока пусто. Открой любую статью и нажми кнопку <strong>«В закладки»</strong> в верхней панели конспекта.
        </div>
      ) : (
        <div className="hub-grid-4">
          {nodes.map((node) => {
            const levelMeta = getLevelMeta(node.subject, node.difficulty);
            const charVolume = formatCharVolume(node.charCount || getNodeCharCount(node.blocks));
            return (
              <div
                key={node.id}
                onClick={() => onOpenNode(node)}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: '14px',
                  padding: '15px 16px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: '195px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '6px' }}>
                    <span style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--accent)', background: 'var(--accent-soft)', padding: '3px 7px', borderRadius: '5px' }}>
                      {node.subject}
                    </span>
                    <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-secondary)', background: 'var(--bg-surface)', padding: '2px 6px', borderRadius: '5px' }}>
                      {levelMeta.badge.split(' • ')[0]}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '15.5px', fontWeight: 800, lineHeight: 1.32, marginBottom: '6px' }}>{node.title}</h3>
                  <p style={{
                    fontSize: '12.5px',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.45,
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    {node.subtitle}
                  </p>
                </div>

                <div style={{ borderTop: '1px solid var(--border)', paddingTop: '9px', marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px' }}>
                  <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{charVolume} • {node.readTime}</span>
                  <span style={{ color: 'var(--accent)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                    Читать <ArrowUpRight size={13} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
