'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { api } from '@/lib/api';
import styles from './ProfileMenu.module.css';

const DEFAULT_RANGE_KEY = 'doctor_tracker_default_range';
const THEMES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
  { value: 'clinical', label: 'Clinical' },
];

function readDefaultRange() {
  if (typeof window === 'undefined') return 30;
  const raw = Number(window.localStorage.getItem(DEFAULT_RANGE_KEY));
  return raw === 7 ? 7 : 30;
}

function fileToCompressedDataUrl(file, max = 256, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image file.'));
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function ProfileMenu() {
  const router = useRouter();
  const { user, logout, updateUser } = useAuth();
  const { mode, setMode } = useTheme();
  const [open, setOpen] = useState(false);
  const [modal, setModal] = useState(null); // 'edit' | 'settings' | null
  const wrapRef = useRef(null);

  const initial = (user?.name || user?.email || 'U').charAt(0).toUpperCase();
  const displayName = user?.name || user?.email || 'Admin';

  useEffect(() => {
    if (!open && !modal) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setModal(null);
      }
    };
    const onClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open, modal]);

  const handleLogout = () => {
    setOpen(false);
    setModal(null);
    logout();
    router.replace('/login');
  };

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className={styles.avatar}>
          {user?.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.image} alt="" className={styles.avatarImg} />
          ) : (
            initial
          )}
        </span>
        <span className={styles.name}>{displayName}</span>
        <span className={styles.chevron} aria-hidden="true">▾</span>
      </button>

      {open && (
        <div className={styles.menu} role="menu">
          <button type="button" className={styles.item} role="menuitem" onClick={() => { setOpen(false); setModal('edit'); }}>
            <span className={styles.itemIcon} aria-hidden="true">✎</span>
            <span>Edit profile</span>
          </button>
          <button type="button" className={styles.item} role="menuitem" onClick={() => { setOpen(false); setModal('settings'); }}>
            <span className={styles.itemIcon} aria-hidden="true">⚙</span>
            <span>Settings</span>
          </button>
          <div className={styles.divider} />
          <button type="button" className={`${styles.item} ${styles.danger}`} role="menuitem" onClick={handleLogout}>
            <span className={styles.itemIcon} aria-hidden="true">⏻</span>
            <span>Log out</span>
          </button>
        </div>
      )}

      {modal === 'edit' && (
        <EditProfileModal
          user={user}
          updateUser={updateUser}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'settings' && (
        <SettingsModal
          mode={mode}
          setMode={setMode}
          user={user}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}

function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className={styles.overlay} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={styles.modal} role="dialog" aria-modal="true" aria-label={title}>
        <div className={styles.modalHead}>
          <h2 className={styles.modalTitle}>{title}</h2>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function EditProfileModal({ user, updateUser, onClose }) {
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [image, setImage] = useState(user?.image || '');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.');
      return;
    }
    setError('');
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      setImage(dataUrl);
    } catch (err) {
      setError(err.message || 'Could not process the image.');
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Name is required.');
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setFeedback('');
    setSaving(true);

    const patch = { name: name.trim(), email: email.trim(), phone: phone.trim(), image };
    updateUser(patch);

    try {
      await api.put('/auth/profile', patch);
      setFeedback('Profile updated successfully.');
    } catch {
      setFeedback('Saved locally (server unavailable).');
    } finally {
      setSaving(false);
      window.setTimeout(() => onClose(), 700);
    }
  };

  return (
    <Modal title="Edit profile" onClose={onClose}>
      <form className={styles.form} onSubmit={submit}>
        <div className={styles.avatarRow}>
          <span className={styles.avatarLarge}>
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt="Profile preview" className={styles.avatarImg} />
            ) : (
              (name || user?.name || 'U').charAt(0).toUpperCase()
            )}
          </span>
          <div className={styles.avatarActions}>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className={styles.fileInput}
              onChange={onFile}
            />
            <button type="button" className="btn btnSecondary btnSm" onClick={() => fileRef.current && fileRef.current.click()}>
              Upload image
            </button>
            {image && (
              <button type="button" className="btn btnSecondary btnSm" onClick={() => setImage('')}>
                Remove
              </button>
            )}
          </div>
        </div>

        <label className={styles.field}>
          <span className={styles.fieldLabel}>Name</span>
          <input className={styles.input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Mobile number</span>
          <input className={styles.input} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile number" />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Email</span>
          <input className={styles.input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </label>

        {error && <p className={styles.error}>{error}</p>}
        {feedback && <p className={styles.success}>{feedback}</p>}

        <div className={styles.actions}>
          <button type="button" className="btn btnSecondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btnPrimary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
        </div>
      </form>
    </Modal>
  );
}

