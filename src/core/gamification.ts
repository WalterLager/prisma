import { DifficultyTier, SoulboundBadge } from './types';

export interface ContributorRank {
  title: string;
  subtitle: string;
  minPoints: number;
  nextPoints: number | null;
}

// Таблица рангов за вклад в базу знаний (с лёгкой самоиронией без пошлостей)
export const CONTRIBUTOR_RANKS: ContributorRank[] = [
  { title: 'Freshman Reader', subtitle: 'Новичок читального зала', minPoints: 0, nextPoints: 200 },
  { title: 'Text Master', subtitle: 'Мастер чистого слога', minPoints: 200, nextPoints: 600 },
  { title: 'Lore Boss', subtitle: 'Босс этой качалки знаний', minPoints: 600, nextPoints: 1500 },
  { title: 'Absolute Master', subtitle: 'Абсолютный мастер конспектов', minPoints: 1500, nextPoints: 3000 },
  { title: 'Dungeon Master', subtitle: 'Хранитель тайного архива Prisma', minPoints: 3000, nextPoints: null }
];

export function getContributorRank(bookPoints: number): ContributorRank {
  let current = CONTRIBUTOR_RANKS[0];
  for (const rank of CONTRIBUTOR_RANKS) {
    if (bookPoints >= rank.minPoints) {
      current = rank;
    }
  }
  return current;
}

// Расчёт Книжных поинтов (BP) в зависимости от сложности и объёма статьи
export function calculateArticleBookPoints(difficulty: DifficultyTier, charCount: number): number {
  const baseByTier: Record<DifficultyTier, number> = {
    intuition: 60,
    mechanics: 140,
    depth: 280
  };
  const volumeBonus = Math.floor(charCount / 100) * 5;
  return baseByTier[difficulty] + volumeBonus;
}

// Генерация тематической Soulbound-ачивки под категорию и уровень сложности
export function buildCategoryBadge(subject: string, difficulty: DifficultyTier): SoulboundBadge {
  const catalog: Record<string, Record<DifficultyTier, string>> = {
    'Математика': {
      intuition: 'Укротитель дробей',
      mechanics: 'Мастер дискриминанта',
      depth: 'Гигачад Матана'
    },
    'Программирование и CS': {
      intuition: 'Пионер синтаксиса',
      mechanics: 'Архитектор стека',
      depth: 'Повелитель Borrow Checker'
    },
    'Медицина и физиология': {
      intuition: 'Адепт синапсов',
      mechanics: 'Охотник на фуфломицины',
      depth: 'Доктор Хаус без викодина'
    },
    'Прикладной ИИ': {
      intuition: 'Заклинатель промптов',
      mechanics: 'Инженер RAG',
      depth: 'Охотник на слоп'
    },
    'Физика': {
      intuition: 'Покоритель цепей',
      mechanics: 'Страж законов Ньютона',
      depth: 'Повелитель энтропии'
    },
    'Экономика и финансы': {
      intuition: 'Знаток спроса',
      mechanics: 'Мастер юнит-экономики',
      depth: 'Волк с Уолл-стрит (на минималках)'
    }
  };

  const tierFallback: Record<DifficultyTier, string> = {
    intuition: `Проводник базы (${subject})`,
    mechanics: `Практик (${subject})`,
    depth: `Грандмастер (${subject})`
  };

  const title = catalog[subject]?.[difficulty] || tierFallback[difficulty];
  const shortCode = Math.random().toString(16).slice(2, 7).toUpperCase();

  return {
    hash: `SBT-${difficulty.toUpperCase().slice(0, 4)}-${shortCode}`,
    title,
    section: subject,
    signature: `ed25519:${Math.random().toString(16).slice(2, 10)}`
  };
}
