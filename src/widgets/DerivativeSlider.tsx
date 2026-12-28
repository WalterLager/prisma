import React, { useState } from 'react';

export const DerivativeSlider: React.FC = () => {
  const [xVal, setXVal] = useState<number>(2);

  const f = (x: number) => 0.15 * x * x;
  const df = (x: number) => 0.3 * x;

  const width = 460;
  const height = 220;
  const originX = width / 2;
  const originY = height - 35;
  const scale = 28;

  const toSvgX = (x: number) => originX + x * scale;
  const toSvgY = (y: number) => originY - y * scale;

  const points: string[] = [];
  for (let x = -6; x <= 6; x += 0.2) {
    points.push(`${toSvgX(x).toFixed(1)},${toSvgY(f(x)).toFixed(1)}`);
  }

  const px = toSvgX(xVal);
  const py = toSvgY(f(xVal));
  const slope = df(xVal);
  const x1 = xVal - 2.2;
  const x2 = xVal + 2.2;
  const y1 = f(xVal) + slope * (x1 - xVal);
  const y2 = f(xVal) + slope * (x2 - xVal);

  return (
    <div style={{
      background: 'var(--bg-surface)',
      border: '1px solid var(--border)',
      borderRadius: '14px',
      padding: '20px',
      margin: '24px 0'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '13px', color: 'var(--text-secondary)' }}>
        <span>ИНТЕРАКТИВ • УГОЛ НАКЛОНА КАСАТЕЛЬНОЙ</span>
        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)', fontWeight: 600 }}>
          x = {xVal.toFixed(1)} | f'(x) = {slope.toFixed(2)}
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block', background: 'var(--bg-card)', borderRadius: '10px' }}>
        <line x1={20} y1={originY} x2={width - 20} y2={originY} stroke="var(--border)" strokeWidth="1" />
        <line x1={originX} y1={15} x2={originX} y2={height - 15} stroke="var(--border)" strokeWidth="1" />
        <polyline fill="none" stroke="var(--text-secondary)" strokeWidth="2" points={points.join(' ')} />
        <line x1={toSvgX(x1)} y1={toSvgY(y1)} x2={toSvgX(x2)} y2={toSvgY(y2)} stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="4 3" />
        <circle cx={px} cy={py} r="5.5" fill="var(--accent)" />
      </svg>

      <div style={{ marginTop: '14px', display: 'flex', alignItems: 'center', gap: '14px' }}>
        <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Двигай точку:</span>
        <input
          type="range"
          min="-5"
          max="5"
          step="0.1"
          value={xVal}
          onChange={(e) => setXVal(parseFloat(e.target.value))}
          style={{ flex: 1, accentColor: 'var(--accent)', cursor: 'pointer' }}
        />
      </div>
    </div>
  );
};
