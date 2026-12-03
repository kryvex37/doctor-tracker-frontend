'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import styles from './Calendar.module.css';

const DEFAULT_SLOTS = ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function pad(n) {
  return String(n).padStart(2, '0');
}

function toIso(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseValue(value) {
  if (!value) return null;
  if (value.includes('T')) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function startOfWeek(d) {
  const copy = new Date(d);
  const day = (copy.getDay() + 6) % 7;
  copy.setDate(copy.getDate() - day);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function addDays(d, n) {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + n);
  return copy;
}

function monthMatrix(cursor) {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const start = startOfWeek(first);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export default function DatePicker({
  value,
  onChange,
  placeholder = 'Select date',
  slots = DEFAULT_SLOTS,
  align = 'left',
  bound = 'start', // 'start' | 'end'
}) {
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState('month'); // month | week | done
  const [cursor, setCursor] = useState(() => parseValue(value) || new Date());
  const [selected, setSelected] = useState(value || '');
  const [slot, setSlot] = useState('');
  const [customTime, setCustomTime] = useState('');
  const [showTime, setShowTime] = useState(false);
  const [showYear, setShowYear] = useState(false);
  const [busy, setBusy] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    setSelected(value || '');
    if (value) setCursor(parseValue(value) || new Date());
    setSlot('');
    setCustomTime('');
    setShowTime(false);
    setStage('month');
    setBusy(false);
  }, [value]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  const cells = useMemo(() => monthMatrix(cursor), [cursor]);
  const weekDays = useMemo(() => {
    const start = startOfWeek(parseValue(selected) || cursor);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [selected, cursor]);

  const currentYear = new Date().getFullYear();
  const years = useMemo(() => {
    const list = [];
    for (let y = currentYear - 50; y <= currentYear + 50; y += 1) list.push(y);
    return list;
  }, [currentYear]);

  const openPicker = () => {
    setOpen(true);
    setStage('month');
    setShowYear(false);
    setSlot('');
    setCustomTime('');
    setShowTime(false);
    setBusy(false);
    setSelected(value || '');
    if (value) setCursor(parseValue(value) || new Date());
  };

  const pickDay = (d) => {
    const iso = toIso(d);
    setSelected(iso);
    setCursor(d);
    setSlot('');
    setCustomTime('');
    setShowTime(false);
    setStage('week');
  };

  const stepMonth = (delta) => {
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1));
  };

  const stepWeek = (delta) => {
    const base = parseValue(selected) || cursor;
    const next = addDays(base, delta * 7);
    setSelected(toIso(next));
    setCursor(next);
  };

  const effectiveTime = customTime || slot;

  const apply = () => {
    setBusy(true);
    window.setTimeout(() => {
      let iso;
      if (effectiveTime) {
        iso = `${selected}T${effectiveTime}:00`;
      } else if (bound === 'end') {
        iso = `${selected}T23:59:59.999`;
      } else {
        iso = `${selected}T00:00:00.000`;
      }
      onChange(iso);
      setBusy(false);
      setStage('done');
    }, 600);
  };

  const replay = () => {
    setStage('month');
    setSlot('');
    setCustomTime('');
    setShowTime(false);
    setBusy(false);
  };

  const parsed = parseValue(selected);
  const label = parsed
    ? `${parsed.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}${effectiveTime ? ` · ${effectiveTime}` : ''}`
    : placeholder;

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={`${styles.trigger} ${open ? styles.triggerOpen : ''}`}
        onClick={() => (open ? setOpen(false) : openPicker())}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className={styles.triggerIcon} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M3 9h18M8 3v4M16 3v4" />
          </svg>
        </span>
        <span className={parsed ? styles.triggerText : styles.triggerPlaceholder}>{label}</span>
      </button>

      {open && (
        <div className={`${styles.popover} ${styles.glass} ${align === 'right' ? styles.alignRight : ''}`} role="dialog" aria-label="Choose date">
          {stage === 'month' && (
            <div className={styles.monthView}>
              <div className={styles.navRow}>
                <button type="button" className={styles.navBtn} onClick={() => stepMonth(-1)} aria-label="Previous month">‹</button>
                <button
                  type="button"
                  className={styles.monthLabelBtn}
                  onClick={() => setShowYear((v) => !v)}
                  aria-expanded={showYear}
                  title="Choose year"
                >
                  {cursor.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
                </button>
                <button type="button" className={styles.navBtn} onClick={() => stepMonth(1)} aria-label="Next month">›</button>
              </div>

              {showYear && (
                <div className={styles.yearGrid}>
                  {years.map((y) => (
                    <button
                      key={y}
                      type="button"
                      className={`${styles.yearCell} ${y === cursor.getFullYear() ? styles.yearActive : ''}`}
                      onClick={() => {
                        setCursor(new Date(y, cursor.getMonth(), 1));
                        setShowYear(false);
                      }}
                    >
                      {y}
                    </button>
                  ))}
                </div>
              )}

              <div className={styles.dowRow}>
                {DOW.map((d) => (
                  <span key={d} className={styles.dow}>{d}</span>
                ))}
              </div>
              <div className={styles.grid}>
                {cells.map((d) => {
                  const iso = toIso(d);
                  const muted = d.getMonth() !== cursor.getMonth();
                  const isSel = iso === selected;
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => pickDay(d)}
                      className={`${styles.cell} ${muted ? styles.cellMuted : ''} ${isSel ? styles.cellActive : ''}`}
                    >
                      {d.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {stage === 'week' && (
            <div className={styles.weekView}>
              <div className={styles.navRow}>
                <button type="button" className={styles.navBtn} onClick={() => stepWeek(-1)} aria-label="Previous week">‹</button>
                <span className={styles.monthLabel}>
                  {weekDays[0].toLocaleString('en-US', { month: 'short', day: 'numeric' })} - {weekDays[6].toLocaleString('en-US', { month: 'short', day: 'numeric' })}
                </span>
                <button type="button" className={styles.navBtn} onClick={() => stepWeek(1)} aria-label="Next week">›</button>
              </div>
              <div className={styles.weekBar}>
                {weekDays.map((d) => {
                  const iso = toIso(d);
                  const isSel = iso === selected;
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => pickDay(d)}
                      className={`${styles.weekCell} ${isSel ? styles.weekActive : ''}`}
                    >
                      <span className={styles.weekDow}>{DOW[(d.getDay() + 6) % 7].charAt(0)}</span>
                      <span className={styles.weekNum}>{d.getDate()}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className={styles.timeToggle}
                onClick={() => setShowTime((v) => !v)}
                aria-expanded={showTime}
              >
                {showTime ? 'Hide custom time' : 'Set custom time'}
              </button>

              {showTime && (
                <div className={styles.timeSection}>
                  <div className={styles.slots}>
                    {slots.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSlot(slot === s ? '' : s)}
                        className={`${styles.slot} ${slot === s ? styles.slotActive : ''}`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <label className={styles.timeInputRow}>
                    <span>Custom</span>
                    <input
                      type="time"
                      className={styles.timeInput}
                      value={customTime}
                      onChange={(e) => {
                        setCustomTime(e.target.value);
                        if (e.target.value) setSlot('');
                      }}
                    />
                  </label>
                  {(slot || customTime) && (
                    <button
                      type="button"
                      className={styles.clearTime}
                      onClick={() => {
                        setSlot('');
                        setCustomTime('');
                      }}
                    >
                      Clear (full day)
                    </button>
                  )}
                </div>
              )}

              <div className={`${styles.confirmRow} ${styles.confirmShow}`}>
                <button type="button" className={styles.confirmBtn} onClick={apply} disabled={busy}>
                  {busy ? <span className={styles.spinner} aria-hidden="true" /> : `Apply - ${selected}${effectiveTime ? ` · ${effectiveTime}` : ''}`}
                </button>
              </div>
            </div>
          )}

          {stage === 'done' && (
            <div className={styles.doneView}>
              <div className={styles.check} aria-hidden="true">✓</div>
              <p className={styles.doneText}>Applied {selected}{effectiveTime ? ` · ${effectiveTime}` : ''}</p>
              <button type="button" className={styles.replayBtn} onClick={replay}>
                Replay
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}