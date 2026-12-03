'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { loadThread, saveThread } from '@/lib/chat';
import styles from './FloatingChat.module.css';

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.5 9.5 0 0 1-3.2-.6L3 21l1.7-4.6A8.3 8.3 0 0 1 3 11.5 8.5 8.5 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5z" />
    </svg>
  );
}

export default function FloatingChat({ doctor, onClose }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [minimized, setMinimized] = useState(false);
  const [mounted, setMounted] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (doctor) {
      setMessages(loadThread(doctor._id, doctor.name));
      setInput('');
      setMinimized(false);
    }
  }, [doctor]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length, minimized]);

  useEffect(() => {
    if (!doctor) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [doctor, onClose]);

  if (!doctor) return null;

  const status = doctor.verificationStatus || (doctor.verified ? 'Verified' : 'Unverified');
  const statusClass =
    status === 'Verified' || status === 'verified'
      ? styles.vVerified
      : status === 'Pending Review' || status === 'pending'
        ? styles.vPending
        : styles.vUnverified;

  const send = () => {
    const text = input.trim();
    if (!text) return;
    const next = [...messages, { id: `m-${Date.now()}`, from: 'admin', text, at: new Date().toISOString() }];
    setMessages(next);
    saveThread(doctor._id, next);
    setInput('');
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  if (!doctor || !mounted) return null;

  const parts = (doctor.name || 'Doctor').split(' ').filter(Boolean);
  const shortName = parts.length > 2 ? `${parts[0]} ${parts[1]}` : doctor.name || 'Doctor';

  if (minimized) {
    return createPortal(
      <button
        type="button"
        className={styles.pill}
        onClick={() => setMinimized(false)}
        title={`Open chat with ${doctor.name}`}
        aria-label={`Open chat with ${doctor.name}`}
      >
        <span className={styles.pillIcon}><ChatIcon /></span>
        <span className={styles.pillText}>{shortName}</span>
      </button>,
      document.body
    );
  }

  return createPortal(
    <div className={styles.popup} role="dialog" aria-label={`Chat with ${doctor.name}`}>
      <div className={styles.header}>
        <span className={styles.avatar}>{(doctor.name || 'U').charAt(0).toUpperCase()}</span>
        <div className={styles.headText}>
          <span className={styles.name}>{doctor.name}</span>
          <span className={styles.meta}>
            {[doctor.specialization, doctor.hospital].filter(Boolean).join(' · ') || 'Doctor'}
          </span>
          <span className={`${styles.vBadge} ${statusClass}`}>{status}</span>
        </div>
        <div className={styles.headActions}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={() => setMinimized(true)}
            aria-label="Minimize chat"
            title="Minimize"
          >
            —
          </button>
          <button type="button" className={styles.iconBtn} onClick={onClose} aria-label="Close chat" title="Close">
            ×
          </button>
        </div>
      </div>

      <div className={styles.thread} ref={listRef}>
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
          placeholder={`Message ${doctor.name}…`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          aria-label="Message"
        />
        <button type="button" className={styles.sendBtn} onClick={send} disabled={!input.trim()}>
          Send
        </button>
      </div>
    </div>,
    document.body
  );
}