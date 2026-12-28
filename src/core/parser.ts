import katex from 'katex';
import 'katex/dist/katex.min.css';
import { BlockType, ContentBlock } from './types';

// Рендеринг формул KaTeX с поддержкой опциональной подсветки поиска
export function renderMathText(raw: string, highlightQuery = ''): string {
  const mathTokens: string[] = [];

  const withDisplay = raw.replace(/\$\$([\s\(\S\)]+?)\$\$/g, (_, tex) => {
    let rendered = tex;
    try {
      rendered = katex.renderToString(tex.trim(), { displayMode: true, throwOnError: false });
    } catch {}
    const id = mathTokens.push(rendered) - 1;
    return `@@MATH_${id}@@`;
  });

  const withInline = withDisplay.replace(/\$([^\$\n]+?)\$/g, (_, tex) => {
    let rendered = tex;
    try {
      rendered = katex.renderToString(tex.trim(), { displayMode: false, throwOnError: false });
    } catch {}
    const id = mathTokens.push(rendered) - 1;
    return `@@MATH_${id}@@`;
  });

  let processed = withInline;
  const q = highlightQuery.trim();
  if (q.length >= 2) {
    const escapedQ = q.replace(/[.*+?^\${}()|[\]\\]/g, '\\\$&');
    const regex = new RegExp(`(${escapedQ})`, 'gi');
    processed = processed.replace(regex, '<mark class="prisma-hl">\$1</mark>');
  }

  return processed.replace(/@@MATH_(\d+)@@/g, (_, idx) => mathTokens[Number(idx)] || '');
}

export function isAllowedImageFormat(url: string): boolean {
  if (typeof url !== 'string' || !url.trim()) return false;
  const clean = url.split('?')[0].toLowerCase();
  if (clean.startsWith('data:image/png') || clean.startsWith('data:image/jpeg') || clean.startsWith('data:image/webp')) {
    return true;
  }
  return /\.(png|jpe?g|webp|svg)$/.test(clean);
}

export function parsePrizmaMarkdown(mdBody: string): ContentBlock[] {
  const lines = mdBody.split('\n');
  const blocks: ContentBlock[] = [];
  let currentType: BlockType = 'prose';
  let currentTitle: string | undefined;
  let widgetName: string | undefined;
  let mediaUrl: string | undefined;
  let sourceRef: string | undefined;
  let language: string | undefined;
  let inCodeFence = false;
  let buffer: string[] = [];

  const flush = () => {
    const text = buffer.join('\n').trim();
    if (text || currentType === 'widget' || currentType === 'media') {
      blocks.push({ type: currentType, title: currentTitle, content: text, widgetName, mediaUrl, sourceRef, language });
    }
    buffer = [];
    currentTitle = undefined;
    widgetName = undefined;
    mediaUrl = undefined;
    sourceRef = undefined;
    language = undefined;
  };

  for (const line of lines) {
    const fenceMatch = line.match(/^```([a-zA-Z0-9_-]*)\s*$/);
    if (fenceMatch) {
      if (!inCodeFence) {
        flush();
        inCodeFence = true;
        currentType = 'code';
        language = fenceMatch[1] || 'code';
      } else {
        flush();
        inCodeFence = false;
        currentType = 'prose';
      }
      continue;
    }

    if (inCodeFence) {
      buffer.push(line);
      continue;
    }

    const openMatch = line.match(/^:::(intuition|rule|example|depth|widget|media|evidence|quiz)(?:\[(.*?)\])?(?:\{(?:src|source)="(.*?)"\})?/);
    if (openMatch) {
      flush();
      currentType = openMatch[1] as BlockType;
      if (currentType === 'widget') {
        widgetName = openMatch[2] || 'derivative-slider';
      } else if (currentType === 'media') {
        currentTitle = openMatch[2] || 'Иллюстрация';
        mediaUrl = openMatch[3] || '';
      } else if (currentType === 'evidence') {
        currentTitle = openMatch[2] || 'Уровень доказательности';
        sourceRef = openMatch[3] || '';
      } else {
        currentTitle = openMatch[2];
      }
      continue;
    }

    if (line.trim() === ':::') {
      flush();
      currentType = 'prose';
      continue;
    }

    buffer.push(line);
  }

  flush();
  return blocks;
}
