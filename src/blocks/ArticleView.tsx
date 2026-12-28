import React, { useState, useEffect, useRef } from 'react';
import { KnowledgeNode } from '../core/types';
import { BlockRenderer } from './BlockRenderer';
import { WikiReferenceDrawer } from './WikiReferenceDrawer';
import { LanguagePronounceBar } from './LanguagePronounceBar';
import { ClassroomQuizModal } from './ClassroomQuizModal';
import { ReportModal } from './ReportModal';
import { VellumBridgeCard } from './VellumBridgeCard';
import { ArticleSearchBar } from './ArticleSearchBar';
import { ShieldCheck, GitCommit, Award, Eye, CheckCircle2, Share2, Check, ArrowUpRight, Search, Bookmark, FileSpreadsheet, Users } from 'lucide-react';

interface ArticleViewProps {
  node: KnowledgeNode;
  allNodes: KnowledgeNode[];
  focusMode: boolean;
  isCompleted: boolean;
  isBookmarked: boolean;
  onToggleComplete: () => void;
  onToggleBookmark: () => void;
  onToggleFocus: () => void;
  onSelectTopicLink: (topicName: string) => void;
}

export const ArticleView: React.FC<ArticleViewProps> = ({
  node,
  allNodes,
  focusMode,
  isCompleted,
  isBookmarked,
  onToggleComplete,
  onToggleBookmark,
  onToggleFocus,
  onSelectTopicLink
}) => {
  const [copied, setCopied] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [cheatSheetMode, setCheatSheetMode] = useState(false);
  const [ageConfirmedFor, setAgeConfirmedFor] = useState<string | null>(null);
  const [inArticleSearchOpen, setInArticleSearchOpen] = useState(false);
  const [inArticleQuery, setInArticleQuery] = useState('');
  const [matchCount, setMatchCount] = useState(0);
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const containerRef = useRef<HTMLElement>(null);

  const [quizModalOpen, setQuizModalOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('quiz') === '1';
  });

  // Перехват Ctrl+F / Cmd+F для мгновенного поиска по открытой статье
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setInArticleSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Сброс поиска при смене статьи
  useEffect(() => {
    setInArticleQuery('');
    setMatchCount(0);
    setActiveMatchIdx(0);
  }, [node.id]);

  // Подсчёт и прокрутка к подсвеченным совпадениям <mark class="prisma-hl">
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const marks = Array.from(root.querySelectorAll('mark.prisma-hl')) as HTMLElement[];
    setMatchCount(marks.length);
    marks.forEach((m, i) => m.classList.toggle('is-active', i === activeMatchIdx));
    if (marks[activeMatchIdx]) {
      marks[activeMatchIdx].scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [inArticleQuery, activeMatchIdx, cheatSheetMode, node]);

  const handleStepMatch = (dir: -1 | 1) => {
    if (matchCount === 0) return;
    setActiveMatchIdx((prev) => (prev + dir + matchCount) % matchCount);
  };

  const handleShareLink = () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?node=${encodeURIComponent(node.id)}`;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const findLinkedNode = (label: string) => {
    const clean = label.toLowerCase();
    return allNodes.find(
      (n) =>
        n.id !== node.id &&
        (n.title.toLowerCase().includes(clean) ||
          clean.includes(n.title.toLowerCase().split(':')[0].split(' без ')[0].trim()) ||
          n.topicGroup.toLowerCase().includes(clean))
    );
  };

  const renderTopicPill = (label: string) => {
    const linked = findLinkedNode(label);
    return (
      <button
        key={label}
        onClick={() => onSelectTopicLink(label)}
        title={linked ? `Перейти к узлу: ${linked.title}` : `Найти материалы по теме «${label}»`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          background: linked ? 'var(--accent-soft)' : 'var(--bg-card)',
          color: linked ? 'var(--accent)' : 'var(--text-primary)',
          border: linked ? '1px solid var(--accent)' : '1px solid var(--border)',
          borderRadius: '7px',
          padding: '4px 9px',
          fontSize: '12px',
          fontWeight: linked ? 700 : 500,
          cursor: 'pointer'
        }}
      >
        <span>{label}</span>
        {linked ? <ArrowUpRight size={12} /> : <Search size={11} opacity={0.6} />}
      </button>
    );
  };

  const displayedBlocks = cheatSheetMode
    ? node.blocks.filter((b) => b.type === 'rule' || b.type === 'example' || b.type === 'quiz' || b.type === 'code')
    : node.blocks;

  const needsAgeGate = (node.ageRating === '16+' || node.ageRating === '18+') && ageConfirmedFor !== node.id;
  if (needsAgeGate) {
    return (
      <main className="reader-column">
        <div style={{ background: 'var(--bg-card)', border: '1.5px solid #C83E3E', borderRadius: '18px', padding: '32px', textAlign: 'center', marginTop: '24px' }}>
          <div style={{ display: 'inline-block', background: 'rgba(200, 62, 62, 0.14)', color: '#C83E3E', fontWeight: 900, fontSize: '15px', padding: '6px 14px', borderRadius: '9px', marginBottom: '14px' }}>
            ОГРАНИЧЕНИЕ ПО ВОЗРАСТУ • {node.ageRating}
          </div>
          <h2 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '10px' }}>{node.title}</h2>
          <p style={{ fontSize: '14.5px', color: 'var(--text-secondary)', maxWidth: '520px', margin: '0 auto 22px', lineHeight: 1.6 }}>
            Этот материал относится к специализированной медицинской или академической тематике с маркировкой <strong>{node.ageRating}</strong>. Подтвердите свой возраст для продолжения чтения.
          </p>
          <button
            onClick={() => setAgeConfirmedFor(node.id)}
            style={{ background: 'var(--accent)', color: '#FFFFFF', border: 'none', borderRadius: '10px', padding: '11px 22px', fontSize: '13.5px', fontWeight: 700, cursor: 'pointer' }}
          >
            Мне исполнилось {node.ageRating === '18+' ? '18' : '16'} лет — открыть конспект
          </button>
        </div>
            {reportOpen && <ReportModal nodeId={node.id} nodeTitle={node.title} onClose={() => setReportOpen(false)} />}
    </main>
    );
  }

  return (
    <main ref={containerRef} className="reader-column">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '10px', flexWrap: 'wrap' }}>
        <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent)' }}>
          {node.subject} • {node.topicGroup}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            onClick={() => {
              setInArticleSearchOpen((prev) => !prev);
              setInArticleQuery('');
            }}
            title="Поиск по тексту статьи (Ctrl+F)"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              background: inArticleSearchOpen ? 'var(--accent)' : 'var(--bg-card)',
              border: inArticleSearchOpen ? '1px solid var(--accent)' : '1px solid var(--border)',
              borderRadius: '8px',
              padding: '6px 11px',
              fontSize: '12px',
              fontWeight: 700,
              color: inArticleSearchOpen ? '#FFFFFF' : 'var(--text-primary)',
              cursor: 'pointer'
            }}
          >
            <Search size={13} />
            В тексте
          </button>

          <button
            onClick={() => setQuizModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              background: 'var(--accent-soft)',
              border: '1px solid var(--accent)',
              borderRadius: '8px',
              padding: '6px 11px',
              fontSize: '12px',
              fontWeight: 700,
              color: 'var(--accent)',
              cursor: 'pointer'
            }}
          >
            <Users size={13} />
            Блиц для класса
          </button>

          <button
            onClick={() => setCheatSheetMode(!cheatSheetMode)}
            title="Оставить только правила, формулы, примеры и тест"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              background: cheatSheetMode ? 'var(--accent)' : 'var(--bg-card)',
              border: cheatSheetMode ? '1px solid var(--accent)' : '1px solid var(--border)',
              borderRadius: '8px',
              padding: '6px 11px',
              fontSize: '12px',
              fontWeight: 700,
              color: cheatSheetMode ? '#FFFFFF' : 'var(--text-primary)',
              cursor: 'pointer'
            }}
          >
            <FileSpreadsheet size={13} />
            {cheatSheetMode ? 'Полный конспект' : 'Шпаргалка'}
          </button>

          <button
            onClick={onToggleBookmark}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              background: isBookmarked ? 'var(--accent-soft)' : 'var(--bg-card)',
              border: isBookmarked ? '1px solid var(--accent)' : '1px solid var(--border)',
              borderRadius: '8px',
              padding: '6px 11px',
              fontSize: '12px',
              fontWeight: 700,
              color: isBookmarked ? 'var(--accent)' : 'var(--text-primary)',
              cursor: 'pointer'
            }}
          >
            <Bookmark size={13} fill={isBookmarked ? 'currentColor' : 'none'} />
            {isBookmarked ? 'В закладках' : 'В закладки'}
          </button>

          <button
            onClick={handleShareLink}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: 600,
              color: copied ? 'var(--accent)' : 'var(--text-primary)',
              cursor: 'pointer'
            }}
          >
            {copied ? <Check size={14} /> : <Share2 size={14} />}
            {copied ? 'Ссылка скопирована' : 'Ссылка для класса'}
          </button>

          <button
            onClick={onToggleFocus}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              cursor: 'pointer'
            }}
          >
            <Eye size={14} />
            {focusMode ? 'Показать меню' : 'Режим чтения'}
          </button>
        </div>
      </div>

      {inArticleSearchOpen && (
        <ArticleSearchBar
          query={inArticleQuery}
          matchCount={matchCount}
          activeMatchIdx={activeMatchIdx}
          onChangeQuery={(q) => {
            setInArticleQuery(q);
            setActiveMatchIdx(0);
          }}
          onStepMatch={handleStepMatch}
          onClose={() => {
            setInArticleSearchOpen(false);
            setInArticleQuery('');
          }}
        />
      )}

      <h1 style={{ fontSize: '34px', lineHeight: 1.2, fontWeight: 800, marginBottom: '8px' }}>
        {node.title}
      </h1>
      <p style={{ fontSize: '17px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
        {node.subtitle}
      </p>

      {cheatSheetMode && (
        <div style={{
          background: 'var(--accent-soft)',
          border: '1px solid var(--accent)',
          borderRadius: '10px',
          padding: '10px 14px',
          marginBottom: '20px',
          fontSize: '12.5px',
          fontWeight: 700,
          color: 'var(--accent)'
        }}>
          Режим быстрой шпаргалки перед зачётом: показаны только выжимка правил, формул, примеров и контрольный тест.
        </div>
      )}

      {!cheatSheetMode && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px', marginBottom: '28px', fontSize: '13px' }}>
          <div style={{ background: 'var(--bg-surface)', padding: '12px 16px', borderRadius: '10px' }}>
            <div style={{ color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 700, fontSize: '11.5px', textTransform: 'uppercase' }}>
              База до этой темы:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {node.requires.map(renderTopicPill)}
            </div>
          </div>
          <div style={{ background: 'var(--bg-surface)', padding: '12px 16px', borderRadius: '10px' }}>
            <div style={{ color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 700, fontSize: '11.5px', textTransform: 'uppercase' }}>
              Открывает дальше:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {node.unlocks.map(renderTopicPill)}
            </div>
          </div>
        </div>
      )}

      {displayedBlocks.map((block, idx) => (
        <div key={idx}>
          <BlockRenderer block={block} highlightQuery={inArticleSearchOpen ? inArticleQuery : ''} />
          {(block.type === 'example' || block.type === 'rule') && (
            <LanguagePronounceBar subject={node.subject} rawText={block.content} />
          )}
        </div>
      ))}

      <VellumBridgeCard subject={node.subject} nodeTitle={node.title} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginTop: '20px' }}>
        <WikiReferenceDrawer queryTitle={node.title} />

        <button
          onClick={onToggleComplete}
          style={{
            marginTop: '24px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: isCompleted ? 'var(--accent)' : 'var(--bg-card)',
            color: isCompleted ? '#FFFFFF' : 'var(--text-primary)',
            border: isCompleted ? '1px solid var(--accent)' : '1px solid var(--border)',
            borderRadius: '9px',
            padding: '8px 16px',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          <CheckCircle2 size={16} />
          {isCompleted ? 'Узел изучен ✓' : 'Отметить тему изученной'}
        </button>
          <button
            onClick={() => setReportOpen(true)}
            style={{
              marginTop: "24px",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "transparent",
              color: "var(--text-secondary)",
              border: "1px solid var(--border)",
              borderRadius: "9px",
              padding: "8px 13px",
              fontSize: "12.5px",
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            Пожаловаться
          </button>
      </div>

      <section style={{ marginTop: '36px', paddingTop: '24px', borderTop: '1px solid var(--border)', fontSize: '13px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px', fontWeight: 700 }}>
          <ShieldCheck size={18} color="var(--accent)" />
          <span>ВЕРИФИЦИРОВАННЫЙ УЗЕЛ • {node.verifiedBy}</span>
        </div>

        {node.chain.map((commit) => (
          <div key={commit.hash} style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: '12px',
            padding: '14px 18px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                <GitCommit size={14} color="var(--accent)" />
                <span>{commit.authorName}</span>
                <span style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>{commit.hash.toUpperCase()}</span>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>({commit.role})</span>
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                SHA-256: {commit.hash} • {commit.timestamp}
              </div>
            </div>

            {commit.badge && (
              <div style={{
                background: 'var(--accent-soft)',
                border: '1px solid var(--accent)',
                borderRadius: '8px',
                padding: '6px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <Award size={16} color="var(--accent)" />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '12px', color: 'var(--accent)' }}>{commit.badge.title}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-secondary)' }}>{commit.badge.hash}</div>
                </div>
              </div>
            )}
          </div>
        ))}
      </section>

      {quizModalOpen && (
        <ClassroomQuizModal
          node={node}
          allNodes={allNodes}
          onClose={() => setQuizModalOpen(false)}
        />
      )}
    </main>
  );
};
