'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { useDebouncedValue } from '@/lib/hooks';
import Modal from '@/components/ui/Modal';
import Table from '@/components/ui/Table';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { useToast } from '@/components/ui/Toast';
import styles from '@/components/ui/ui.module.css';

const LIMIT = 5;
const EMPTY_PATIENT = { name: '', condition: '', age: '', notes: '' };

export default function DoctorPatientsModal({ open, doctor, onClose }) {
  const toast = useToast();
  const [patients, setPatients] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const debouncedQ = useDebouncedValue(q, 400);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [showAdd, setShowAdd] = useState(false);
  const [patient, setPatient] = useState(EMPTY_PATIENT);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const doctorId = doctor?._id;

  const load = useCallback(async () => {
    if (!doctorId) return;
    setLoading(true);
    setError('');
    try {
      const data = await api.get(`/doctors/${doctorId}/patients`, {
        query: { q: debouncedQ, page, limit: LIMIT },
      });
      setPatients(data.data || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.message || 'Failed to load patients');
    } finally {
      setLoading(false);
    }
  }, [doctorId, debouncedQ, page]);

  useEffect(() => {
    if (open) {
      setPage(1);
      setQ('');
      setShowAdd(false);
      setPatient(EMPTY_PATIENT);
      setFormError('');
    }
  }, [open, doctorId]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const totalPages = Math.max(Math.ceil(total / LIMIT), 1);

  const handlePage = (next) => {
    if (next >= 1 && next <= totalPages) setPage(next);
  };

  const addPatient = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await api.post(`/doctors/${doctorId}/patients`, {
        name: patient.name,
        condition: patient.condition,
        age: patient.age === '' ? undefined : Number(patient.age),
        notes: patient.notes,
      });
      setPatient(EMPTY_PATIENT);
      setShowAdd(false);
      setPage(1);
      await load();
      toast.success('Patient added');
    } catch (err) {
      setFormError(err.message || 'Failed to add patient');
      toast.error(err.message || 'Failed to add patient');
    } finally {
      setSaving(false);
    }
  };

  const removePatient = useCallback(async (patientId) => {
    if (!window.confirm('Remove this patient from this doctor?')) return;
    setError('');
    try {
      await api.del(`/doctors/${doctorId}/patients/${patientId}`);
      toast.success('Patient removed');
      if (patients.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await load();
      }
    } catch (err) {
      setError(err.message || 'Failed to remove patient');
      toast.error(err.message || 'Failed to remove patient');
    }
  }, [doctorId, patients.length, page, load, toast]);

  const columns = useMemo(
    () => [
      { key: 'name', header: 'Name' },
      { key: 'condition', header: 'Condition' },
      { key: 'age', header: 'Age', render: (row) => (row.age ?? '—') },
      {
        key: 'actions',
        header: 'Actions',
        render: (row) => (
          <button
            type="button"
            className={`${styles.btn} ${styles.btnGhostDanger} ${styles.btnSm}`}
            onClick={() => removePatient(row._id)}
          >
            Remove
          </button>
        ),
      },
    ],
    [removePatient]
  );

  return (
    <Modal open={open} title={`Patients — ${doctor?.name || ''}`} onClose={onClose}>
      <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
        <input
          className={styles.input}
          placeholder="Search patients by name or condition"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ flex: 1 }}
        />
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary}`}
          onClick={() => setShowAdd((v) => !v)}
        >
          {showAdd ? 'Cancel' : 'Add patient'}
        </button>
      </div>

      {showAdd && (
        <form onSubmit={addPatient} style={{ marginBottom: 16 }}>
          {formError && <div className={styles.formError}>{formError}</div>}
          <div className={styles.formGrid}>
            <div className={styles.formField}>
              <label htmlFor="p-name">Name</label>
              <input
                id="p-name"
                className={styles.input}
                value={patient.name}
                onChange={(e) => setPatient((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </div>
            <div className={styles.formField}>
              <label htmlFor="p-condition">Condition</label>
              <input
                id="p-condition"
                className={styles.input}
                value={patient.condition}
                onChange={(e) => setPatient((p) => ({ ...p, condition: e.target.value }))}
                required
              />
            </div>
            <div className={styles.formField}>
              <label htmlFor="p-age">Age</label>
              <input
                id="p-age"
                type="number"
                min="0"
                className={styles.input}
                value={patient.age}
                onChange={(e) => setPatient((p) => ({ ...p, age: e.target.value }))}
              />
            </div>
            <div className={styles.formField}>
              <label htmlFor="p-notes">Notes</label>
              <input
                id="p-notes"
                className={styles.input}
                value={patient.notes}
                onChange={(e) => setPatient((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>
          </div>
          <button
            type="submit"
            className={`${styles.btn} ${styles.btnPrimary} ${styles.btnSm}`}
            style={{ marginTop: 12 }}
            disabled={saving}
          >
            {saving ? 'Saving…' : 'Save patient'}
          </button>
        </form>
      )}

      {loading && <LoadingState label="Loading patients…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && patients.length === 0 && (
        <EmptyState title="No patients" message="Add a patient or adjust your search." />
      )}
      {!loading && !error && patients.length > 0 && (
        <>
          <Table columns={columns} data={patients} rowKey={(r) => r._id} />
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            limit={LIMIT}
            onPageChange={handlePage}
          />
        </>
      )}
    </Modal>
  );
}