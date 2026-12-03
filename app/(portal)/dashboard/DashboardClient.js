'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useTheme } from '@/context/ThemeContext';
import { ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { PageHeader } from '@/components/layout/AppLayout';
import ActivityChart from '@/components/dashboard/ActivityChart';
import DonutChart from '@/components/dashboard/DonutChart';
import ChatBox from '@/components/dashboard/ChatBox';
import styles from './dashboard.module.css';

function DoctorsIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="var(--primary)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 3v5a4 4 0 0 0 8 0V3" />
      <path d="M4.5 3h3M12.5 3h3" />
      <path d="M10 12v2.5a5 5 0 0 0 10 0V13" />
      <circle cx="20" cy="11" r="2.1" fill="var(--primary)" fillOpacity="0.18" />
      <circle cx="20" cy="11" r="2.1" />
    </svg>
  );
}
function PatientsIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="var(--primary)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="3.5" width="16" height="17" rx="2.2" fill="var(--primary)" fillOpacity="0.1" />
      <rect x="4" y="3.5" width="16" height="17" rx="2.2" />
      <path d="M9 3.5v-1h6v1" />
      <circle cx="12" cy="9.5" r="2.1" />
      <path d="M8.6 16c0-1.9 1.5-3.1 3.4-3.1s3.4 1.2 3.4 3.1" />
      <path d="M7 19.5h10" strokeOpacity="0.5" />
    </svg>
  );
}
function LinkIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="var(--primary)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 6.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" fill="var(--primary)" fillOpacity="0.1" />
      <path d="M3.5 6.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
      <path d="M9.5 13.5l1.6 1.6 3.4-3.6" />
      <path d="M9.5 13.5l1.6 1.6 3.4-3.6" strokeOpacity="0.4" transform="translate(0 3.2)" />
    </svg>
  );
}
function PulseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="var(--primary)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="13" rx="2.2" fill="var(--primary)" fillOpacity="0.1" />
      <rect x="3" y="4" width="18" height="13" rx="2.2" />
      <path d="M5.5 11h3l1.6-3.2 2.4 6.4 1.8-4.2 1.2 1H18.5" />
      <path d="M9 20h6M12 17v3" strokeOpacity="0.6" />
    </svg>
  );
}

function ClinicalBackdrop() {
  return (
    <div className={styles.clinicalBg} aria-hidden="true">
      <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
        <path className={styles.pulseLine} d="M0 96 H260 l18 -40 26 80 26 -60 18 20 H1200" />
        <path className={styles.pulseLine2} d="M0 704 H320 l18 -40 26 80 26 -60 18 20 H1200" />
        <path className={styles.pulseLine} d="M0 420 H300 l20 -60 30 120 30 -90 20 30 H1200" />
        <circle className={styles.ring} cx="980" cy="180" r="70" />
        <circle className={`${styles.ring} ${styles.ring2}`} cx="1080" cy="300" r="46" />
        <circle className={`${styles.ring} ${styles.ring3}`} cx="180" cy="220" r="58" />
        <rect className={styles.cross} x="1120" y="120" width="14" height="46" rx="3" />
        <rect className={styles.cross} x="1104" y="136" width="46" height="14" rx="3" />
      </svg>
    </div>
  );
}

function StatCard({ label, value, icon, badge, sub }) {
  return (
    <div className={styles.statCard}>
      <div className={styles.statIcon}>{icon}</div>
      <div className={styles.statBody}>
        <span className={styles.statValue}>{value}</span>
        <span className={styles.statLabel}>{label}</span>
        {sub && <span className={styles.statSub}>{sub}</span>}
      </div>
      {badge && <span className={styles.statBadge}>{badge}</span>}
    </div>
  );
}

