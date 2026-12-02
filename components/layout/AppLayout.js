'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import styles from './AppLayout.module.css';

const NAV = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/doctors', label: 'Doctors' },
  { href: '/patients', label: 'Patients' },
];

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className={styles.pageHeader}>
      <div>
        <h1 className={styles.pageTitle}>{title}</h1>
        {subtitle && <p className={styles.pageSubtitle}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export default function AppLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const initial = (user?.name || user?.email || 'U').charAt(0).toUpperCase();

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  return (
    <div className={styles.shell}>
      <aside className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ''}`}>
        <div className={styles.brand}>
          <span className={styles.brandDot}>DT</span>
          <span>Doctor Tracker</span>
        </div>

        <nav>
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.navLink} ${pathname === item.href ? styles.navLinkActive : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className={styles.navSpacer} />

        <div className={styles.userBox}>
          <div className={styles.userInfo}>
            <span className={styles.avatar}>{initial}</span>
            <div className={styles.userMeta}>
              <span className={styles.userName}>{user?.name || user?.email}</span>
              <span className={styles.userRole}>{user?.role || 'admin'}</span>
            </div>
          </div>
          <button
            type="button"
            className="btn btnSecondary btnSm logoutBtn"
            onClick={handleLogout}
          >
            Log out
          </button>
        </div>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <span className={styles.topbarTitle}>Doctor Tracker</span>
          <button
            type="button"
            className={styles.menuBtn}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            ☰
          </button>
        </header>
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}