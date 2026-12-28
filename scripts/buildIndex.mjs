import fs from 'node:fs';
import path from 'node:path';

const contentDir = path.join(process.cwd(), 'content');
const outFile = path.join(process.cwd(), 'src', 'core', 'generatedIndex.json');

function walkMd(dir) {
  let results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(walkMd(full));
    } else if (entry.name.endsWith('.md')) {
      results.push(full);
    }
  }
  return results.sort();
}

const entries = walkMd(contentDir).map((fullPath, idx) => {
  const raw = fs.readFileSync(fullPath, 'utf8');
  const relPath = '/' + path.relative(process.cwd(), fullPath).replace(/\\/g, '/');
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  const meta = {};
  if (match) {
    for (const line of match[1].split('\n')) {
      const colon = line.indexOf(':');
      if (colon > 0) {
        meta[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
      }
    }
  }
  const body = match ? match[2] : raw;
  const fallbackId = path.basename(fullPath, '.md') || `node-${idx}`;
  return {
    path: relPath,
    id: meta.id || fallbackId,
    domain: meta.domain || '',
    subject: meta.subject || 'Общее',
    topicGroup: meta.topicGroup || 'Основные темы',
    difficulty: meta.difficulty || 'intuition',
    ageRating: meta.ageRating || '0+',
    levelTag: meta.levelTag || 'Статья сообщества',
    title: meta.title || fallbackId,
    subtitle: meta.subtitle || 'Материал из открытого репозитория Prisma',
    readTime: meta.readTime || '4 мин',
    requires: meta.requires ? meta.requires.split(',').map((s) => s.trim()) : ['Базовые знания'],
    unlocks: meta.unlocks ? meta.unlocks.split(',').map((s) => s.trim()) : ['Следующие узлы'],
    authorName: meta.author_name || 'Автор Prisma',
    authorNick: (meta.author_nick || 'community').replace(/^@+/, ''),
    charCount: body.length
  };
});

fs.writeFileSync(outFile, JSON.stringify(entries, null, 2), 'utf8');
console.log(`Индекс знаний собран: ${entries.length} статей -> src/core/generatedIndex.json`);
