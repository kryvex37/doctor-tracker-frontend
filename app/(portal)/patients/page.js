'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useDebouncedValue } from '@/lib/hooks';
import { useTheme } from '@/context/ThemeContext';
import { PageHeader } from '@/components/layout/AppLayout';
import Table from '@/components/ui/Table';
import Pagination from '@/components/ui/Pagination';
import DatePicker from '@/components/ui/Calendar';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { useToast } from '@/components/ui/Toast';
import { exportCsv } from '@/lib/csv';
import styles from './patients.module.css';

const LIMIT = 8;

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

export default function PatientsPage() {
  const { resolved } = useTheme();
  const [patients, setPatients] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const [q, setQ] = useState('');
  const debouncedQ = useDebouncedValue(q, 400);
  const [condition, setCondition] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [doctors, setDoctors] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [checked, setChecked] = useState([]);
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    api
      .get('/doctors', { query: { limit: 100 } })
      .then((data) => {
        if (!cancelled) setDoctors(data.data || []);
      })
      .catch(() => {
        if (!cancelled) setDoctors([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get('/patients', {
        query: {
          q: debouncedQ,
          condition,
          doctorId,
          startDate,
          endDate,
          page,
          limit: LIMIT,
        },
      });
      setPatients(data.data || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.message || 'Failed to load patients');
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, condition, doctorId, startDate, endDate, page]);

  useEffect(() => {
    load();
  }, [load]);

  const totalPages = Math.max(Math.ceil(total / LIMIT), 1);

  const resetFilters = () => {
    setQ('');
    setCondition('');
    setDoctorId('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const handleDelete = useCallback(async (id) => {
    if (!window.confirm('Delete this patient? This cannot be undone.')) return;
    setError('');
    try {
      await api.del(`/patients/${id}`);
      toast.success('Patient deleted');
      if (patients.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await load();
      }
    } catch (err) {
      setError(err.message || 'Failed to delete patient');
      toast.error(err.message || 'Failed to delete patient');
    }
  }, [patients.length, page, load, toast]);

  const toggleOne = (id) => {
    setChecked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAll = (rows, next) => {
    const ids = rows.map((r) => r._id);
    setChecked((prev) => (next ? Array.from(new Set([...prev, ...ids])) : prev.filter((id) => !ids.includes(id))));
  };

  const exportSelected = () => {
    const rows = patients.filter((p) => checked.includes(p._id));
    exportCsv(
      'patients.csv',
      [
        { header: 'Name', value: (r) => r.name },
        { header: 'Condition', value: (r) => r.condition },
        { header: 'Age', value: (r) => r.age },
        { header: 'Doctor', value: (r) => (r.doctorId ? r.doctorId.name : '') },
      ],
      rows
    );
    toast.success(`Exported ${rows.length} patient${rows.length === 1 ? '' : 's'}`);
  };

  const columns = useMemo(
    () => [
      {
        key: 'name',
        header: 'Name',
        render: (row) => <span className={styles.nameCell}>{row.name}</span>,
      },
      {
        key: 'condition',
        header: 'Condition',
        render: (row) => <span className={styles.badge}>{row.condition}</span>,
      },
      { key: 'age', header: 'Age', render: (row) => (row.age ?? '—') },
      {
        key: 'doctor',
        header: 'Doctor',
        render: (row) =>
          row.doctorId ? (
            <div className={styles.doctorCell}>
              <span className={styles.doctorName}>{row.doctorId.name}</span>
              <span className={styles.doctorMeta}>
                {row.doctorId.specialization} · {row.doctorId.hospital}
              </span>
            </div>
          ) : (
            <span className={styles.muted}>—</span>
          ),
      },
      {
        key: 'actions',
        header: 'Actions',
        render: (row) => (
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.editBtn}
              title="Open patient profile"
              onClick={() => router.push(`/patients/${row._id}`)}
            >
              Edit
            </button>
            <button type="button" className={styles.deleteBtn} onClick={() => handleDelete(row._id)}>
              Delete
            </button>
          </div>
        ),
      },
    ],
    [handleDelete, router]
  );

  return (
    <div className={styles.page}>
      {resolved === 'clinical' && <ClinicalBackdrop />}

      <PageHeader title="Patients" subtitle="Search, filter and manage patients" />

      <div className={styles.summary}>
        <div className={styles.summaryCard}>
          <span className={styles.summaryValue}>{total}</span>
          <span className={styles.summaryLabel}>Total Patients</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryValue}>{patients.length}</span>
          <span className={styles.summaryLabel}>On This Page</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryValue}>{doctors.length}</span>
          <span className={styles.summaryLabel}>Doctors</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryValue}>{totalPages}</span>
          <span className={styles.summaryLabel}>Pages</span>
        </div>
      </div>

      <div className={styles.filterCard}>
        <div className={styles.field}>
          <label className={styles.label}>Search</label>
          <input
            className={styles.input}
            placeholder="Name or condition"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.label}>Condition</label>
          <input
            className={styles.input}
            placeholder="e.g. Diabetes"
            value={condition}
            onChange={(e) => {
              setCondition(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.label}>Doctor</label>
          <select
            className={styles.select}
            value={doctorId}
            onChange={(e) => {
              setDoctorId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All doctors</option>
            {doctors.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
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

      {loading && <LoadingState label="Loading patients…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && patients.length === 0 && (
        <EmptyState title="No patients found" message="Try adjusting your filters." />
      )}
      {!loading && !error && patients.length > 0 && (
        <>
          {checked.length > 0 && (
            <div className={styles.bulkBar}>
              <span>{checked.length} selected</span>
              <span className={styles.spacer} />
              <button type="button" className={styles.bulkExport} onClick={exportSelected}>
                Export CSV
              </button>
            </div>
          )}
          <Table
            columns={columns}
            data={patients}
            rowKey={(r) => r._id}
            selectable
            selected={checked}
            onToggle={toggleOne}
            onToggleAll={toggleAll}
            mobileRender={(row, { selected: isSel, onToggle }) => (
              <div key={row._id} className={`${styles.mCard} ${isSel ? styles.sel : ''}`}>
                <input
                  type="checkbox"
                  checked={isSel}
                  onChange={() => onToggle(row._id)}
                  aria-label={`Select ${row.name}`}
                />
                <div className={styles.mBody}>
                  <span className={styles.mName}>{row.name}</span>
                  <span className={styles.badge}>{row.condition}</span>
                  <span className={styles.mMeta}>
                    Age {row.age ?? '—'} · {row.doctorId ? row.doctorId.name : 'No doctor'}
                  </span>
                  <div className={styles.mActions}>
                    <button
                      type="button"
                      className={styles.editBtn}
                      title="Open patient profile"
                      onClick={() => router.push(`/patients/${row._id}`)}
                    >
                      Edit
                    </button>
                    <button type="button" className={styles.deleteBtn} onClick={() => handleDelete(row._id)}>
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )}
          />
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            limit={LIMIT}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}