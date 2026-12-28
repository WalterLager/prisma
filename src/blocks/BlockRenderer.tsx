import React, { useState } from 'react';
import { ContentBlock } from '../core/types';
import { renderMathText, isAllowedImageFormat } from '../core/parser';
import { DerivativeSlider } from '../widgets/DerivativeSlider';
import { OhmCircuitWidget } from '../widgets/OhmCircuitWidget';
import { StackHeapWidget } from '../widgets/StackHeapWidget';
import { EcgSimulatorWidget } from '../widgets/EcgSimulatorWidget';
import { QuizBlock } from './QuizBlock';
import { CodeBlock } from './CodeBlock';
import { Image as ImageIcon, FlaskConical } from 'lucide-react';

export const BlockRenderer: React.FC<{ block: ContentBlock; highlightQuery?: string }> = ({ block, highlightQuery = '' }) => {
  const [depthOpen, setDepthOpen] = useState(false);

  if (block.type === 'widget') {
    if (block.widgetName === 'ohm-circuit') return <OhmCircuitWidget />;
    if (block.widgetName === 'stack-heap') return <StackHeapWidget />;
    if (block.widgetName === 'ecg-sim') return <EcgSimulatorWidget />;
    return <DerivativeSlider />;
  }

  if (block.type === 'quiz') {
    return <QuizBlock title={block.title} content={block.content} />;
  }

  if (block.type === 'code') {
    return <CodeBlock language={block.language || 'code'} code={block.content} />;
  }

  if (block.type === 'media') {
    const valid = block.mediaUrl ? isAllowedImageFormat(block.mediaUrl) : false;
    return (
      <figure style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: '14px',
        padding: '16px',
        margin: '24px 0',
        textAlign: 'center'
      }}>
        {valid && block.mediaUrl ? (
          <img
            src={block.mediaUrl}
            alt={block.title || 'Иллюстрация Prisma'}
            style={{ maxWidth: '100%', maxHeight: '340px', borderRadius: '10px', objectFit: 'contain', display: 'block', margin: '0 auto' }}
          />
        ) : (
          <div style={{ padding: '28px', background: 'var(--bg-surface)', borderRadius: '10px', color: 'var(--text-secondary)', fontSize: '13px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <ImageIcon size={24} color="var(--accent)" />
            <span>Поддерживаются только изображения PNG, JPG и WEBP (PDF и Word запрещены)</span>
          </div>
        )}
        {block.title && (
          <figcaption style={{ marginTop: '10px', fontSize: '12px', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
            {block.title}
          </figcaption>
        )}
      </figure>
    );
  }

  const html = { __html: renderMathText(block.content, highlightQuery).replace(/\n/g, '<br/>') };
  const isDepthExpanded = depthOpen || Boolean(highlightQuery.trim().length >= 2 && block.content.toLowerCase().includes(highlightQuery.trim().toLowerCase()));

  if (block.type === 'evidence') {
    return (
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--accent)',
        borderRadius: '12px',
        padding: '16px 20px',
        margin: '24px 0',
        fontSize: '14px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11px', letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--accent)', fontWeight: 800 }}>
            <FlaskConical size={14} /> {block.title || 'ДОКАЗАТЕЛЬНАЯ БАЗА'}
          </span>
          {block.sourceRef && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-secondary)' }}>
              Источник: {block.sourceRef}
            </span>
          )}
        </div>
        <div style={{ lineHeight: 1.6 }} dangerouslySetInnerHTML={html} />
      </div>
    );
  }

  if (block.type === 'prose') {
    return <p className="article-prose" dangerouslySetInnerHTML={html} />;
  }

  if (block.type === 'rule') {
    return (
      <div style={{
        background: 'var(--bg-card)',
        borderLeft: '3px solid var(--accent)',
        borderTop: '1px solid var(--border)',
        borderRight: '1px solid var(--border)',
        borderBottom: '1px solid var(--border)',
        borderRadius: '0 12px 12px 0',
        padding: '18px 22px',
        margin: '24px 0',
        fontFamily: 'var(--font-mono)',
        fontSize: '15px'
      }}>
        <div style={{ fontSize: '11px', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '8px', fontWeight: 700 }}>
          {block.title || 'ПРАВИЛО / АКСИОМА'}
        </div>
        <div dangerouslySetInnerHTML={html} />
      </div>
    );
  }

  if (block.type === 'intuition') {
    return (
      <div style={{ background: 'var(--accent-soft)', borderRadius: '14px', padding: '20px 22px', margin: '24px 0' }}>
        <div style={{ fontSize: '12px', letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '6px', fontWeight: 700 }}>
          {block.title || 'НА ПАЛЬЦАХ (ИНТУИЦИЯ)'}
        </div>
        <div style={{ fontSize: '16px', lineHeight: 1.65 }} dangerouslySetInnerHTML={html} />
      </div>
    );
  }

  if (block.type === 'depth') {
    return (
      <div style={{ border: '1px solid var(--border)', borderRadius: '12px', margin: '24px 0', overflow: 'hidden' }}>
        <button
          onClick={() => setDepthOpen(!depthOpen)}
          style={{ width: '100%', background: 'var(--bg-surface)', border: 'none', padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: '13px', cursor: 'pointer' }}
        >
          <span>{block.title || 'ГЛУБИНА • УНИВЕРСИТЕТСКИЙ УРОВЕНЬ'}</span>
          <span>{isDepthExpanded ? 'Свернуть ↑' : 'Раскрыть ↓'}</span>
        </button>
        {isDepthExpanded && (
          <div style={{ padding: '20px', background: 'var(--bg-card)', fontSize: '15px' }} dangerouslySetInnerHTML={html} />
        )}
      </div>
    );
  }

  return (
    <div style={{ background: 'var(--bg-surface)', borderRadius: '12px', padding: '18px 22px', margin: '22px 0' }}>
      <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
        {block.title || 'ПРИМЕР'}
      </div>
      <div dangerouslySetInnerHTML={html} />
    </div>
  );
};
