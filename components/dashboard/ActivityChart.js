'use client';

import { useId, useMemo, useState } from 'react';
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

export default function ActivityChart({
  data,
  joinedLabel = 'Joined',
  leftLabel = 'Left / Inactive',
  emptyLabel = 'No activity recorded yet',
}) {
  const [hover, setHover] = useState(null);

  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const gid = `activityFill-${uid}`;
  const gidLeft = `activityFillLeft-${uid}`;

  const { joinedPts, leftPts, joinedLine, leftLine, area, leftArea } = useMemo(() => {
    const max = Math.max(
      1,
      ...data.map((d) => Number(d.joined) || 0),
      ...data.map((d) => Number(d.left) || 0)
    );
    const innerW = W - PAD.l - PAD.r;
    const innerH = H - PAD.t - PAD.b;
    const step = data.length > 1 ? innerW / (data.length - 1) : 0;
    const toY = (v) => PAD.t + innerH - (v / max) * innerH;

    const jPts = data.map((d, i) => ({
      x: PAD.l + i * step,
      y: toY(Number(d.joined) || 0),
      label: d.label,
      joined: Number(d.joined) || 0,
      left: Number(d.left) || 0,
    }));
    const lPts = data.map((d, i) => ({ x: PAD.l + i * step, y: toY(Number(d.left) || 0) }));

    const jLine = smoothPath(jPts);
    const lLine = smoothPath(lPts);
    const areaPath =
      jPts.length > 0
        ? `${jLine} L ${jPts[jPts.length - 1].x} ${H - PAD.b} L ${jPts[0].x} ${H - PAD.b} Z`
        : '';
    const leftAreaPath =
      lPts.length > 0
        ? `${lLine} L ${lPts[lPts.length - 1].x} ${H - PAD.b} L ${lPts[0].x} ${H - PAD.b} Z`
        : '';
    return {
      joinedPts: jPts,
      leftPts: lPts,
      joinedLine: jLine,
      leftLine: lLine,
      area: areaPath,
      leftArea: leftAreaPath,
    };
  }, [data]);

  const totals = useMemo(() => {
    const joined = data.reduce((a, d) => a + (Number(d.joined) || 0), 0);
    const left = data.reduce((a, d) => a + (Number(d.left) || 0), 0);
    return { joined, left, net: joined - left };
  }, [data]);

  if (!data.length) {
    return <div className={styles.empty}>{emptyLabel}</div>;
  }

  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    let nearest = 0;
    let dist = Infinity;
    joinedPts.forEach((p, i) => {
      const d = Math.abs(p.x - x);
      if (d < dist) {
        dist = d;
        nearest = i;
      }
    });
    setHover(nearest);
  };

  const active = hover != null ? joinedPts[hover] : null;
  const net = totals.net;
  const summaryTone = net > 0 ? styles.actNetUp : net < 0 ? styles.actNetDown : styles.actNetFlat;
  const summaryText = net > 0 ? `Growing +${net}` : net < 0 ? `Declining ${net}` : 'Stable';

  return (
    <div className={styles.chartWrap}>
      <div className={styles.actLegend}>
        <span className={styles.actLegendBtn}>
          <span className={`${styles.actDot} ${styles.actDotJoined}`} />
          {joinedLabel} <strong className={styles.actLegendTotal}>{totals.joined}</strong>
        </span>
        <span className={styles.actLegendBtn}>
          <span className={`${styles.actDot} ${styles.actDotExited}`} />
          {leftLabel} <strong className={styles.actLegendTotal}>{totals.left}</strong>
        </span>
        <span className={`${styles.actSummary} ${summaryTone}`}>{summaryText}</span>
      </div>

      <div className={styles.chartCanvas}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
          className={styles.svg}
        >
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id={gidLeft} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0.02" />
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

          <path d={leftArea} fill={`url(#${gidLeft})`} />
          <path d={area} fill={`url(#${gid})`} />
          <path d={joinedLine} className={styles.actLineJoined} />
          <path d={leftLine} className={styles.actLineExited} />

          {active && (
            <>
              <line x1={active.x} x2={active.x} y1={PAD.t} y2={H - PAD.b} className={styles.guide} />
              <circle cx={active.x} cy={active.y} r={5} className={styles.actDotJoinedSvg} />
              <circle cx={active.x} cy={leftPts[hover].y} r={5} className={styles.actDotExitedSvg} />
            </>
          )}
        </svg>

        {active && (
          <div
            className={`${styles.tooltip} ${active.x / W > 0.6 ? styles.actTooltipLeft : ''}`}
            style={{ left: `${(active.x / W) * 100}%`, top: `${(active.y / H) * 100}%` }}
          >
            <span className={styles.tipLabel}>{active.label}</span>
            <span className={styles.actTipRow}>
              <span className={`${styles.actDot} ${styles.actDotJoined}`} />
              {joinedLabel} <strong>{active.joined}</strong>
            </span>
            <span className={styles.actTipRow}>
              <span className={`${styles.actDot} ${styles.actDotExited}`} />
              {leftLabel} <strong>{active.left}</strong>
            </span>
            <span className={styles.actTipRow}>
              Net <strong>{active.joined - active.left}</strong>
            </span>
          </div>
        )}
      </div>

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