'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useDebouncedValue } from '@/lib/hooks';
import { useTheme } from '@/context/ThemeContext';
import { PageHeader } from '@/components/layout/AppLayout';
import Pagination from '@/components/ui/Pagination';
import DatePicker from '@/components/ui/Calendar';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { useToast } from '@/components/ui/Toast';
import DoctorFormModal from '@/components/doctors/DoctorFormModal';
import FloatingChat from '@/components/doctors/FloatingChat';
import SpecializationCombobox from '@/components/doctors/SpecializationCombobox';
import styles from './doctors.module.css';

const LIMIT = 8;
const OVERRIDES_KEY = 'doctor_tracker_doctor_overrides';

function ClinicalBackdrop() {
  return (
    <div className={styles.clinicalBg} aria-hidden="true">
      <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
        <path className={styles.pulseLine} d="M0 96 H260 l18 -40 26 80 26 -60 18 20 H1200" />
        <path className={styles.pulseLine2} d="M0 704 H320 l18 -40 26 80 26 -60 18 20 H1200" />
        <path className={styles.pulseLine} d="M0 420 H300 l20 -60 30 120 30 -90 20 30 H1200" />
        <circle className={styles.ring} cx="1020" cy="180" r="90" />
        <circle className={`${styles.ring} ${styles.ring2}`} cx="180" cy="640" r="70" />
        <circle className={`${styles.ring} ${styles.ring3}`} cx="640" cy="120" r="50" />
      </svg>
    </div>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.5 9.5 0 0 1-3.2-.6L3 21l1.7-4.6A8.3 8.3 0 0 1 3 11.5 8.5 8.5 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5z" />
    </svg>
  );
}

