import React, { useState } from 'react';
import { Cpu, ArrowRight, RotateCcw } from 'lucide-react';

interface StepState {
  codeLine: string;
  explanation: string;
  stack: { name: string; value: string }[];
  heap: { addr: string; value: string }[];
}

const STEPS: StepState[] = [
  {
    codeLine: 'let count: i32 = 42;',
    explanation: 'Примитивное число 42 имеет фиксированный размер (4 байта) и кладётся прямо на вершину стека за O(1).',
    stack: [{ name: 'count (i32)', value: '42' }],
    heap: []
  },
  {
    codeLine: 'let items = vec![10, 20, 30];',
    explanation: 'Динамический массив может расти, поэтому сами данные выделяются в куче (Heap), а в стек кладётся только указатель на адрес 0x7FA1.',
    stack: [
      { name: 'count (i32)', value: '42' },
      { name: 'items (ptr)', value: '-> 0x7FA1' }
    ],
    heap: [{ addr: '0x7FA1', value: '[10, 20, 30] (len: 3, cap: 4)' }]
  },
  {
    codeLine: 'items.push(40);',
    explanation: 'Новый элемент добавлен в зарезервированную ёмкость в куче без перемещения стека.',
    stack: [
      { name: 'count (i32)', value: '42' },
      { name: 'items (ptr)', value: '-> 0x7FA1' }
    ],
    heap: [{ addr: '0x7FA1', value: '[10, 20, 30, 40] (len: 4, cap: 4)' }]
  },
  {
    codeLine: '} // Конец области видимости функции',
    explanation: 'Кадр функции снимается со стека сдвигом указателя, а память в куче по адресу 0x7FA1 автоматически освобождается (drop). Утечек нет.',
    stack: [],
    heap: []
  }
];

export const StackHeapWidget: React.FC = () => {
  const [stepIdx, setStepIdx] = useState(0);
  const current = STEPS[stepIdx];

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: '16px',
      padding: '22px',
      margin: '28px 0'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--accent)', fontWeight: 700 }}>
          <Cpu size={14} /> ПОШАГОВЫЙ СИМУЛЯТОР ПАМЯТИ • STACK & HEAP
        </span>
        <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
          Шаг {stepIdx + 1} из {STEPS.length}
        </span>
      </div>

      <div style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: '10px',
        padding: '12px 14px',
        fontFamily: 'var(--font-mono)',
        fontSize: '13.5px',
        fontWeight: 700,
        color: 'var(--accent)',
        marginBottom: '10px'
      }}>
        {current.codeLine}
      </div>

      <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.5 }}>
        {current.explanation}
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
        <div style={{ background: 'var(--bg-surface)', borderRadius: '12px', padding: '14px', minHeight: '120px' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase' }}>
            STACK (Быстрый стек LIFO)
          </div>
          {current.stack.length === 0 ? (
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>Пусто (кадр очищен)</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {current.stack.map((item, i) => (
                <div key={i} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '7px', padding: '6px 10px', fontFamily: 'var(--font-mono)', fontSize: '12px', display: 'flex', justifyContent: 'space-between' }}>
                  <span>{item.name}</span>
                  <strong style={{ color: 'var(--accent)' }}>{item.value}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ background: 'var(--bg-surface)', borderRadius: '12px', padding: '14px', minHeight: '120px' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase' }}>
            HEAP (Динамическая куча)
          </div>
          {current.heap.length === 0 ? (
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>Нет выделенных блоков</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {current.heap.map((item, i) => (
                <div key={i} style={{ background: 'var(--bg-card)', border: '1px solid var(--accent)', borderRadius: '7px', padding: '6px 10px', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                  <div style={{ fontSize: '10px', color: 'var(--accent)', fontWeight: 700 }}>{item.addr}</div>
                  <div>{item.value}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          onClick={() => setStepIdx((i) => (i + 1) % STEPS.length)}
          style={{ background: 'var(--accent)', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <span>Следующая строка</span>
          <ArrowRight size={14} />
        </button>
        <button
          onClick={() => setStepIdx(0)}
          style={{ background: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
        >
          <RotateCcw size={13} /> Сначала
        </button>
      </div>
    </div>
  );
};
