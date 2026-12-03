'use client';

import { useMemo, useState } from 'react';
import styles from './charts.module.css';

const PAD = { t: 16, r: 16, b: 28, l: 16 };
const W = 600;
const H = 220;

function smoothPath(pts) {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export default function AreaChart({ data, emptyLabel = 'No activity recorded yet' }) {
  const [hover, setHover] = useState(null);

  const { pts, line, area } = useMemo(() => {
    const values = data.map((d) => Number(d.value) || 0);
    const maxV = Math.max(1, ...values);
    const innerW = W - PAD.l - PAD.r;
    const innerH = H - PAD.t - PAD.b;
    const step = data.length > 1 ? innerW / (data.length - 1) : 0;
    const points = data.map((d, i) => ({
      x: PAD.l + i * step,
      y: PAD.t + innerH - ((Number(d.value) || 0) / maxV) * innerH,
      label: d.label,
      value: Number(d.value) || 0,
    }));
    const linePath = smoothPath(points);
    const areaPath =
      points.length > 0
        ? `${linePath} L ${points[points.length - 1].x} ${H - PAD.b} L ${points[0].x} ${H - PAD.b} Z`
        : '';
    return { pts: points, line: linePath, area: areaPath };
  }, [data]);

  if (!data.length) {
    return <div className={styles.empty}>{emptyLabel}</div>;
  }

  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    let nearest = 0;
    let dist = Infinity;
    pts.forEach((p, i) => {
      const d = Math.abs(p.x - x);
      if (d < dist) {
        dist = d;
        nearest = i;
      }
    });
    setHover(nearest);
  };

  const active = hover != null ? pts[hover] : null;

  return (
    <div className={styles.chartWrap}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
        className={styles.svg}
      >
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75].map((g) => (
          <line
            key={g}
            x1={PAD.l}
            x2={W - PAD.r}
            y1={PAD.t + (H - PAD.t - PAD.b) * g}
            y2={PAD.t + (H - PAD.t - PAD.b) * g}
            className={styles.grid}
          />
        ))}

        <path d={area} fill="url(#areaFill)" />
        <path d={line} className={styles.line} />

        {active && (
          <>
            <line x1={active.x} x2={active.x} y1={PAD.t} y2={H - PAD.b} className={styles.guide} />
            <circle cx={active.x} cy={active.y} r={5} className={styles.dot} />
          </>
        )}
      </svg>

      {active && (
        <div
          className={styles.tooltip}
          style={{ left: `${(active.x / W) * 100}%`, top: `${(active.y / H) * 100}%` }}
        >
          <span className={styles.tipLabel}>{active.label}</span>
          <span className={styles.tipValue}>{active.value} patients</span>
        </div>
      )}

      <div className={styles.axis}>
        {data.map((d, i) => (
          <span key={`${d.label}-${i}`} className={styles.axisLabel}>
            {i === 0 || i === data.length - 1 || i % Math.ceil(data.length / 6) === 0 ? d.label : ''}
          </span>
        ))}
      </div>
    </div>
  );
}