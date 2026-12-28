import React, { useState, useMemo } from 'react';
import { Activity } from 'lucide-react';

export const EcgSimulatorWidget: React.FC = () => {
  const [bpm, setBpm] = useState<number>(75);

  const rrSeconds = 60 / bpm;
  const rhythmStatus =
    bpm < 60 ? 'Синусовая брадикардия (< 60 уд/мин)' : bpm > 100 ? 'Синусовая тахикардия (> 100 уд/мин)' : 'Нормальный синусовый ритм (60–100)';

  const svgPath = useMemo(() => {
    const cycleWidth = Math.max(70, Math.min(220, (60 / bpm) * 150));
    let d = 'M 0 85';
    let x = 10;

    while (x < 440) {
      // Зубец P
      d += ` L ${x + 8} 85 Q ${x + 14} 72 ${x + 20} 85`;
      // Сегмент PQ + комплекс QRS
      d += ` L ${x + 28} 85 L ${x + 31} 92 L ${x + 36} 24 L ${x + 41} 102 L ${x + 45} 85`;
      // Сегмент ST + зубец T
      d += ` L ${x + 54} 85 Q ${x + 63} 66 ${x + 72} 85`;
      x += cycleWidth;
    }
    d += ' L 450 85';
    return d;
  }, [bpm]);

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
          <Activity size={14} /> ИНТЕРАКТИВНАЯ ЛЕНТА ЭКГ • P–QRS–T
        </span>
        <span style={{ fontSize: '12.5px', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
          ЧСС: {bpm} уд/мин • R–R: {rrSeconds.toFixed(2)} с
        </span>
      </div>

      <svg viewBox="0 0 450 130" style={{ width: '100%', height: 'auto', display: 'block', background: 'var(--bg-surface)', borderRadius: '12px', marginBottom: '14px' }}>
        <line x1="0" y1="85" x2="450" y2="85" stroke="var(--border)" strokeDasharray="3 3" />
        <path d={svgPath} fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <text x="14" y="20" fill="var(--text-secondary)" fontSize="10" fontFamily="monospace">
          {rhythmStatus}
        </text>
      </svg>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontFamily: 'var(--font-mono)', marginBottom: '6px' }}>
          <span>Частота импульсов СА-узла (ЧСС):</span>
          <strong>{bpm} уд/мин</strong>
        </div>
        <input
          type="range"
          min="40"
          max="150"
          step="5"
          value={bpm}
          onChange={(e) => setBpm(parseInt(e.target.value, 10))}
          style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
        />
      </div>
    </div>
  );
};
