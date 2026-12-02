'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { useDebouncedValue } from '@/lib/hooks';
import { PageHeader } from '@/components/layout/AppLayout';
import FilterBar from '@/components/ui/FilterBar';
import Table from '@/components/ui/Table';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import DoctorFormModal from '@/components/doctors/DoctorFormModal';
import DoctorPatientsModal from '@/components/doctors/DoctorPatientsModal';

const LIMIT = 8;

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const [q, setQ] = useState('');
  const debouncedQ = useDebouncedValue(q, 400);
  const [specialization, setSpecialization] = useState('');
  const [hospital, setHospital] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected] = useState(null);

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
      setDoctors(data.data || []);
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

  const totalPages = Math.max(Math.ceil(total / LIMIT), 1);

  const resetFilters = () => {
    setQ('');
    setSpecialization('');
    setHospital('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const columns = useMemo(
    () => [
      { key: 'name', header: 'Name' },
      {
        key: 'specialization',
        header: 'Specialization',
        render: (row) => <span className="badge">{row.specialization}</span>,
      },
      { key: 'hospital', header: 'Hospital' },
      { key: 'phone', header: 'Phone' },
      { key: 'email', header: 'Email' },
      {
        key: 'actions',
        header: 'Actions',
        render: (row) => (
          <div className="rowActions">
            <button
              type="button"
              className="btn btnSecondary btnSm"
              onClick={() => setSelected(row)}
            >
              Patients
            </button>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <>
      <PageHeader
        title="Doctors"
        subtitle="Search, filter and manage doctors"
        action={
          <button type="button" className="btn btnPrimary" onClick={() => setShowCreate(true)}>
            + Add Doctor
          </button>
        }
      />

      <FilterBar onReset={resetFilters}>
        <div className="filterField" style={{ flexGrow: 2 }}>
          <label>Search</label>
          <input
            className="input"
            placeholder="Name, specialization, hospital, email"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="filterField">
          <label>Specialization</label>
          <input
            className="input"
            placeholder="e.g. Cardiology"
            value={specialization}
            onChange={(e) => {
              setSpecialization(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="filterField">
          <label>Hospital</label>
          <input
            className="input"
            placeholder="e.g. City Care"
            value={hospital}
            onChange={(e) => {
              setHospital(e.target.value);
              setPage(1);
            }}
          />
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
          <Table columns={columns} data={doctors} rowKey={(r) => r._id} />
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
        }}
      />

      <DoctorPatientsModal
        open={Boolean(selected)}
        doctor={selected}
        onClose={() => setSelected(null)}
      />
    </>
  );
}