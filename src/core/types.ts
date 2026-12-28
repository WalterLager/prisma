export type ThemeMode = 'parchment' | 'sepia' | 'graphite';

export type AuthProviderType = 'telegram' | 'yandex' | 'google';

export type KnowledgeDomain = 'school' | 'encyclopedia';

export type DifficultyTier = 'intuition' | 'mechanics' | 'depth';

export type AgeRating = '0+' | '16+' | '18+';

export interface PrismaUser {
  publicHash: string;
  provider: AuthProviderType;
  nickname: string;
  displayName: string;
  avatarId: string;
  role: 'reader' | 'contributor' | 'moderator';
  bookPoints: number;
  badges: SoulboundBadge[];
}

export type BlockType = 'prose' | 'intuition' | 'rule' | 'example' | 'depth' | 'widget' | 'media' | 'evidence' | 'quiz' | 'code';

export interface ContentBlock {
  type: BlockType;
  title?: string;
  content: string;
  widgetName?: string;
  mediaUrl?: string;
  sourceRef?: string;
  language?: string;
}

export interface SoulboundBadge {
  hash: string;
  title: string;
  section: string;
  signature: string;
}

export interface CommitNode {
  hash: string;
  authorName: string;
  authorNickname: string;
  role: string;
  badge?: SoulboundBadge;
  timestamp: string;
}

export interface KnowledgeNode {
  id: string;
  domain: KnowledgeDomain;
  subject: string;
  topicGroup: string;
  difficulty: DifficultyTier;
  ageRating: AgeRating;
  orderIndex: number;
  levelTag: string;
  title: string;
  subtitle: string;
  readTime: string;
  charCount?: number;
  requires: string[];
  unlocks: string[];
  verifiedBy: string;
  chain: CommitNode[];
  blocks: ContentBlock[];
}
