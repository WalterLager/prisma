import React, { useState, useMemo, useEffect } from 'react';
import { BlockRenderer } from '../blocks/BlockRenderer';
import { DIFFICULTY_LABELS, SUBJECT_CATALOG, getSubjectDomain } from '../core/subjects';
import { AgeRating, BlockType, ContentBlock, DifficultyTier, PrismaUser } from '../core/types';
import { buildCategoryBadge, calculateArticleBookPoints } from '../core/gamification';
import { rewardUserForContribution } from '../auth/authService';
import { VisualDraftBlock } from './studioTypes';
import { VisualBlockEditor } from './VisualBlockEditor';
import { Send, CheckCircle2, AlertTriangle, Scale, Plus, RotateCcw } from 'lucide-react';

interface ArticleStudioProps {
  user: PrismaUser | null;
  onUpdateUser: (u: PrismaUser) => void;
  onRequestAuth: () => void;
}

const DRAFT_STORAGE_KEY = 'prisma_studio_draft_v1';

const INITIAL_BLOCKS: VisualDraftBlock[] = [
  {
    id: 'b-intro',
    type: 'prose',
    title: '',
    content: 'Краткое вступление в 2–3 предложения: какую конкретную задачу решает эта тема и почему её важно понять глубоко.'
  },
  {
    id: 'b-intuition',
    type: 'intuition',
    title: 'Объяснение на пальцах',
    content: 'Наглядная жизненная метафора без сложных терминов — так, чтобы понял человек без предварительной подготовки.'
  },
  {
    id: 'b-rule',
    type: 'rule',
    title: 'Главное правило и формула',
    content: 'Чёткая выжимка для подготовки к экзамену или практике: определения, формулы и пошаговый алгоритм.'
  },
  {
    id: 'b-quiz',
    type: 'quiz',
    title: 'Проверка понимания',
    content: '',
    quizQuestion: 'Контрольный вопрос по теме для закрепления материала?',
    quizOptions: [
      { text: 'Правильный вариант ответа', explanation: 'Короткое пояснение, почему этот ответ верный', isCorrect: true },
      { text: 'Типовая ошибка ученика', explanation: 'Разбор, в чём именно здесь ловушка', isCorrect: false },
      { text: 'Третий вариант ответа', explanation: 'Почему этот вариант не подходит', isCorrect: false }
    ]
  }
];

function serializeQuizToMarkdown(b: VisualDraftBlock): string {
  const q = (b.quizQuestion || '').trim();
  const opts = (b.quizOptions || [])
    .filter((o) => o.text.trim())
    .map((o) => `- [${o.isCorrect ? 'x' : ' '}] ${o.text.trim()}${o.explanation.trim() ? ` — ${o.explanation.trim()}` : ''}`)
    .join('\n');
  return `${q}\n${opts}`.trim();
}

