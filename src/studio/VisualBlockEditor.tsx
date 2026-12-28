import React from 'react';
import { VisualDraftBlock, QuizDraftOption } from './studioTypes';
import { ArrowUp, ArrowDown, Trash2, CheckCircle2, Circle, ImagePlus } from 'lucide-react';

interface VisualBlockEditorProps {
  block: VisualDraftBlock;
  index: number;
  total: number;
  onChange: (updated: VisualDraftBlock) => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
  onError: (msg: string) => void;
}

const BLOCK_TYPE_NAMES: Record<string, string> = {
  prose: 'Обычный абзац',
  intuition: 'На пальцах (Интуиция)',
  rule: 'Правило / Формула',
  example: 'Пример / Разбор задачи',
  evidence: 'Доказательная база / Источник',
  quiz: 'Тестер самопроверки',
  code: 'Блок кода',
  media: 'Иллюстрация (PNG / JPG / WEBP)',
  widget: 'Интерактивный симулятор',
  depth: 'Глубина (Сворачиваемый блок)'
};

export const VisualBlockEditor: React.FC<VisualBlockEditorProps> = ({
  block,
  index,
  total,
  onChange,
  onMove,
  onDelete,
  onError
}) => {
  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      onError('Запрещенный формат! Загружай только картинки PNG, JPG или WEBP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      onError('Файл слишком большой. Выбери иллюстрацию до 2 МБ.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onChange({
        ...block,
        title: block.title || file.name.replace(/\.[^.]+$/, ''),
        mediaUrl: reader.result as string
      });
    };
    reader.readAsDataURL(file);
  };

  const updateQuizOption = (optIdx: number, patch: Partial<QuizDraftOption>) => {
    const opts = block.quizOptions || [];
    const next = opts.map((o, i) => {
      if (patch.isCorrect) {
        return { ...o, isCorrect: i === optIdx };
      }
      return i === optIdx ? { ...o, ...patch } : o;
    });
    onChange({ ...block, quizOptions: next });
  };

  return (
    <div style={{
      background: 'var(--bg-surface)',
      border: '1px solid var(--border)',
      borderRadius: '12px',
      padding: '14px 16px',
      marginBottom: '12px'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px' }}>
        <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--accent)' }}>
          {index + 1}. {BLOCK_TYPE_NAMES[block.type] || block.type}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <button onClick={() => onMove(-1)} disabled={index === 0} title="Поднять выше" style={miniBtn(index > 0)}>
            <ArrowUp size={13} />
          </button>
          <button onClick={() => onMove(1)} disabled={index === total - 1} title="Опустить ниже" style={miniBtn(index < total - 1)}>
            <ArrowDown size={13} />
          </button>
          <button onClick={onDelete} title="Удалить блок" style={{ ...miniBtn(true), color: '#C83E3E' }}>
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {block.type === 'widget' && (
        <div>
          <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
            Выберите интерактивную модель:
          </label>
          <select
            value={block.widgetName || 'derivative-slider'}
            onChange={(e) => onChange({ ...block, widgetName: e.target.value })}
            style={{ ...fieldStyle, fontWeight: 700, appearance: 'none', WebkitAppearance: 'none', backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%235E5952' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'/></svg>")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', paddingRight: '34px', cursor: 'pointer', }}
          >
            <option value="derivative-slider">Математика: Касательная и производная</option>
            <option value="ohm-circuit">Физика: Электрическая цепь (Закон Ома)</option>
            <option value="stack-heap">Программирование: Симулятор памяти Stack & Heap</option>
            <option value="ecg-sim">Медицина: Интерактивная лента ЭКГ (P–QRS–T)</option>
          </select>
        </div>
      )}

      {block.type !== 'prose' && block.type !== 'code' && block.type !== 'widget' && (
        <input
          value={block.title}
          onChange={(e) => onChange({ ...block, title: e.target.value })}
          placeholder="Заголовок блока (например: Объяснение на пальцах)"
          style={{ ...fieldStyle, fontWeight: 700, marginBottom: '8px' }}
        />
      )}

      {block.type === 'evidence' && (
        <input
          value={block.sourceRef || ''}
          onChange={(e) => onChange({ ...block, sourceRef: e.target.value })}
          placeholder="Первоисточник (учебник, автор, DOI или стандарт)"
          style={{ ...fieldStyle, fontSize: '12px', marginBottom: '8px' }}
        />
      )}

      {block.type === 'code' && (
        <div style={{ marginBottom: '8px' }}>
          <select
            value={block.language || 'typescript'}
            onChange={(e) => onChange({ ...block, language: e.target.value })}
            style={{ ...fieldStyle, width: '175px', fontWeight: 700, appearance: 'none', WebkitAppearance: 'none', backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%235E5952' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'/></svg>")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', paddingRight: '34px', cursor: 'pointer', }}
          >
            <option value="typescript">TypeScript</option>
            <option value="rust">Rust</option>
            <option value="python">Python</option>
            <option value="cpp">C++</option>
            <option value="sql">SQL</option>
          </select>
        </div>
      )}

      {block.type === 'media' && (
        <div style={{ marginBottom: '8px' }}>
          <label style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 12px',
            borderRadius: '8px',
            border: '1px dashed var(--accent)',
            background: 'var(--bg-card)',
            color: 'var(--accent)',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer'
          }}>
            <ImagePlus size={14} />
            <span>{block.mediaUrl ? 'Заменить иллюстрацию (PNG/JPG)' : 'Выбрать картинку с устройства'}</span>
            <input type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" onChange={handleImagePick} style={{ display: 'none' }} />
          </label>
        </div>
      )}

      {block.type === 'quiz' ? (
        <div>
          <input
            value={block.quizQuestion || ''}
            onChange={(e) => onChange({ ...block, quizQuestion: e.target.value })}
            placeholder="Текст контрольного вопроса для ученика..."
            style={{ ...fieldStyle, fontWeight: 600, marginBottom: '10px' }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {(block.quizOptions || []).map((opt, oIdx) => (
              <div key={oIdx} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', padding: '8px 10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <button
                    type="button"
                    onClick={() => updateQuizOption(oIdx, { isCorrect: true })}
                    title="Отметить как правильный ответ"
                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: opt.isCorrect ? '#2E7D32' : 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}
                  >
                    {opt.isCorrect ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                  </button>
                  <input
                    value={opt.text}
                    onChange={(e) => updateQuizOption(oIdx, { text: e.target.value })}
                    placeholder={`Вариант ответа ${oIdx + 1}`}
                    style={{ ...fieldStyle, flex: 1 }}
                  />
                </div>
                <input
                  value={opt.explanation}
                  onChange={(e) => updateQuizOption(oIdx, { explanation: e.target.value })}
                  placeholder="Пояснение (почему этот вариант верный или ошибочный)"
                  style={{ ...fieldStyle, fontSize: '12px', color: 'var(--text-secondary)' }}
                />
              </div>
            ))}
          </div>
        </div>
      ) : (
        block.type !== 'media' && block.type !== 'widget' && (
          <textarea
            value={block.content}
            onChange={(e) => onChange({ ...block, content: e.target.value })}
            rows={block.type === 'code' ? 6 : 4}
            placeholder={
              block.type === 'code'
                ? 'Вставьте чистый рабочий пример кода...'
                : 'Напишите текст блока понятным человеческим языком...'
            }
            style={{
              ...fieldStyle,
              fontFamily: block.type === 'code' ? 'var(--font-mono)' : 'inherit',
              lineHeight: 1.55,
              resize: 'vertical'
            }}
          />
        )
      )}
    </div>
  );
};

const fieldStyle: React.CSSProperties = {
  width: '100%',
  background: 'var(--bg-card)',
  border: '1px solid var(--border)',
  borderRadius: '8px',
  padding: '8px 10px',
  fontSize: '13px',
  color: 'var(--text-primary)'
};

const miniBtn = (enabled: boolean): React.CSSProperties => ({
  background: 'var(--bg-card)',
  border: '1px solid var(--border)',
  borderRadius: '6px',
  padding: '4px 6px',
  cursor: enabled ? 'pointer' : 'default',
  opacity: enabled ? 1 : 0.35,
  color: 'var(--text-primary)',
  display: 'flex',
  alignItems: 'center'
});
