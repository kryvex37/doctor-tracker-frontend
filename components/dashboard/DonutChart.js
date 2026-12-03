'use client';

import { useMemo, useState } from 'react';
import styles from './charts.module.css';

const COLORS = ['#0d9488', '#0ea5e9', '#6366f1', '#f59e0b', '#ec4899', '#10b981', '#ef4444'];

export default function DonutChart({ data, emptyLabel = 'No patients assigned yet' }) {
  const [hover, setHover] = useState(null);

  const { segments, total } = useMemo(() => {
    const list = data.filter((d) => Number(d.value) > 0);
    const sum = list.reduce((acc, d) => acc + (Number(d.value) || 0), 0);
    const fracs = list.map((d) => (sum ? (Number(d.value) || 0) / sum : 0));
    const segs = list.map((d, i) => ({
      label: d.label,
      value: Number(d.value) || 0,
      frac: fracs[i],
      color: COLORS[i % COLORS.length],
      offset: fracs.slice(0, i).reduce((a, b) => a + b, 0),
    }));
    return { segments: segs, total: sum };
  }, [data]);

  if (!segments.length) {
    return <div className={styles.empty}>{emptyLabel}</div>;
  }

  const R = 60;
  const C = 2 * Math.PI * R;
  const active = hover != null ? segments[hover] : null;

  return (
    <div className={styles.donutWrap}>
      <div className={styles.donutSvgWrap}>
        <svg viewBox="0 0 160 160" className={styles.donutSvg}>
          <circle cx="80" cy="80" r={R} className={styles.donutTrack} />
          {segments.map((s, i) => (
            <circle
              key={s.label}
              cx="80"
              cy="80"
              r={R}
              fill="none"
              stroke={s.color}
              strokeWidth={hover === i ? 26 : 20}
              strokeDasharray={`${s.frac * C} ${C}`}
              strokeDashoffset={-s.offset * C}
              transform="rotate(-90 80 80)"
              className={styles.segment}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            />
          ))}
        </svg>
        <div className={styles.donutCenter}>
          {active ? (
            <>
              <span className={styles.centerValue}>{active.value}</span>
              <span className={styles.centerLabel}>{active.label}</span>
            </>
          ) : (
            <>
              <span className={styles.centerValue}>{total}</span>
              <span className={styles.centerLabel}>Patients</span>
            </>
          )}
        </div>
      </div>

      <ul className={styles.legend}>
        {segments.map((s, i) => (
          <li
            key={s.label}
            className={hover === i ? styles.legendActive : ''}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <span className={styles.dot} style={{ background: s.color }} />
            <span className={styles.legendLabel}>{s.label}</span>
            <span className={styles.legendValue}>{s.value}</span>
            <span className={styles.legendPct}>{Math.round(s.frac * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}