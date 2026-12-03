'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { loadThread, saveThread } from '@/lib/chat';
import styles from './ChatBox.module.css';

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.5 9.5 0 0 1-3.2-.6L3 21l1.7-4.6A8.3 8.3 0 0 1 3 11.5 8.5 8.5 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5z" />
    </svg>
  );
}

export default function ChatBox() {
  const [doctors, setDoctors] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [threads, setThreads] = useState({});
  const [input, setInput] = useState('');
  const listRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get('/doctors', { query: { limit: 100 } })
      .then((data) => {
        if (cancelled) return;
        const list = data.data || [];
        setDoctors(list);
        let wanted = '';
        try {
          wanted = new URLSearchParams(window.location.search).get('chat') || '';
        } catch {
          wanted = '';
        }
        const exists = list.some((d) => d._id === wanted);
        setSelectedId(exists ? wanted : list[0]?._id || '');
      })
      .catch(() => {
        if (!cancelled) setDoctors([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selected = useMemo(
    () => doctors.find((d) => d._id === selectedId) || null,
    [doctors, selectedId]
  );

  useEffect(() => {
    if (!selected) return;
    setThreads((prev) => {
      if (prev[selected._id]) return prev;
      return { ...prev, [selected._id]: loadThread(selected._id, selected.name) };
    });
  }, [selected]);

  const messages = selected ? threads[selected._id] || [] : [];

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length, selectedId]);

  const persist = useCallback((doctorId, next) => {
    setThreads((prev) => ({ ...prev, [doctorId]: next }));
    saveThread(doctorId, next);
  }, []);

  const send = () => {
    const text = input.trim();
    if (!text || !selected) return;
    const msg = {
      id: `m-${Date.now()}`,
      from: 'admin',
      text,
      at: new Date().toISOString(),
    };
    persist(selected._id, [...messages, msg]);
    setInput('');
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className={styles.chatCard}>
      <div className={styles.chatHead}>
        <span className={styles.chatIcon}><ChatIcon /></span>
        <div className={styles.chatHeadText}>
          <h2 className={styles.chatTitle}>Doctor Chat</h2>
          <p className={styles.chatSub}>Message a doctor directly</p>
        </div>
        <select
          className={styles.select}
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          aria-label="Select doctor to chat with"
        >
          {doctors.length === 0 && <option value="">No doctors</option>}
          {doctors.map((d) => (
            <option key={d._id} value={d._id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.thread} ref={listRef}>
        {messages.length === 0 && (
          <div className={styles.empty}>Select a doctor to start chatting.</div>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={`${styles.bubble} ${m.from === 'admin' ? styles.bubbleAdmin : styles.bubbleDoctor}`}
          >
            {m.text}
          </div>
        ))}
      </div>

      <div className={styles.composer}>
        <input
          className={styles.input}
          placeholder={selected ? `Message ${selected.name}…` : 'Select a doctor…'}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={!selected}
          aria-label="Message"
        />
        <button type="button" className={styles.sendBtn} onClick={send} disabled={!selected || !input.trim()}>
          Send
        </button>
      </div>
    </div>
  );
}