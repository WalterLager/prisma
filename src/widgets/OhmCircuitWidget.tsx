import React, { useState } from 'react';
import { Zap } from 'lucide-react';

export const OhmCircuitWidget: React.FC = () => {
  const [voltage, setVoltage] = useState<number>(12);
  const [resistance, setResistance] = useState<number>(6);

  const current = voltage / resistance;
  const power = voltage * current;
  const strokeWidth = Math.min(8, Math.max(1.5, current * 1.1));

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
          <Zap size={14} /> ИНТЕРАКТИВНАЯ ЦЕПЬ • ЗАКОН ОМА (I = U / R)
        </span>
        <span style={{ fontSize: '13px', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
          I = {current.toFixed(2)} А • P = {power.toFixed(1)} Вт
        </span>
      </div>

      <svg viewBox="0 0 420 150" style={{ width: '100%', height: 'auto', display: 'block', background: 'var(--bg-surface)', borderRadius: '12px', marginBottom: '16px' }}>
        {/* Контур провода */}
        <rect
          x="65"
          y="30"
          width="290"
          height="90"
          rx="14"
          fill="none"
          stroke="var(--accent)"
          strokeWidth={strokeWidth}
          opacity={0.85}
        />

        {/* Источник питания слева */}
        <rect x="40" y="52" width="50" height="46" rx="8" fill="var(--bg-card)" stroke="var(--border)" />
        <text x="65" y="72" textAnchor="middle" fill="var(--text-primary)" fontSize="11" fontWeight="700" fontFamily="monospace">
          {voltage} В
        </text>
        <text x="65" y="88" textAnchor="middle" fill="var(--accent)" fontSize="10" fontWeight="700" fontFamily="monospace">
          + / -
        </text>

        {/* Резистор справа */}
        <rect x="322" y="48" width="66" height="54" rx="8" fill="var(--bg-card)" stroke="var(--border)" />
        <text x="355" y="72" textAnchor="middle" fill="var(--text-primary)" fontSize="11" fontWeight="700" fontFamily="monospace">
          {resistance} Ом
        </text>
        <text x="355" y="88" textAnchor="middle" fill="var(--text-secondary)" fontSize="10" fontFamily="monospace">
          R
        </text>

        {/* Амперметр сверху */}
        <circle cx="210" cy="30" r="18" fill="var(--bg-card)" stroke="var(--accent)" strokeWidth="2" />
        <text x="210" y="34" textAnchor="middle" fill="var(--accent)" fontSize="11" fontWeight="800" fontFamily="monospace">
          {current.toFixed(1)}A
        </text>
      </svg>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontFamily: 'var(--font-mono)', marginBottom: '6px' }}>
            <span>Напряжение (U):</span>
            <strong>{voltage} В</strong>
          </div>
          <input
            type="range"
            min="1"
            max="24"
            step="1"
            value={voltage}
            onChange={(e) => setVoltage(parseFloat(e.target.value))}
            style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
          />
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontFamily: 'var(--font-mono)', marginBottom: '6px' }}>
            <span>Сопротивление (R):</span>
            <strong>{resistance} Ом</strong>
          </div>
          <input
            type="range"
            min="2"
            max="20"
            step="1"
            value={resistance}
            onChange={(e) => setResistance(parseFloat(e.target.value))}
            style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
          />
        </div>
      </div>
    </div>
  );
};