export const ArticleStudio: React.FC<ArticleStudioProps> = ({ user, onUpdateUser, onRequestAuth }) => {
  const savedDraft = useMemo(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  const [subject, setSubject] = useState<string>(savedDraft?.subject || SUBJECT_CATALOG[11].name);
  const [difficulty, setDifficulty] = useState<DifficultyTier>(savedDraft?.difficulty || 'mechanics');
  const [ageRating, setAgeRating] = useState<AgeRating>(savedDraft?.ageRating || '0+');
  const [topicGroup, setTopicGroup] = useState<string>(savedDraft?.topicGroup || 'Основные темы');
  const [title, setTitle] = useState<string>(savedDraft?.title || 'Новый учебный модуль');
  const [subtitle, setSubtitle] = useState<string>(savedDraft?.subtitle || 'Понятный разбор темы от интуиции до решения задач');
  const [requires, setRequires] = useState<string>(savedDraft?.requires || 'Базовая арифметика');
  const [unlocks, setUnlocks] = useState<string>(savedDraft?.unlocks || 'Следующие темы раздела');
  const [blocks, setBlocks] = useState<VisualDraftBlock[]>(savedDraft?.blocks || INITIAL_BLOCKS);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exportRewardInfo, setExportRewardInfo] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ subject, difficulty, ageRating, topicGroup, title, subtitle, requires, unlocks, blocks })
      );
    } catch {
      // Игнорируем переполнение хранилища
    }
  }, [subject, difficulty, ageRating, topicGroup, title, subtitle, requires, unlocks, blocks]);

  const resetDraft = () => {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    setTitle('Новый учебный модуль');
    setSubtitle('Понятный разбор темы от интуиции до решения задач');
    setBlocks(INITIAL_BLOCKS);
  };

  const tierMeta = DIFFICULTY_LABELS[difficulty];

  const addBlock = (type: BlockType) => {
    const id = `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const defaults: Record<BlockType, Partial<VisualDraftBlock>> = {
      prose: { title: '', content: '' },
      intuition: { title: 'На пальцах', content: '' },
      rule: { title: 'Правило / Формула', content: '' },
      example: { title: 'Пошаговый разбор примера', content: '' },
      evidence: { title: 'Первоисточник и доказательная база', sourceRef: 'Учебник / DOI', content: '' },
      code: { title: '', language: 'typescript', content: '' },
      media: { title: 'Наглядная схема', content: '', mediaUrl: '' },
      depth: { title: 'Глубина (Уровень универа)', content: '' },
      widget: { title: 'Интерактивный симулятор', widgetName: 'ohm-circuit', content: '' },
      quiz: {
        title: 'Проверка понимания',
        content: '',
        quizQuestion: '',
        quizOptions: [
          { text: '', explanation: '', isCorrect: true },
          { text: '', explanation: '', isCorrect: false },
          { text: '', explanation: '', isCorrect: false }
        ]
      }
    };

    setBlocks((prev) => [...prev, { id, type, title: '', content: '', ...defaults[type] }]);
  };

  const updateBlock = (idx: number, updated: VisualDraftBlock) => {
    setBlocks((prev) => prev.map((b, i) => (i === idx ? updated : b)));
  };

  const moveBlock = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= blocks.length) return;
    setBlocks((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const deleteBlock = (idx: number) => {
    setBlocks((prev) => prev.filter((_, i) => i !== idx));
  };

  const previewBlocks: ContentBlock[] = useMemo(() => {
    return blocks.map((b) => ({
      type: b.type,
      title: b.title || undefined,
      content: b.type === 'quiz' ? serializeQuizToMarkdown(b) : b.content,
      widgetName: b.widgetName,
      sourceRef: b.sourceRef,
      language: b.language,
      mediaUrl: b.mediaUrl
    }));
  }, [blocks]);

  const charCount = useMemo(() => {
    return previewBlocks.reduce((sum, b) => sum + (b.content?.length || 0) + (b.title?.length || 0), 0);
  }, [previewBlocks]);

  const isTooShort = charCount < tierMeta.minChars;
  const isTooLong = charCount > tierMeta.maxChars;

  const handleExportMarkdown = () => {
    if (!user) {
      onRequestAuth();
      return;
    }

    const slug = title
      .toLowerCase()
      .replace(/[^a-zа-я0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'new-article';

    const domain = getSubjectDomain(subject);
    const estMinutes = Math.max(4, Math.round(charCount / 550));

    const bodyMd = blocks
      .map((b) => {
        if (b.type === 'prose') return b.content.trim();
        if (b.type === 'widget') return `:::widget[${b.widgetName || 'derivative-slider'}]\n:::`;
        if (b.type === 'code') return `\`\`\`${b.language || 'code'}\n${b.content.trim()}\n\`\`\``;
        if (b.type === 'media') return `:::${b.type}[${b.title || 'Иллюстрация'}]{src="${b.mediaUrl || ''}"}\n:::`;
        if (b.type === 'evidence') return `:::evidence[${b.title || 'Первоисточник'}]{source="${b.sourceRef || ''}"}\n${b.content.trim()}\n:::`;
        if (b.type === 'quiz') return `:::quiz[${b.title || 'Проверка понимания'}]\n${serializeQuizToMarkdown(b)}\n:::`;
        return `:::${b.type}[${b.title || ''}]\n${b.content.trim()}\n:::`;
      })
      .filter(Boolean)
      .join('\n\n');

    const fullFile = `---
domain: ${domain}
subject: ${subject}
topicGroup: ${topicGroup}
difficulty: ${difficulty}
ageRating: ${ageRating}
levelTag: ${tierMeta.badge}
title: ${title}
subtitle: ${subtitle}
readTime: ${estMinutes} мин
requires: ${requires}
unlocks: ${unlocks}
author_name: ${user.displayName}
author_nick: ${user.publicHash}
---

${bodyMd}
`;

    try { navigator.clipboard.writeText(fullFile); } catch {}
    const ownerEmail = 'infinitewalter09' + '@' + 'gmail.com';
    const mailSubject = encodeURIComponent(`[Prisma On-Request] Новый модуль: ${title} (@${user.nickname})`);
    const mailBody = encodeURIComponent(
      `Привет, Walter!\n\nПредлагаю новый учебный модуль для публикации в Prisma (текст модуля также скопирован в буфер обмена):\n\n${fullFile.slice(0, 1500)}`
    );
    window.location.href = `mailto:${ownerEmail}?subject=${mailSubject}&body=${mailBody}`;
    const earnedBp = calculateArticleBookPoints(difficulty, charCount);
    const badge = buildCategoryBadge(subject, difficulty);
    const updatedUser = rewardUserForContribution(user, earnedBp, badge);
    onUpdateUser(updatedUser);
    setExportRewardInfo(`+${earnedBp} BP и ачивка «${badge.title}» начислены в профиль!`);
    setTimeout(() => setExportRewardInfo(null), 5500);
  };

  

  return (
    <div style={{ padding: '28px 32px 80px', maxWidth: '1320px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '22px' }}>
        <div>
          <h1 style={{ fontSize: '26px', fontWeight: 800, marginBottom: '4px' }}>Визуальный конструктор узла Prisma</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            Черновик автоматически сохраняется в браузере. Собирай карточки без кода и проверяй результат справа.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            onClick={resetDraft}
            style={{
              background: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border)',
              borderRadius: '10px',
              padding: '10px 14px',
              fontWeight: 600,
              fontSize: '12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <RotateCcw size={14} /> Сбросить черновик
          </button>

          <button
            onClick={handleExportMarkdown}
            style={{
              background: 'var(--accent)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '10px',
              padding: '10px 18px',
              fontWeight: 700,
              fontSize: '13px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <Send size={16} />
            {user ? `Отправить заявку на публикацию (@${user.nickname})` : 'Войти и предложить модуль'}
          </button>
        </div>
      </div>

      {exportRewardInfo && (
        <div style={{
          background: 'var(--accent-soft)',
          border: '1px solid var(--accent)',
          borderRadius: '10px',
          padding: '12px 16px',
          marginBottom: '18px',
          fontSize: '13px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <CheckCircle2 size={16} color="var(--accent)" />
          <span>Модуль скачан ({user?.publicHash}) • {exportRewardInfo}</span>
        </div>
      )}

      {errorMsg && (
        <div style={{
          background: 'rgba(200, 62, 62, 0.1)',
          border: '1px solid #C83E3E',
          borderRadius: '10px',
          padding: '10px 14px',
          marginBottom: '16px',
          color: '#C83E3E',
          fontSize: '13px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <AlertTriangle size={15} /> {errorMsg}
          </span>
          <button onClick={() => setErrorMsg(null)} style={{ background: 'transparent', border: 'none', color: '#C83E3E', fontWeight: 700, cursor: 'pointer' }}>×</button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '24px', alignItems: 'start' }}>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '16px', padding: '20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px' }}>
            <select value={subject} onChange={(e) => setSubject(e.target.value)} style={{ ...controlStyle, appearance: 'none', WebkitAppearance: 'none', backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%235E5952' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'/></svg>")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', paddingRight: '34px', cursor: 'pointer', }}>
              <optgroup label="Школьная программа">
                {SUBJECT_CATALOG.filter((s) => s.domain === 'school').map((s) => (
                  <option key={s.name} value={s.name}>{s.name}</option>
                ))}
              </optgroup>
              <optgroup label="Энциклопедия и гайды">
                {SUBJECT_CATALOG.filter((s) => s.domain === 'encyclopedia').map((s) => (
                  <option key={s.name} value={s.name}>{s.name}</option>
                ))}
              </optgroup>
            </select>

            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyTier)} style={{ ...controlStyle, appearance: 'none', WebkitAppearance: 'none', backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%235E5952' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'/></svg>")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', paddingRight: '34px', cursor: 'pointer', }}>
              <option value="intuition">Beginner (1.2k–2.5k зн.)</option>
              <option value="mechanics">Intermediate (2.5k–5.5k зн.)</option>
              <option value="depth">Advanced (5.5k–12k зн.)</option>
            </select>

            <select value={ageRating} onChange={(e) => setAgeRating(e.target.value as AgeRating)} style={{ ...controlStyle, appearance: 'none', WebkitAppearance: 'none', backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%235E5952' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'/></svg>")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', paddingRight: '34px', cursor: 'pointer', }} title="Возрастное ограничение">
              <option value="0+">0+ (Для всех)</option>
              <option value="16+">16+ (Старшая школа)</option>
              <option value="18+">18+ (Взрослая медицина / спецкурс)</option>
            </select>

            <input value={topicGroup} onChange={(e) => setTopicGroup(e.target.value)} placeholder="Тематический кластер" style={controlStyle} />
          </div>

          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Заголовок статьи" style={{ ...controlStyle, width: '100%', marginBottom: '8px' }} />
          <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Краткий подзаголовок: чему научится читатель" style={{ ...controlStyle, width: '100%', fontWeight: 400, marginBottom: '10px' }} />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '14px' }}>
            <input value={requires} onChange={(e) => setRequires(e.target.value)} placeholder="База до темы (через запятую)" style={{ ...controlStyle, fontWeight: 400, fontSize: '12px' }} />
            <input value={unlocks} onChange={(e) => setUnlocks(e.target.value)} placeholder="Открывает дальше (через запятую)" style={{ ...controlStyle, fontWeight: 400, fontSize: '12px' }} />
          </div>

          <div style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: '9px',
            padding: '9px 12px',
            marginBottom: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '6px',
            fontSize: '12px'
          }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <Scale size={13} color="var(--accent)" />
              <strong>{charCount} зн.</strong> (норма: {tierMeta.targetHint})
            </span>
            <span style={{ fontWeight: 700, color: isTooShort || isTooLong ? '#C86248' : 'var(--accent)' }}>
              {isTooShort ? `Ещё ~${tierMeta.minChars - charCount} зн.` : isTooLong ? 'Слишком длинно' : 'Норма ✓'}
            </span>
          </div>

          {blocks.map((blk, idx) => (
            <VisualBlockEditor
              key={blk.id}
              block={blk}
              index={idx}
              total={blocks.length}
              onChange={(updated) => updateBlock(idx, updated)}
              onMove={(dir) => moveBlock(idx, dir)}
              onDelete={() => deleteBlock(idx)}
              onError={setErrorMsg}
            />
          ))}

          <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase' }}>
              Добавить блок в статью:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <button onClick={() => addBlock('prose')} style={addChipStyle}><Plus size={12} /> Текст</button>
              <button onClick={() => addBlock('intuition')} style={addChipStyle}><Plus size={12} /> На пальцах</button>
              <button onClick={() => addBlock('rule')} style={addChipStyle}><Plus size={12} /> Правило / Формула</button>
              <button onClick={() => addBlock('example')} style={addChipStyle}><Plus size={12} /> Пример / Задача</button>
              <button onClick={() => addBlock('quiz')} style={{ ...addChipStyle, borderColor: 'var(--accent)', color: 'var(--accent)' }}><Plus size={12} /> Тестер</button>
              <button onClick={() => addBlock('widget')} style={{ ...addChipStyle, borderColor: 'var(--accent)', color: 'var(--accent)' }}><Plus size={12} /> Симулятор</button>
              <button onClick={() => addBlock('evidence')} style={addChipStyle}><Plus size={12} /> Источник</button>
              <button onClick={() => addBlock('code')} style={addChipStyle}><Plus size={12} /> Код</button>
              <button onClick={() => addBlock('media')} style={addChipStyle}><Plus size={12} /> Картинка</button>
              <button onClick={() => addBlock('depth')} style={addChipStyle}><Plus size={12} /> Глубина</button>
            </div>
          </div>
        </div>

        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '16px', padding: '28px', position: 'sticky', top: '76px' }}>
          <div style={{ fontSize: '11px', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent)', fontWeight: 700, marginBottom: '6px' }}>
            ЖИВОЙ ПРЕДПРОСМОТР • {subject} • {tierMeta.badge}
          </div>
          <h2 style={{ fontSize: '26px', fontWeight: 800, marginBottom: '6px' }}>{title || 'Без названия'}</h2>
          <p style={{ fontSize: '15px', color: 'var(--text-secondary)', marginBottom: '22px' }}>{subtitle}</p>

          {previewBlocks.map((b, i) => (
            <BlockRenderer key={i} block={b} />
          ))}
        </div>
      
</div>
    </div>
  );
};

const controlStyle: React.CSSProperties = {
  padding: '8px 10px',
  borderRadius: '8px',
  border: '1px solid var(--border)',
  background: 'var(--bg-surface)',
  color: 'var(--text-primary)',
  fontSize: '13px',
  fontWeight: 600,
  width: '100%',
  minWidth: 0
};

const addChipStyle: React.CSSProperties = {
  background: 'var(--bg-surface)',
  border: '1px solid var(--border)',
  borderRadius: '8px',
  padding: '6px 10px',
  fontSize: '12px',
  fontWeight: 600,
  color: 'var(--text-primary)',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px'
};
