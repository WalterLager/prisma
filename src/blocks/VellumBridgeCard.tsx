import React, { useState } from 'react';
import { BookOpen, ArrowUpRight, Check } from 'lucide-react';

const RECOMMENDED_BOOKS: Record<string, { bookTitle: string; author: string }> = {
  'Медицина и физиология': { bookTitle: 'Textbook of Medical Physiology', author: 'Arthur C. Guyton, John E. Hall' },
  'Программирование и CS': { bookTitle: 'Designing Data-Intensive Applications / The Rust Book', author: 'Martin Kleppmann / S. Klabnik' },
  'Физика': { bookTitle: 'Фейнмановские лекции по физике', author: 'Ричард Фейнман' },
  'Математика': { bookTitle: 'Курс дифференциального и интегрального исчисления', author: 'Г. М. Фихтенгольц' },
  'Биология': { bookTitle: 'Campbell Biology', author: 'Lisa A. Urry et al.' },
  'Химия': { bookTitle: 'Chemistry: An Atoms First Approach', author: 'Steven S. Zumdahl' },
  'Информатика': { bookTitle: 'Introduction to Algorithms (CLRS)', author: 'Thomas H. Cormen' },
  'Астрономия': { bookTitle: 'Краткая история времени', author: 'Стивен Хокинг' },
  'Экономика и финансы': { bookTitle: 'Principles of Economics', author: 'N. Gregory Mankiw' },
  'Искусство и дизайн': { bookTitle: 'Interaction of Color / Основы стиля в типографике', author: 'Josef Albers / Robert Bringhurst' },
  'Инженерия и САПР': { bookTitle: 'Сопротивление материалов', author: 'С. П. Тимошенко' },
  'Литература': { bookTitle: 'Структура художественного текста', author: 'Юрий Лотман' },
  'Всемирная история': { bookTitle: 'Материальная цивилизация, экономика и капитализм', author: 'Фернан Бродель' },
  'История Беларуси': { bookTitle: 'Статут Вялікага Княства Літоўскага 1588 года', author: 'Леў Сапега і Астафій Валовіч' }
};

export const VellumBridgeCard: React.FC<{ subject: string; nodeTitle: string }> = ({ subject, nodeTitle }) => {
  const [copied, setCopied] = useState(false);
  const rec = RECOMMENDED_BOOKS[subject] || {
    bookTitle: `Академический первоисточник: ${nodeTitle}`,
    author: 'Библиотека Vellum Vault'
  };

  const handleOpenVellum = () => {
    const queryPayload = `${rec.bookTitle} — ${rec.author}`;
    navigator.clipboard.writeText(queryPayload);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div style={{
      background: 'var(--bg-surface)',
      border: '1px solid var(--border)',
      borderRadius: '14px',
      padding: '16px 20px',
      marginTop: '28px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '14px'
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', maxWidth: '520px' }}>
        <div style={{
          width: '36px',
          height: '36px',
          borderRadius: '9px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--accent)',
          flexShrink: 0
        }}>
          <BookOpen size={18} />
        </div>
        <div>
          <div style={{ fontSize: '10.5px', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '2px' }}>
            ЭКОСИСТЕМА PRISMA ↔ VELLUM
          </div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '2px' }}>
            Первоисточник: {rec.bookTitle}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            {rec.author} • Открой полную книгу (EPUB / PDF / Аудио) в читалке Vellum
          </div>
        </div>
      </div>

      <button
        onClick={handleOpenVellum}
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: '9px',
          padding: '8px 14px',
          fontSize: '12px',
          fontWeight: 700,
          color: copied ? 'var(--accent)' : 'var(--text-primary)',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px'
        }}
      >
        {copied ? <Check size={14} /> : <ArrowUpRight size={14} />}
        {copied ? 'Книга скопирована для Vellum' : 'Найти в Vellum'}
      </button>
    </div>
  );
};
