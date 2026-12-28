import React, { useState, useMemo } from 'react';
import { DIFFICULTY_LABELS, LANGUAGE_LEVEL_LABELS, SubjectMeta, formatCharVolume, getLevelMeta, getNodeCharCount } from '../core/subjects';
import { DifficultyTier, KnowledgeDomain, KnowledgeNode } from '../core/types';
import { ArrowUpRight, ArrowRight, CheckCircle2, Plus } from 'lucide-react';

type GroupMode = 'difficulty' | 'topic';

interface HubViewProps {
  domain: KnowledgeDomain;
  selectedSubject: string;
  query: string;
  domainSubjects: SubjectMeta[];
  allNodes: KnowledgeNode[];
  filteredNodes: KnowledgeNode[];
  completedIds: string[];
  onSelectSubject: (subject: string) => void;
  onOpenNode: (node: KnowledgeNode) => void;
  onOpenStudio: () => void;
}

export const HubView: React.FC<HubViewProps> = ({
  domain,
  selectedSubject,
  query,
  domainSubjects,
  filteredNodes,
  completedIds,
  onOpenNode,
  onOpenStudio
}) => {
  const [groupMode, setGroupMode] = useState<GroupMode>('difficulty');

  const subjectMeta = domainSubjects.find((s) => s.name === selectedSubject);
  const isLanguageSubject = Boolean(subjectMeta?.isLanguage);

  const groupedSections = useMemo(() => {
    if (groupMode === 'difficulty') {
      const tiers: DifficultyTier[] = ['intuition', 'mechanics', 'depth'];
      const labels = isLanguageSubject ? LANGUAGE_LEVEL_LABELS : DIFFICULTY_LABELS;
      return tiers
        .map((tier) => ({
          key: tier,
          heading: labels[tier].title,
          items: filteredNodes.filter((n) => n.difficulty === tier)
        }))
        .filter((g) => g.items.length > 0);
    }

    const groups = new Map<string, KnowledgeNode[]>();
    for (const node of filteredNodes) {
      const list = groups.get(node.topicGroup) || [];
      list.push(node);
      groups.set(node.topicGroup, list);
    }
    return Array.from(groups.entries()).map(([topic, items]) => ({
      key: topic,
      heading: `Тема • ${topic}`,
      items
    }));
  }, [filteredNodes, groupMode, isLanguageSubject]);

  return (
    <div style={{ padding: '24px 28px 72px', maxWidth: '1440px', margin: '0 auto' }}>
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: '16px',
        padding: '20px 24px',
        marginBottom: '20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div style={{ maxWidth: '680px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--accent)', marginBottom: '4px', textTransform: 'uppercase' }}>
            {domain === 'school' ? 'Школьная программа' : 'Энциклопедия и гайды'}
            {selectedSubject !== 'Все' ? ` • ${selectedSubject}` : ' • Общая лента'}
          </div>
          <h1 style={{ fontSize: '23px', fontWeight: 800, lineHeight: 1.2, marginBottom: '5px' }}>
            {selectedSubject === 'Все'
              ? (domain === 'school' ? 'Все материалы школьной программы' : 'Все материалы энциклопедии')
              : selectedSubject}
          </h1>
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {subjectMeta
              ? subjectMeta.description
              : (domain === 'school'
                ? 'Выбирай предмет слева или изучай подробные разборы с формулами, примерами и тренировочными задачами.'
                : 'Глубокие прикладные руководства по программированию, медицине, ИИ, искусству и инженерии.')}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {filteredNodes[0] && (
            <button onClick={() => onOpenNode(filteredNodes[0])} style={{ background: 'var(--accent)', color: '#FFFFFF', border: 'none', borderRadius: '9px', padding: '10px 16px', fontWeight: 700, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>Начать изучение</span>
              <ArrowRight size={15} />
            </button>
          )}
          <button onClick={onOpenStudio} style={{ background: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '9px', padding: '10px 15px', fontWeight: 600, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Plus size={14} /> Новый конспект
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ fontSize: '15px', fontWeight: 800 }}>
          {query.trim() ? `Результаты поиска: «${query}»` : `Учебные модули (${filteredNodes.length})`}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--bg-surface)', padding: '4px', borderRadius: '9px', border: '1px solid var(--border)' }}>
          <button
            onClick={() => setGroupMode('difficulty')}
            style={{ padding: '6px 12px', borderRadius: '6px', border: 'none', background: groupMode === 'difficulty' ? 'var(--bg-card)' : 'transparent', color: groupMode === 'difficulty' ? 'var(--accent)' : 'var(--text-secondary)', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
          >
            {isLanguageSubject ? 'По уровням (A1 → C2)' : 'По уровню (Beginner → Advanced)'}
          </button>
          <button
            onClick={() => setGroupMode('topic')}
            style={{ padding: '6px 12px', borderRadius: '6px', border: 'none', background: groupMode === 'topic' ? 'var(--bg-card)' : 'transparent', color: groupMode === 'topic' ? 'var(--accent)' : 'var(--text-secondary)', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
          >
            По темам
          </button>
        </div>
      </div>

      {groupedSections.length === 0 ? (
        <div style={{ background: 'var(--bg-card)', border: '1px dashed var(--border)', borderRadius: '14px', padding: '36px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '14px' }}>
          <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
            В разделе «{selectedSubject}» пока нет опубликованных узлов
          </div>
          <div style={{ marginBottom: '16px' }}>
            Стань первым автором этого предмета и получи именную Soulbound-ачивку.
          </div>
          <button onClick={onOpenStudio} style={{ background: 'var(--accent)', color: '#FFFFFF', border: 'none', borderRadius: '9px', padding: '9px 16px', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}>
            Создать первый конспект
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '26px' }}>
          {groupedSections.map((group) => (
            <div key={group.key}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-secondary)', letterSpacing: '0.05em', marginBottom: '12px', textTransform: 'uppercase' }}>
                {group.heading}
              </div>

              <div className="hub-grid-4">
                {group.items.map((node) => {
                  const done = completedIds.includes(node.id);
                  const levelMeta = getLevelMeta(node.subject, node.difficulty);
                  const totalChars = node.charCount || getNodeCharCount(node.blocks);
                  const charVolume = formatCharVolume(totalChars);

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
                        minHeight: '205px'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '9px', gap: '6px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--accent)', background: 'var(--accent-soft)', padding: '3px 7px', borderRadius: '5px' }}>
                            {node.subject}
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                            {node.ageRating && node.ageRating !== '0+' && (
                              <span style={{ fontSize: '10px', fontWeight: 800, color: '#C83E3E', background: 'rgba(200, 62, 62, 0.12)', border: '1px solid rgba(200, 62, 62, 0.35)', padding: '1px 5px', borderRadius: '4px' }}>
                                {node.ageRating}
                              </span>
                            )}
                            <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-secondary)', background: 'var(--bg-surface)', padding: '2px 6px', borderRadius: '5px' }}>
                              {levelMeta.badge.split(' • ')[0]}
                            </span>
                          </div>
                        </div>

                        <h3 style={{ fontSize: '15.5px', fontWeight: 800, lineHeight: 1.32, marginBottom: '6px' }}>
                          {node.title}
                        </h3>
                        <p style={{
                          fontSize: '12.5px',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.45,
                          marginBottom: '12px',
                          display: '-webkit-box',
                          WebkitLineClamp: 3,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden'
                        }}>
                          {node.subtitle}
                        </p>
                      </div>

                      <div style={{ borderTop: '1px solid var(--border)', paddingTop: '9px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px', gap: '6px' }}>
                        <span style={{ color: done ? 'var(--accent)' : 'var(--text-secondary)', fontFamily: 'var(--font-mono)', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: done ? 700 : 500 }}>
                          {done && <CheckCircle2 size={12} />}
                          <span>{charVolume} • {node.readTime}</span>
                        </span>
                        <span style={{ color: 'var(--accent)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '2px', flexShrink: 0 }}>
                          Открыть <ArrowUpRight size={13} />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