function readOverrides() {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(window.localStorage.getItem(OVERRIDES_KEY)) || {};
  } catch {
    return {};
  }
}

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [specOptions, setSpecOptions] = useState([]);
  const { resolved } = useTheme();

  const [q, setQ] = useState('');
  const debouncedQ = useDebouncedValue(q, 400);
  const [specialization, setSpecialization] = useState('');
  const [hospital, setHospital] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [chatWith, setChatWith] = useState(null);
  const toast = useToast();
  const router = useRouter();

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get('/doctors', {
        query: {
          q: debouncedQ,
          specialization,
          hospital,
          startDate,
          endDate,
          page,
          limit: LIMIT,
        },
      });
      const overrides = readOverrides();
      const merged = (data.data || []).map((d) =>
        overrides[d._id] ? { ...d, ...overrides[d._id] } : d
      );
      setDoctors(merged);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.message || 'Failed to load doctors');
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, specialization, hospital, startDate, endDate, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    let cancelled = false;
    api
      .get('/doctors', { query: { limit: 100 } })
      .then((data) => {
        if (cancelled) return;
        const unique = Array.from(
          new Set(
            (data.data || [])
              .map((d) => (d.specialization || '').trim())
              .filter(Boolean)
          )
        );
        setSpecOptions(unique);
      })
      .catch(() => {
        if (!cancelled) setSpecOptions([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const totalPages = Math.max(Math.ceil(total / LIMIT), 1);

  const resetFilters = () => {
    setQ('');
    setSpecialization('');
    setHospital('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const handleDelete = useCallback(async (id, name) => {
    if (!window.confirm(`Delete ${name || 'this doctor'} and their assigned patients? This cannot be undone.`)) return;
    try {
      await api.del(`/doctors/${id}`);
      toast.success('Doctor deleted');
      if (doctors.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await load();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to delete doctor');
    }
  }, [doctors.length, page, load, toast]);

  const verifiedCount = doctors.filter(
    (d) => (d.verificationStatus || (d.verified ? 'Verified' : 'Unverified')) === 'Verified'
  ).length;
  const pendingCount = doctors.filter(
    (d) => (d.verificationStatus || '') === 'Pending Review'
  ).length;

  return (
    <div className={styles.page}>
      {resolved === 'clinical' && <ClinicalBackdrop />}
      <PageHeader
        title="Doctors"
        subtitle="Search, filter and manage doctors"
        action={
          <button type="button" className={styles.addBtn} onClick={() => setShowCreate(true)}>
            + Add Doctor
          </button>
        }
      />

      <div className={styles.summary}>
        <div className={styles.summaryCard}>
          <span className={styles.summaryValue}>{total}</span>
          <span className={styles.summaryLabel}>Total Doctors</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryValue}>{verifiedCount}</span>
          <span className={styles.summaryLabel}>Verified</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryValue}>{pendingCount}</span>
          <span className={styles.summaryLabel}>Pending Review</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryValue}>{doctors.length}</span>
          <span className={styles.summaryLabel}>On This Page</span>
        </div>
      </div>

      <div className={styles.filterCard}>
        <div className={styles.field}>
          <label className={styles.label}>Search</label>
          <input
            className={styles.input}
            placeholder="Name, specialization, hospital, email"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.label}>Specialization</label>
          <SpecializationCombobox
            value={specialization}
            placeholder="e.g. Cardiology"
            extraItems={specOptions}
            onChange={(v) => {
              setSpecialization(v);
              setPage(1);
            }}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.label}>Hospital</label>
          <input
            className={styles.input}
            placeholder="e.g. City Care"
            value={hospital}
            onChange={(e) => {
              setHospital(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.label}>Start date</label>
          <DatePicker
            value={startDate}
            placeholder="Start date"
            bound="start"
            onChange={(d) => {
              setStartDate(d);
              setPage(1);
            }}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.label}>End date</label>
          <DatePicker
            value={endDate}
            placeholder="End date"
            align="right"
            bound="end"
            onChange={(d) => {
              setEndDate(d);
              setPage(1);
            }}
          />
        </div>
        <button type="button" className={styles.resetBtn} onClick={resetFilters}>
          Reset
        </button>
      </div>

      {loading && <LoadingState label="Loading doctors…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && doctors.length === 0 && (
        <EmptyState
          title="No doctors found"
          message="Try adjusting your filters or add a new doctor."
        />
      )}
      {!loading && !error && doctors.length > 0 && (
        <>
          <div className={styles.grid}>
            {doctors.map((doc, i) => {
              const status = doc.verificationStatus || (doc.verified ? 'Verified' : 'Unverified');
              const cls =
                status === 'Verified'
                  ? styles.vVerified
                  : status === 'Pending Review' || status === 'pending'
                    ? styles.vPending
                    : styles.vUnverified;
              return (
                <article
                  key={doc._id}
                  className={styles.card}
                  style={{ animationDelay: `${Math.min(i, 8) * 0.04}s` }}
                >
                  <div className={styles.cardTop}>
                    <span className={styles.avatar}>
                      {(doc.name || 'U').charAt(0).toUpperCase()}
                    </span>
                    <div className={styles.cardHead}>
                      <Link
                        href={`/doctors/${doc._id}`}
                        className={styles.nameLink}
                        aria-label={`Open profile for ${doc.name}`}
                      >
                        {doc.name}
                      </Link>
                      <span className={`${styles.vBadge} ${cls}`}>{status}</span>
                    </div>
                  </div>

                  <div className={styles.details}>
                    <div className={styles.detail}>
                      <span className={styles.detailLabel}>Specialization</span>
                      <span className={styles.detailValue}>{doc.specialization || '—'}</span>
                    </div>
                    <div className={styles.detail}>
                      <span className={styles.detailLabel}>Hospital</span>
                      <span className={styles.detailValue}>{doc.hospital || '—'}</span>
                    </div>
                    <div className={styles.detail}>
                      <span className={styles.detailLabel}>Phone</span>
                      <span className={styles.detailValue}>{doc.phone || '—'}</span>
                    </div>
                    <div className={styles.detail}>
                      <span className={styles.detailLabel}>Email</span>
                      <span className={styles.detailValue}>{doc.email || '—'}</span>
                    </div>
                  </div>

                  <div className={styles.cardStats}>
                    <span className={styles.statPill}>Surgeries: {doc.surgeriesCount ?? 0}</span>
                    {doc.previousWorkHistory && doc.previousWorkHistory.length > 0 && (
                      <span className={styles.statPill}>
                        Prev: {doc.previousWorkHistory[0].role || doc.previousWorkHistory[0].organization || '—'}
                        {doc.previousWorkHistory.length > 1 ? ` (+${doc.previousWorkHistory.length - 1})` : ''}
                      </span>
                    )}
                  </div>

                  <div className={styles.cardActions}>
                    <button
                      type="button"
                      className={styles.chatBtn}
                      title={`Chat with ${doc.name}`}
                      aria-label={`Chat with ${doc.name}`}
                      onClick={() => setChatWith(doc)}
                    >
                      <ChatIcon />
                    </button>
                    <button
                      type="button"
                      className={styles.editBtn}
                      title="Edit & verify doctor profile"
                      aria-label={`Edit and verify profile for ${doc.name}`}
                      onClick={() => router.push(`/doctors/${doc._id}`)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className={styles.deleteBtn}
                      title="Delete doctor"
                      aria-label={`Delete ${doc.name}`}
                      onClick={() => handleDelete(doc._id, doc.name)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            limit={LIMIT}
            onPageChange={setPage}
          />
        </>
      )}

      <DoctorFormModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onSaved={() => {
          setPage(1);
          load();
          toast.success('Doctor added successfully');
        }}
      />

      <FloatingChat doctor={chatWith} onClose={() => setChatWith(null)} />
    </div>
  );
}