function PasswordField({ label, value, onChange, placeholder, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <label className={styles.field}>
      <span className={styles.fieldLabel}>{label}</span>
      <span className={styles.pwWrap}>
        <input
          className={styles.input}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
        />
        <button
          type="button"
          className={styles.pwToggle}
          onClick={() => setShow((v) => !v)}
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? 'Hide' : 'Show'}
        </button>
      </span>
    </label>
  );
}

function SettingsModal({ mode, setMode, user, onClose }) {
  const [range, setRange] = useState(() => readDefaultRange());
  const [savedRange, setSavedRange] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  const saveRange = (value) => {
    setRange(value);
    try {
      window.localStorage.setItem(DEFAULT_RANGE_KEY, String(value));
    } catch {
      /* ignore */
    }
    setSavedRange(true);
    window.setTimeout(() => setSavedRange(false), 1600);
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');
    if (!currentPassword) {
      setPwError('Current password is required.');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    setPwSaving(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      setPwSuccess('Password updated successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      const msg = (err && err.message) || '';
      if (/match|incorrect|invalid|wrong/i.test(msg)) {
        setPwError('Current password didn\u2019t match');
      } else if (err && err.status === 404) {
        setPwError('Password change is not available on the server.');
      } else {
        setPwError(msg || 'Could not update password.');
      }
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <Modal title="Settings" onClose={onClose}>
      <div className={styles.settings}>
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Appearance</h3>
          <div className={styles.themeGrid} role="radiogroup" aria-label="Theme">
            {THEMES.map((t) => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={mode === t.value}
                className={`${styles.themeBtn} ${mode === t.value ? styles.themeActive : ''}`}
                onClick={() => setMode(t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Default analytics timeframe</h3>
          <div className={styles.themeGrid}>
            {[7, 30].map((r) => (
              <button
                key={r}
                type="button"
                className={`${styles.themeBtn} ${range === r ? styles.themeActive : ''}`}
                onClick={() => saveRange(r)}
              >
                {r} Days
              </button>
            ))}
          </div>
          {savedRange && <p className={styles.hint}>Default timeframe saved.</p>}
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Change password</h3>
          <form className={styles.form} onSubmit={changePassword}>
            <PasswordField
              label="Current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              autoComplete="current-password"
            />
            <PasswordField
              label="New password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 6 characters"
              autoComplete="new-password"
            />
            <PasswordField
              label="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              autoComplete="new-password"
            />
            {pwError && <p className={styles.error}>{pwError}</p>}
            {pwSuccess && <p className={styles.success}>{pwSuccess}</p>}
            <div className={styles.actions}>
              <button type="submit" className="btn btnPrimary" disabled={pwSaving}>
                {pwSaving ? 'Updating…' : 'Update password'}
              </button>
            </div>
          </form>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Session</h3>
          <dl className={styles.session}>
            <div><dt>Name</dt><dd>{user?.name || '—'}</dd></div>
            <div><dt>Email</dt><dd>{user?.email || '—'}</dd></div>
            <div><dt>Role</dt><dd>{user?.role || 'admin'}</dd></div>
          </dl>
        </section>

        <div className={styles.actions}>
          <button type="button" className="btn btnPrimary" onClick={onClose}>Done</button>
        </div>
      </div>
    </Modal>
  );
}