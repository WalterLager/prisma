import { DifficultyTier, KnowledgeDomain } from './types';

export interface SubjectMeta {
  name: string;
  domain: KnowledgeDomain;
  order: number;
  isLanguage?: boolean;
  description: string;
}

export interface TierStandard {
  order: number;
  title: string;
  badge: string;
  minChars: number;
  maxChars: number;
  targetHint: string;
}

export const DIFFICULTY_LABELS: Record<DifficultyTier, TierStandard> = {
  intuition: {
    order: 1,
    title: 'Beginner • База и интуиция (старт с нуля)',
    badge: 'Beginner',
    minChars: 1200,
    maxChars: 2500,
    targetHint: '1 200 – 2 500 зн. (наглядная база и 1–2 примера)'
  },
  mechanics: {
    order: 2,
    title: 'Intermediate • Практика, задачи и подготовка к экзаменам',
    badge: 'Intermediate',
    minChars: 2500,
    maxChars: 5500,
    targetHint: '2 500 – 5 500 зн. (полный разбор правил, ловушек и задач)'
  },
  depth: {
    order: 3,
    title: 'Advanced • Углублённый уровень, олимпиады и универ',
    badge: 'Advanced',
    minChars: 5500,
    maxChars: 12000,
    targetHint: '5 500 – 12 000 зн. (строгие выводы, архитектура и нюансы)'
  }
};

export const LANGUAGE_LEVEL_LABELS: Record<DifficultyTier, { order: number; title: string; badge: string }> = {
  intuition: {
    order: 1,
    title: 'Beginner (A1–A2) • Базовая грамматика и конструкция фразы',
    badge: 'Beginner • A1–A2'
  },
  mechanics: {
    order: 2,
    title: 'Intermediate (B1–B2) • Свободная речь, времена и логика языка',
    badge: 'Intermediate • B1–B2'
  },
  depth: {
    order: 3,
    title: 'Advanced (C1–C2) • Академический стиль, нюансы и идиомы',
    badge: 'Advanced • C1–C2'
  }
};

export function getLevelMeta(subjectName: string, tier: DifficultyTier) {
  const subj = SUBJECT_CATALOG.find((s) => s.name.toLowerCase() === subjectName.toLowerCase());
  const base = DIFFICULTY_LABELS[tier];
  if (subj?.isLanguage) {
    return { ...base, ...LANGUAGE_LEVEL_LABELS[tier] };
  }
  return base;
}

export function getNodeCharCount(blocks: { content: string; title?: string }[]): number {
  return blocks.reduce((acc, b) => acc + (b.content?.length || 0) + (b.title?.length || 0), 0);
}

export function formatCharVolume(chars: number): string {
  if (chars >= 1000) {
    return `${(chars / 1000).toFixed(1)}k зн.`;
  }
  return `${chars} зн.`;
}

export const SUBJECT_CATALOG: SubjectMeta[] = [
  { name: 'Логика и счёт', domain: 'school', order: 1, description: 'База мышления, числа, дроби и наглядные задачи' },
  { name: 'Математика', domain: 'school', order: 2, description: 'Алгебра, геометрия, функции и начала анализа' },
  { name: 'Русский язык', domain: 'school', order: 3, isLanguage: true, description: 'Орфография, пунктуация, стилистика и логика текста' },
  { name: 'Белорусский язык', domain: 'school', order: 4, isLanguage: true, description: 'Граматыка, правапіс, лексіка і жывая беларуская мова' },
  { name: 'Английский язык', domain: 'school', order: 5, isLanguage: true, description: 'Система времён, синтаксис и понимание речи (A1–C2)' },
  { name: 'Немецкий язык', domain: 'school', order: 6, isLanguage: true, description: 'Порядок слов, падежи, артикли и живая грамматика (A1–C2)' },
  { name: 'Французский язык', domain: 'school', order: 7, isLanguage: true, description: 'Фонетика, глагольные группы и конструкции (A1–C2)' },
  { name: 'Испанский язык', domain: 'school', order: 8, isLanguage: true, description: 'Логика времён, сослагательное наклонение и лексика (A1–C2)' },
  { name: 'Китайский язык', domain: 'school', order: 9, isLanguage: true, description: 'Ключи иероглифов, тоны и структура предложения (HSK 1–6)' },
  { name: 'Литература', domain: 'school', order: 10, description: 'Разбор смыслов, контекста эпохи и композиции произведений' },
  { name: 'Информатика', domain: 'school', order: 11, description: 'Алгоритмы, системы счисления и архитектура ПК' },
  { name: 'Физика', domain: 'school', order: 12, description: 'Механика, электричество, оптика и законы природы' },
  { name: 'Астрономия', domain: 'school', order: 13, description: 'Небесная механика, эволюция звёзд и космология' },
  { name: 'Химия', domain: 'school', order: 14, description: 'Строение вещества, реакции и таблицы без скуки' },
  { name: 'Биология', domain: 'school', order: 15, description: 'Клетка, эволюция, анатомия и устройство жизни' },
  { name: 'География', domain: 'school', order: 16, description: 'Климат, материки, экономика стран и карты' },
  { name: 'История Беларуси', domain: 'school', order: 17, description: 'Ключевые эпохи, культура и причинно-следственные связи' },
  { name: 'Всемирная история', domain: 'school', order: 18, description: 'Цивилизации, геополитика и логика исторических процессов' },
  { name: 'Обществоведение', domain: 'school', order: 19, description: 'Право, социальные системы и устройство государства' },

  { name: 'Программирование и CS', domain: 'encyclopedia', order: 101, description: 'Синтаксис, работа с памятью, алгоритмы и системный дизайн' },
  { name: 'Медицина и физиология', domain: 'encyclopedia', order: 102, description: 'Биохимия, нейробиология, фармакология и доказательная база' },
  { name: 'Прикладной ИИ', domain: 'encyclopedia', order: 103, description: 'Контекст, промпт-инжиниринг и локальные модели' },
  { name: 'Искусство и дизайн', domain: 'encyclopedia', order: 104, description: 'Композиция, теория цвета, типографика, архитектура и музыка' },
  { name: 'Экономика и финансы', domain: 'encyclopedia', order: 105, description: 'Рынки, юнит-экономика и управление капиталом' },
  { name: 'Инженерия и САПР', domain: 'encyclopedia', order: 106, description: '3D-проектирование, материаловедение и расчёты' }
];

export function getSubjectOrder(subjectName: string): number {
  const found = SUBJECT_CATALOG.find((s) => s.name.toLowerCase() === subjectName.toLowerCase());
  return found ? found.order : 999;
}

export function getSubjectDomain(subjectName: string): KnowledgeDomain {
  const found = SUBJECT_CATALOG.find((s) => s.name.toLowerCase() === subjectName.toLowerCase());
  return found ? found.domain : 'encyclopedia';
}
