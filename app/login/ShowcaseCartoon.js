'use client';

import { useEffect, useState } from 'react';
import styles from './login.module.css';

const CAPTIONS = [
  '1. Doctors join & get organized',
  '2. Patients are assigned & cared for',
  '3. Live clinic insights stay in sync',
];

export default function ShowcaseCartoon() {
  const [act, setAct] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setAct((prev) => (prev + 1) % 3);
    }, 3600);
    return () => clearInterval(id);
  }, []);

  return (
    <div className={styles.cartoonWrap}>
      <svg
        className={`${styles.scene} ${styles[`act${act}`]}`}
        viewBox="0 0 320 200"
        role="img"
        aria-label="Doctor Tracker animated story"
      >
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7dd3fc" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width="320" height="200" rx="16" fill="url(#skyGrad)" />
        <ellipse cx="160" cy="188" rx="150" ry="12" fill="rgba(2, 32, 71, 0.18)" />

        {/* Doctor profile card */}
        <g className={styles.profileCard}>
          <rect x="12" y="12" width="140" height="50" rx="10" fill="rgba(2, 20, 40, 0.55)" stroke="rgba(255,255,255,0.35)" />
          <text x="22" y="30" className={styles.cardTitle}>Doctor Profile</text>
          <text x="22" y="46" className={styles.cardSub}>Dr. Rahman • Cardiology</text>
        </g>

        {/* Doctor character */}
        <g className={styles.doctor}>
          <circle cx="72" cy="86" r="14" fill="#fde68a" />
          <rect x="57" y="100" width="30" height="42" rx="9" fill="#ffffff" />
          <path d="M72 104 v12" stroke="#94a3b8" strokeWidth="2" fill="none" />
          <circle cx="72" cy="118" r="3.4" fill="#38bdf8" />
          <rect x="90" y="86" width="16" height="20" rx="3" fill="#e0f2fe" stroke="#38bdf8" />
        </g>

        {/* Patient character */}
        <g className={styles.patient}>
          <circle cx="252" cy="92" r="13" fill="#fca5a5" />
          <rect x="239" y="104" width="26" height="38" rx="9" fill="#60a5fa" />
        </g>

        {/* Condition tag */}
        <g className={styles.careTag}>
          <rect x="196" y="108" width="76" height="18" rx="9" fill="#bbf7d0" stroke="#34d399" />
          <text x="234" y="121" textAnchor="middle" className={styles.tagText}>Condition</text>
        </g>

        {/* Mini bar chart */}
        <g className={styles.chart}>
          <rect className={styles.bar} x="206" y="150" width="12" height="34" fill="#0284c7" />
          <rect className={styles.bar} x="224" y="150" width="12" height="34" fill="#0ea5e9" />
          <rect className={styles.bar} x="242" y="150" width="12" height="34" fill="#38bdf8" />
        </g>

        {/* Care tracked badge */}
        <g className={styles.trackedBadge}>
          <rect x="228" y="20" width="80" height="22" rx="11" fill="#22c55e" />
          <text x="268" y="35" textAnchor="middle" className={styles.badgeText}>Care Tracked</text>
        </g>
      </svg>

      <p className={styles.caption} key={act}>{CAPTIONS[act]}</p>
    </div>
  );
}