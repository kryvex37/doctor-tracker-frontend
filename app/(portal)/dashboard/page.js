'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/layout/AppLayout';
import { ErrorState, LoadingState } from '@/components/ui/StateMessage';
import BarChart from '@/components/ui/BarChart';
import styles from './dashboard.module.css';

function KpiCard({ label, value, icon }) {
  return (
    <div className={styles.kpiCard}>
      <span className={styles.kpiLabel}>{label}</span>
      <span className={styles.kpiValue}>{value}</span>
      {icon && <span className={styles.kpiIcon}>{icon}</span>}
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get('/dashboard/stats');
      setStats(data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Overview of doctors and patients" />

      {loading && <LoadingState label="Loading dashboard…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && stats && (
        <>
          <div className={styles.kpiGrid}>
            <KpiCard label="Total Doctors" value={stats.totalDoctors ?? 0} icon="🩺" />
            <KpiCard label="Total Patients" value={stats.totalPatients ?? 0} icon="🧑‍⚕️" />
          </div>

          <div className={styles.sectionGrid}>
            <section>
              <h2 className={styles.sectionTitle}>Patients per Doctor</h2>
              <BarChart
                data={stats.patientsPerDoctor || []}
                labelKey="doctorName"
                valueKey="patientCount"
                emptyLabel="No patients assigned to doctors yet"
              />
            </section>

            <section>
              <h2 className={styles.sectionTitle}>Patients by Date</h2>
              <BarChart
                data={stats.dateStats || []}
                labelKey="date"
                valueKey="patientCount"
                emptyLabel="No patient activity recorded yet"
              />
            </section>
          </div>
        </>
      )}
    </>
  );
}