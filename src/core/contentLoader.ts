import { DifficultyTier, KnowledgeDomain, KnowledgeNode } from './types';
import { parsePrizmaMarkdown } from './parser';
import { SEED_NODES } from './seedNodes';
import { getSubjectDomain, getSubjectOrder } from './subjects';
import rawIndex from './generatedIndex.json';

interface IndexRecord {
  path: string;
  id: string;
  domain: string;
  subject: string;
  topicGroup: string;
  difficulty: string;
  ageRating?: string;
  levelTag: string;
  title: string;
  subtitle: string;
  readTime: string;
  requires: string[];
  unlocks: string[];
  authorName: string;
  authorNick: string;
  charCount: number;
}

const lazyMdLoaders = import.meta.glob('/content/**/*.md', {
  query: '?raw',
  import: 'default'
}) as Record<string, () => Promise<string>>;

const pathById = new Map<string, string>();
const parsedCache = new Map<string, KnowledgeNode>();

export function loadAllKnowledgeNodes(): KnowledgeNode[] {
  const indexNodes: KnowledgeNode[] = (rawIndex as IndexRecord[]).map((item) => {
    pathById.set(item.id, item.path);
    const domain = (item.domain as KnowledgeDomain) || getSubjectDomain(item.subject);
    const difficulty = (item.difficulty as DifficultyTier) || 'intuition';

    return {
      id: item.id,
      domain,
      subject: item.subject,
      topicGroup: item.topicGroup,
      difficulty,
      ageRating: (item.ageRating as any) || '0+',
      orderIndex: getSubjectOrder(item.subject),
      levelTag: item.levelTag,
      title: item.title,
      subtitle: item.subtitle,
      readTime: item.readTime,
      charCount: item.charCount,
      requires: item.requires,
      unlocks: item.unlocks,
      verifiedBy: `@${item.authorNick} (GPG Verified)`,
      chain: [
        {
          hash: `md_${item.id.slice(0, 10)}`,
          authorName: item.authorName,
          authorNickname: item.authorNick,
          role: 'Автор материала',
          timestamp: '2026-12-28'
        }
      ],
      blocks: [{ type: 'prose', content: 'Загрузка конспекта...' }]
    };
  });

  const existingIds = new Set(indexNodes.map((n) => n.id));
  const combined = [...indexNodes, ...SEED_NODES.filter((s) => !existingIds.has(s.id))];
  return combined.sort((a, b) => a.orderIndex - b.orderIndex);
}

export async function hydrateKnowledgeNode(node: KnowledgeNode): Promise<KnowledgeNode> {
  if (parsedCache.has(node.id)) {
    return parsedCache.get(node.id)!;
  }

  const mdPath = pathById.get(node.id);
  if (!mdPath || !lazyMdLoaders[mdPath]) {
    parsedCache.set(node.id, node);
    return node;
  }

  const raw = await lazyMdLoaders[mdPath]();
  const match = raw.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n([\s\S]*)$/);
  const body = match ? match[1] : raw;
  const hydrated: KnowledgeNode = {
    ...node,
    blocks: parsePrizmaMarkdown(body)
  };
  parsedCache.set(node.id, hydrated);
  return hydrated;
}
