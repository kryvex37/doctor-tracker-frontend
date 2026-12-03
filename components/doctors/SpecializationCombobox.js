'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './Specialization.module.css';

const FALLBACK = [
  'Cardiology',
  'Neurology',
  'Orthopedics',
  'Pediatrics',
  'Dermatology',
  'Psychiatry',
  'Psychology',
  'General Medicine',
  'Internal Medicine',
  'Gynecology & Obstetrics',
  'ENT',
  'Ophthalmology',
  'Oncology',
  'Pulmonology',
  'Gastroenterology',
  'Endocrinology',
  'Nephrology',
  'Urology',
  'General Surgery',
  'Emergency Medicine',
  'Radiology',
  'Pathology',
];

const API_URL =
  'https://clinicaltables.nlm.nih.gov/api/specialties/v3/search?df=primary_name&maxList=200&terms=';

let remoteCache = null;

function mergeUnique(primary, secondary) {
  const seen = new Set();
  const out = [];
  [...primary, ...secondary].forEach((name) => {
    const key = name.trim().toLowerCase();
    if (key && !seen.has(key)) {
      seen.add(key);
      out.push(name.trim());
    }
  });
  return out;
}

export default function SpecializationCombobox({ value, onChange, placeholder = 'e.g. Cardiology', extraItems = [] }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(FALLBACK);
  const [active, setActive] = useState(-1);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 320 });
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const [mounted, setMounted] = useState(false);

  const allItems = useMemo(
    () => (extraItems && extraItems.length ? mergeUnique(items, extraItems) : items),
    [items, extraItems]
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  const reposition = () => {
    const rect = inputRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.max(rect.width, 280);
    const left = Math.min(rect.left, window.innerWidth - width - 12);
    setPos({ top: rect.bottom + 6, left: Math.max(12, left), width });
  };

  // load remote specialties once (with timeout); always keep fallback
  useEffect(() => {
    if (remoteCache) {
      setItems(remoteCache);
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    fetch(`${API_URL}${encodeURIComponent('')}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('bad'))))
      .then((data) => {
        const names = Array.isArray(data) && Array.isArray(data[2]) ? data[2] : [];
        const merged = mergeUnique(FALLBACK, names.filter((n) => typeof n === 'string'));
        remoteCache = merged;
        setItems(merged);
      })
      .catch(() => {
        /* keep fallback */
      })
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    reposition();
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClick = (e) => {
      const inWrap = wrapRef.current && wrapRef.current.contains(e.target);
      const inList = listRef.current && listRef.current.contains(e.target);
      if (!inWrap && !inList) setOpen(false);
    };
    const onScroll = () => reposition();
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    window.addEventListener('resize', onScroll);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = (value || '').trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter((name) => name.toLowerCase().includes(q));
  }, [allItems, value]);

  useEffect(() => {
    setActive(-1);
  }, [value]);

  const select = (name) => {
    onChange(name);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      if (open && active >= 0 && filtered[active]) {
        e.preventDefault();
        select(filtered[active]);
      }
    }
  };

  useEffect(() => {
    if (active < 0 || !listRef.current) return;
    const el = listRef.current.querySelector(`[data-idx="${active}"]`);
    if (el) el.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const customAllowed = value && !items.some((i) => i.toLowerCase() === value.trim().toLowerCase());

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <input
        ref={inputRef}
        className={styles.input}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        role="combobox"
        aria-expanded={open}
        aria-controls="spec-listbox"
        aria-autocomplete="list"
        autoComplete="off"
      />
      {open && mounted && createPortal(
        <div
          className={`${styles.popover} ${styles.glass}`}
          role="listbox"
          id="spec-listbox"
          ref={listRef}
          style={{ top: pos.top, left: pos.left, width: pos.width }}
        >
          {filtered.length === 0 && (
            <div className={styles.empty}>
              {customAllowed ? `Use “${value}”` : 'No matches'}
            </div>
          )}
          {filtered.map((name, i) => (
            <button
              type="button"
              key={name}
              data-idx={i}
              role="option"
              aria-selected={i === active}
              className={`${styles.item} ${i === active ? styles.itemActive : ''}`}
              onMouseEnter={() => setActive(i)}
              onClick={() => select(name)}
            >
              {name}
            </button>
          ))}
          {customAllowed && filtered.length > 0 && (
            <button type="button" className={`${styles.item} ${styles.itemCustom}`} onClick={() => select(value.trim())}>
              Use “{value.trim()}”
            </button>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}