function formatDay(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function DashboardClient() {
  const { resolved } = useTheme();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [range, setRange] = useState(() => {
    if (typeof window === 'undefined') return 30;
    return Number(window.localStorage.getItem('doctor_tracker_default_range')) === 7 ? 7 : 30;
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get('/dashboard/stats', { query: { range } });
      setStats(data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const onFocus = () => load();
    const onVisible = () => {
      if (!document.hidden) load();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  const derived = useMemo(() => {
    const perDoctor = stats?.patientsPerDoctor || [];
    const assigned = perDoctor.reduce((acc, d) => acc + (Number(d.patientCount) || 0), 0);
    const activeDoctors = perDoctor.filter((d) => Number(d.patientCount) > 0).length;

    const dj = stats?.doctorsJoined || [];
    const pj = stats?.patientsJoined || [];
    const doctorsData = dj.map((d, i) => ({
      label: formatDay(d.date),
      joined: Number(d.count) || 0,
      left: Number(stats?.doctorsLeft?.[i]?.count) || 0,
    }));
    const patientsData = pj.map((d, i) => ({
      label: formatDay(d.date),
      joined: Number(d.count) || 0,
      left: Number(stats?.patientsLeft?.[i]?.count) || 0,
    }));

    const donutData = perDoctor.map((d) => ({ label: d.doctorName, value: d.patientCount }));
    const recentDoctors = [...perDoctor]
      .sort((a, b) => (Number(b.patientCount) || 0) - (Number(a.patientCount) || 0))
      .slice(0, 5);
    const recentDays = [...(stats?.dateStats || [])].reverse().slice(0, 5);
    return { assigned, activeDoctors, doctorsData, patientsData, donutData, recentDoctors, recentDays };
  }, [stats]);

  return (
    <div className={styles.dashboard}>
      {resolved === 'clinical' && <ClinicalBackdrop />}

      <div className={styles.topbar}>
        <PageHeader
          title="Dashboard • Analytics Overview"
          subtitle="Monitor doctors, patients, and clinical activity in real time"
        />
        <div className={styles.topbarActions}>
          <div className={styles.rangeToggle}>
            {[7, 30].map((r) => (
              <button
                key={r}
                type="button"
                className={range === r ? styles.rangeActive : ''}
                onClick={() => setRange(r)}
              >
                {r} Days
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading && <LoadingState label="Loading dashboard…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && stats && (
        <>
          <div className={styles.statsGrid}>
            <StatCard
              label="Total Doctors"
              value={stats.totalDoctors ?? 0}
              icon={<DoctorsIcon />}
              badge="Active"
              sub={`+${stats.totals?.doctorsJoined ?? 0} Joined · -${stats.totals?.doctorsLeft ?? 0} Left`}
            />
            <StatCard
              label="Total Patients"
              value={stats.totalPatients ?? 0}
              icon={<PatientsIcon />}
              badge="Tracked"
              sub={`+${stats.totals?.patientsJoined ?? 0} Joined · -${stats.totals?.patientsLeft ?? 0} Left`}
            />
            <StatCard
              label="Assigned Patients"
              value={derived.assigned}
              icon={<LinkIcon />}
              badge="Linked"
              sub={`+${stats.totals?.patientsJoined ?? 0} Joined · -${stats.totals?.patientsLeft ?? 0} Left`}
            />
            <StatCard
              label="Active Doctors"
              value={derived.activeDoctors}
              icon={<PulseIcon />}
              badge="Recent"
              sub={`+${stats.totals?.doctorsJoined ?? 0} Joined · -${stats.totals?.doctorsLeft ?? 0} Left`}
            />
          </div>

          <div className={styles.activityGrid}>
            <div className={styles.chartCard}>
              <div className={styles.chartHead}>
                <h2 className={styles.chartTitle}>Doctors Activity</h2>
                <p className={styles.chartSub}>Doctors joined vs. left / inactive over time</p>
              </div>
              <ActivityChart
                data={derived.doctorsData}
                joinedLabel="Doctors Joined"
                leftLabel="Doctors Left / Inactive"
                emptyLabel="No doctor activity recorded yet"
              />
            </div>

            <div className={styles.chartCard}>
              <div className={styles.chartHead}>
                <h2 className={styles.chartTitle}>Patients Activity</h2>
                <p className={styles.chartSub}>Patients joined vs. left / inactive / deleted over time</p>
              </div>
              <ActivityChart
                data={derived.patientsData}
                joinedLabel="Patients Joined"
                leftLabel="Patients Left / Inactive"
                emptyLabel="No patient activity recorded yet"
              />
            </div>
          </div>

          <div className={styles.chartsGrid}>
            <div className={styles.chartCard}>
              <div className={styles.chartHead}>
                <h2 className={styles.chartTitle}>Patients per Doctor</h2>
                <p className={styles.chartSub}>Distribution of assigned patients across doctors</p>
              </div>
              <DonutChart data={derived.donutData} emptyLabel="No patients assigned to doctors yet" />
            </div>
          </div>

          <div className={styles.supportGrid}>
            <div className={styles.chartCard}>
              <div className={styles.chartHead}>
                <h2 className={styles.chartTitle}>Top Doctors</h2>
                <p className={styles.chartSub}>Doctors with the most assigned patients</p>
              </div>
              {derived.recentDoctors.length === 0 ? (
                <div className={styles.empty}>No doctors yet</div>
              ) : (
                <ul className={styles.list}>
                  {derived.recentDoctors.map((d) => (
                    <li key={d.doctorId} className={styles.listRow}>
                      <div className={styles.listMain}>
                        <span className={styles.listTitle}>{d.doctorName}</span>
                        <span className={styles.listSub}>{d.specialization} · {d.hospital}</span>
                      </div>
                      <span className={styles.pillActive}>Active</span>
                      <span className={styles.listCount}>{d.patientCount}</span>
                    </li>
                  ))}
                </ul>
              )}
              <Link href="/doctors" className={styles.linkBtn}>View all doctors →</Link>
            </div>

            <div className={styles.chartCard}>
              <div className={styles.chartHead}>
                <h2 className={styles.chartTitle}>Recent Activity</h2>
                <p className={styles.chartSub}>Latest days with patient registrations</p>
              </div>
              {derived.recentDays.length === 0 ? (
                <div className={styles.empty}>No activity yet</div>
              ) : (
                <ul className={styles.list}>
                  {derived.recentDays.map((d) => (
                    <li key={d.date} className={styles.listRow}>
                      <div className={styles.listMain}>
                        <span className={styles.listTitle}>{formatDay(d.date)}</span>
                        <span className={styles.listSub}>Patient registrations</span>
                      </div>
                      <span className={styles.pillRecent}>Recent</span>
                      <span className={styles.listCount}>{d.patientCount}</span>
                    </li>
                  ))}
                </ul>
              )}
              <Link href="/patients" className={styles.linkBtn}>View all patients →</Link>
            </div>
          </div>

          <ChatBox />
        </>
      )}
    </div>
  );
}