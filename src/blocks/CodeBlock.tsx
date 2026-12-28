import React, { useState } from 'react';
import { Copy, Check, Terminal } from 'lucide-react';

interface CodeBlockProps {
  language: string;
  code: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function highlightCode(rawCode: string): string {
  const escaped = escapeHtml(rawCode);

  // Токенизируем комментарии, строки, ключевые слова и числа без конфликтов
  const tokenRegex =
    /(\/\/[^\n]*|#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(fn|let|mut|const|var|function|return|if|else|while|for|in|of|interface|type|struct|enum|impl|pub|use|async|await|import|export|from|def|class|try|catch|true|false|null|undefined|None|True|False)\b|\b(\d+(?:\.\d+)?)\b/g;

  return escaped.replace(tokenRegex, (match, comment, strLit, keyword, num) => {
    if (comment) {
      return `<span style="color: var(--text-secondary); font-style: italic;">${comment}</span>`;
    }
    if (strLit) {
      return `<span style="color: #2E7D32;">${strLit}</span>`;
    }
    if (keyword) {
      return `<span style="color: var(--accent); font-weight: 700;">${keyword}</span>`;
    }
    if (num) {
      return `<span style="color: #B45309; font-weight: 600;">${num}</span>`;
    }
    return match;
  });
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{
      background: 'var(--bg-surface)',
      border: '1px solid var(--border)',
      borderRadius: '12px',
      margin: '18px 0',
      overflow: 'hidden',
      fontFamily: 'var(--font-mono)'
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '8px 14px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--bg-card)',
        fontSize: '11px',
        color: 'var(--text-secondary)'
      }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          <Terminal size={13} color="var(--accent)" />
          {language || 'code'}
        </span>

        <button
          onClick={handleCopy}
          style={{
            background: 'transparent',
            border: 'none',
            color: copied ? 'var(--accent)' : 'var(--text-secondary)',
            fontSize: '11px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px'
          }}
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? 'Скопировано' : 'Копировать'}
        </button>
      </div>

      <pre style={{
        margin: 0,
        padding: '14px 16px',
        overflowX: 'auto',
        fontSize: '13px',
        lineHeight: 1.6,
        color: 'var(--text-primary)'
      }}>
        <code dangerouslySetInnerHTML={{ __html: highlightCode(code) }} />
      </pre>
    </div>
  );
};
