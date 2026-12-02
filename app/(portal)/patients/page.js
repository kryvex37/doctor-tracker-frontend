'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { useDebouncedValue } from '@/lib/hooks';
import { PageHeader } from '@/components/layout/AppLayout';
import FilterBar from '@/components/ui/FilterBar';
import Table from '@/components/ui/Table';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import PatientFormModal from '@/components/patients/PatientFormModal';

const LIMIT = 8;

export default function PatientsPage() {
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

  const [editing, setEditing] = useState(null);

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
      if (patients.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await load();
      }
    } catch (err) {
      setError(err.message || 'Failed to delete patient');
    }
  }, [patients.length, page, load]);

  const columns = useMemo(
    () => [
      { key: 'name', header: 'Name' },
      {
        key: 'condition',
        header: 'Condition',
        render: (row) => <span className="badge">{row.condition}</span>,
      },
      { key: 'age', header: 'Age', render: (row) => (row.age ?? '—') },
      {
        key: 'doctor',
        header: 'Doctor',
        render: (row) =>
          row.doctorId ? (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span>{row.doctorId.name}</span>
              <span className="muted" style={{ fontSize: 12 }}>
                {row.doctorId.specialization} · {row.doctorId.hospital}
              </span>
            </div>
          ) : (
            <span className="muted">—</span>
          ),
      },
      {
        key: 'actions',
        header: 'Actions',
        render: (row) => (
          <div className="rowActions">
            <button type="button" className="btn btnSecondary btnSm" onClick={() => setEditing(row)}>
              Edit
            </button>
            <button type="button" className="btn btnGhostDanger btnSm" onClick={() => handleDelete(row._id)}>
              Delete
            </button>
          </div>
        ),
      },
    ],
    [handleDelete]
  );

  return (
    <>
      <PageHeader title="Patients" subtitle="Search, filter and manage patients" />

      <FilterBar onReset={resetFilters}>
        <div className="filterField" style={{ flexGrow: 2 }}>
          <label>Search</label>
          <input
            className="input"
            placeholder="Name or condition"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="filterField">
          <label>Condition</label>
          <input
            className="input"
            placeholder="e.g. Diabetes"
            value={condition}
            onChange={(e) => {
              setCondition(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="filterField">
          <label>Doctor</label>
          <select
            className="select"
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
        <div className="filterField">
          <label>Start date</label>
          <input
            type="date"
            className="input"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="filterField">
          <label>End date</label>
          <input
            type="date"
            className="input"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </FilterBar>

      {loading && <LoadingState label="Loading patients…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && patients.length === 0 && (
        <EmptyState title="No patients found" message="Try adjusting your filters." />
      )}
      {!loading && !error && patients.length > 0 && (
        <>
          <Table columns={columns} data={patients} rowKey={(r) => r._id} />
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            limit={LIMIT}
            onPageChange={setPage}
          />
        </>
      )}

      <PatientFormModal
        open={Boolean(editing)}
        patient={editing}
        doctors={doctors}
        onClose={() => setEditing(null)}
        onSaved={load}
      />
    </>
  );
}