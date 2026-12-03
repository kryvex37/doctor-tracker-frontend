'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useCountries } from '@/lib/countries';
import MedicalBackground from './MedicalBackground';
import ShowcaseCartoon from './ShowcaseCartoon';
import styles from './login.module.css';

const THEME_OPTIONS = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
  { value: 'clinical', label: 'Clinical' },
];

function ThemeGlyph({ mode }) {
  if (mode === 'dark') {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    );
  }
  if (mode === 'system') {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4" />
      </svg>
    );
  }
  if (mode === 'clinical') {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 12h4l2-5 3 9 2-6 1.5 2H21" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

function ThemeMenu() {
  const { mode, setMode } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  return (
    <div className={styles.showcaseTheme} ref={ref}>
      <button
        type="button"
        className={styles.themeTrigger}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Theme"
        title="Theme"
      >
        <ThemeGlyph mode={mode} />
      </button>
      {open && (
        <div className={`${styles.themeMenu} ${styles.glassPop}`} role="menu" aria-label="Theme">
          {THEME_OPTIONS.map((t) => (
            <button
              key={t.value}
              type="button"
              role="menuitemradio"
              aria-checked={mode === t.value}
              className={`${styles.themeItem} ${mode === t.value ? styles.themeItemActive : ''}`}
              onClick={() => {
                setMode(t.value);
                setOpen(false);
              }}
            >
              <span className={styles.themeItemIcon}><ThemeGlyph mode={t.value} /></span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PulseCrossIcon() {
  return (
    <svg viewBox="0 0 32 32" width="30" height="30" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="9" fill="rgba(20,184,166,0.12)" stroke="rgba(45,212,191,0.5)" />
      <path d="M16 7v18M7 16h18" stroke="#2dd4bf" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M6 17h4l2-4 3 8 2-5 1.5 2H26" stroke="#38bdf8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="10" width="16" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
    </svg>
  );
}

function EyeIcon({ visible }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {visible ? (
        <>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
          <circle cx="12" cy="12" r="3" />
        </>
      ) : (
        <>
          <path d="M9.9 4.2A10.9 10.9 0 0 1 12 4c6.5 0 10 8 10 8a18.5 18.5 0 0 1-2.2 3.2M6.1 6.1A18.4 18.4 0 0 0 2 12s3.5 8 10 8a10.9 10.9 0 0 0 5.8-1.7" />
          <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M2 2l20 20" />
        </>
      )}
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { login, register } = useAuth();
  const countries = useCountries();

  const [view, setView] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('BD');
  const [dialCode, setDialCode] = useState('+880');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isSignup = view === 'signup';
  const isForgot = view === 'forgot';

  const go = (next) => {
    setView(next);
    setError('');
    setInfo('');
    setShowPassword(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (isForgot) {
      setInfo('Reset link sent — check your inbox.');
      setTimeout(() => go('signin'), 800);
      return;
    }

    setSubmitting(true);
    try {
      if (isSignup) {
        const cleanName = name.trim();
        const cleanEmail = email.trim();
        if (!cleanName) {
          setError('Please enter your full name');
          setSubmitting(false);
          return;
        }
        if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
          setError('Please enter a valid email address');
          setSubmitting(false);
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters');
          setSubmitting(false);
          return;
        }
        const digits = phone.replace(/\D/g, '');
        if (!digits) {
          setError('Please enter a valid mobile number');
          setSubmitting(false);
          return;
        }
        const fullPhone = `${dialCode}${digits}`;
        await register(cleanName, cleanEmail, password, fullPhone);
      } else {
        await login(email.trim(), password);
      }
      router.replace('/dashboard');
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const heading = isSignup ? 'Create an account' : isForgot ? 'Reset password' : 'Welcome back';

  const ctaLabel = submitting
    ? isSignup
      ? 'Creating account...'
      : 'Signing in...'
    : isSignup
      ? 'Sign up with email'
      : isForgot
        ? 'Send reset link'
        : 'Log in with Email';

  return (
    <div className={styles.page}>
      <MedicalBackground />

      <div className={styles.card}>
        {/* LEFT: auth */}
        <div className={styles.authPane}>
          <div className={styles.header}>
            <div className={styles.brand}>
              <span className={styles.brandIcon}><PulseCrossIcon /></span>
              <div className={styles.brandText}>
                <span className={styles.brandTitle}>Doctor Tracker</span>
                <span className={styles.brandSubtitle}>Care Guide BD • Admin Portal</span>
              </div>
            </div>

            <div className={styles.switcher} role="tablist" aria-label="Auth mode">
              <button
                type="button"
                role="tab"
                aria-selected={view === 'signin'}
                className={`${styles.switchBtn} ${view === 'signin' ? styles.switchActive : ''}`}
                onClick={() => go('signin')}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isSignup}
                className={`${styles.switchBtn} ${isSignup ? styles.switchActive : ''}`}
                onClick={() => go('signup')}
              >
                Sign up
              </button>
            </div>
          </div>

          <div className={styles.panel} key={view}>
            <form className={styles.form} onSubmit={handleSubmit}>
              <div className={styles.fields}>
                <h1 className={styles.heading}>{heading}</h1>

                {error && <div className={styles.error}>{error}</div>}
                {info && <div className={styles.info}>{info}</div>}

                {isSignup && (
                  <div className={styles.field}>
                    <label htmlFor="name">Full name</label>
                    <div className={styles.inputIcon}>
                      <span className={styles.icon}><UserIcon /></span>
                      <input
                        id="name"
                        className={styles.input}
                        placeholder="Enter your full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        autoComplete="name"
                      />
                    </div>
                  </div>
                )}

                {isSignup && (
                  <div className={styles.field}>
                    <label htmlFor="phone">Mobile number</label>
                    <div className={styles.phoneRow}>
                      <select
                        className={styles.countrySelect}
                        value={country}
                        onChange={(e) => {
                          const code = e.target.value;
                          setCountry(code);
                          const found = countries.find((c) => c.cca2 === code);
                          if (found) setDialCode(found.dial);
                        }}
                        aria-label="Country code"
                      >
                        {countries.map((c) => (
                          <option key={c.cca2} value={c.cca2}>
                            {c.cca2} {c.dial}
                          </option>
                        ))}
                      </select>
                      <input
                        id="phone"
                        type="tel"
                        className={styles.input}
                        placeholder="Enter your mobile number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                        autoComplete="tel"
                      />
                    </div>
                  </div>
                )}

                {!isForgot && (
                  <div className={styles.field}>
                    <label htmlFor="email">Email</label>
                    <div className={styles.inputIcon}>
                      <span className={styles.icon}><MailIcon /></span>
                      <input
                        id="email"
                        type="email"
                        className={styles.input}
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        autoComplete="email"
                      />
                    </div>
                  </div>
                )}

                {isForgot ? (
                  <div className={styles.field}>
                    <label htmlFor="email">Email</label>
                    <div className={styles.inputIcon}>
                      <span className={styles.icon}><MailIcon /></span>
                      <input
                        id="email"
                        type="email"
                        className={styles.input}
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        autoComplete="email"
                      />
                    </div>
                  </div>
                ) : (
                  <div className={styles.field}>
                    <div className={styles.labelRow}>
                      <label htmlFor="password">Password</label>
                      {!isSignup && (
                        <button type="button" className={styles.linkBtn} onClick={() => go('forgot')}>
                          Forget password
                        </button>
                      )}
                    </div>
                    <div className={styles.inputIcon}>
                      <span className={styles.icon}><LockIcon /></span>
                      <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        className={styles.input}
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={6}
                        autoComplete={isSignup ? 'new-password' : 'current-password'}
                      />
                      <button
                        type="button"
                        className={styles.eyeBtn}
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        <EyeIcon visible={showPassword} />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className={styles.actions}>
                <button type="submit" className={styles.submit} disabled={submitting}>
                  {ctaLabel}
                </button>
                {isForgot && (
                  <button type="button" className={styles.backLink} onClick={() => go('signin')}>
                    ← Back to sign in
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* RIGHT: blue showcase */}
        <div className={`${styles.showcase} ${submitting ? styles.showcaseBusy : ''}`}>
          <ThemeMenu />
          <div className={styles.showcaseGlow} aria-hidden="true" />
          <h2 className={styles.showcaseHeadline}>Care coordination, in sync.</h2>
          <p className={styles.showcaseSub}>Doctors, patients, and analytics — unified in one secure portal.</p>

          <ShowcaseCartoon />

          <ul className={styles.valueList}>
            <li>Secure JWT authentication</li>
            <li>Indexed search &amp; filters</li>
            <li>Live dashboard analytics</li>
          </ul>
        </div>
      </div>
    </div>
  );
}