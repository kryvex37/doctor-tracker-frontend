'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useTheme } from '@/context/ThemeContext';
import { PageHeader } from '@/components/layout/AppLayout';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { useToast } from '@/components/ui/Toast';
import styles from './patientProfile.module.css';

const EMPTY_RX = { medication: '', dosage: '', frequency: '', duration: '', notes: '' };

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

export default function PatientProfilePage() {
  const params = useParams();
  const id = params?.id;
  const { resolved } = useTheme();
  const toast = useToast();

  const [patient, setPatient] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('profile');

  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const [rx, setRx] = useState(EMPTY_RX);
  const [rxSaving, setRxSaving] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const data = await api.get(`/patients/${id}`);
      setPatient(data);
      setForm({
        name: data.name || '',
        age: data.age ?? '',
        condition: data.condition || '',
        doctorId: data.doctorId?._id || data.doctorId || '',
        notes: data.notes || '',
      });
    } catch (err) {
      setError(err.message || 'Failed to load patient');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    api
      .get('/doctors', { query: { limit: 100 } })
      .then((data) => setDoctors(data.data || []))
      .catch(() => setDoctors([]));
  }, []);

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const saveProfile = async (e) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const updated = await api.patch(`/patients/${id}`, {
        name: form.name,
        condition: form.condition,
        age: form.age === '' ? undefined : Number(form.age),
        notes: form.notes,
        doctorId: form.doctorId || undefined,
      });
      setPatient((prev) => ({ ...prev, ...updated }));
      toast.success('Patient profile updated');
    } catch (err) {
      toast.error(err.message || 'Failed to update patient');
    } finally {
      setSaving(false);
    }
  };

  const addRx = async (e) => {
    e.preventDefault();
    if (!rx.medication.trim()) {
      toast.error('Medication is required');
      return;
    }
    setRxSaving(true);
    try {
      const created = await api.post(`/patients/${id}/prescriptions`, rx);
      setPatient((prev) => ({ ...prev, prescriptions: [...(prev.prescriptions || []), created] }));
      setRx(EMPTY_RX);
      toast.success('Prescription added');
    } catch (err) {
      toast.error(err.message || 'Failed to add prescription');
    } finally {
      setRxSaving(false);
    }
  };

  const removeRx = async (prescriptionId) => {
    if (!window.confirm('Delete this prescription?')) return;
    try {
      await api.del(`/patients/${id}/prescriptions/${prescriptionId}`);
      setPatient((prev) => ({
        ...prev,
        prescriptions: (prev.prescriptions || []).filter((p) => p._id !== prescriptionId),
      }));
      toast.success('Prescription removed');
    } catch (err) {
      toast.error(err.message || 'Failed to remove prescription');
    }
  };

  if (loading) return <LoadingState label="Loading patient…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!patient) return <EmptyState title="Patient not found" message="This patient may have been removed." />;

  const doctor = patient.doctorId;
  const created = patient.createdAt
    ? new Date(patient.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '—';

  return (
    <div className={styles.page}>
      {resolved === 'clinical' && <ClinicalBackdrop />}

      <Link href="/patients" className={styles.backBtn}>
        ← Back to Patients
      </Link>

      <PageHeader title={patient.name} subtitle="Patient profile & prescriptions" />

      <div className={styles.summaryCard}>
        <div className={styles.summaryMain}>
          <span className={styles.avatar}>{(patient.name || 'U').charAt(0).toUpperCase()}</span>
          <div>
            <div className={styles.nameRow}>
              <span className={styles.patientName}>{patient.name}</span>
              <span className={styles.badge}>{patient.condition}</span>
            </div>
            <span className={styles.meta}>
              Age {patient.age ?? '—'} · Registered {created}
            </span>
          </div>
        </div>
        <div className={styles.doctorBox}>
          {doctor ? (
            <>
              <span className={styles.doctorName}>{doctor.name}</span>
              <span className={styles.doctorMeta}>
                {doctor.specialization} · {doctor.hospital}
              </span>
            </>
          ) : (
            <span className={styles.meta}>No assigned doctor</span>
          )}
        </div>
      </div>

      <div className={styles.tabs} role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'profile'}
          className={`${styles.tab} ${tab === 'profile' ? styles.tabActive : ''}`}
          onClick={() => setTab('profile')}
        >
          About & Profile
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'prescriptions'}
          className={`${styles.tab} ${tab === 'prescriptions' ? styles.tabActive : ''}`}
          onClick={() => setTab('prescriptions')}
        >
          Prescriptions ({patient.prescriptions?.length || 0})
        </button>
      </div>

      {tab === 'profile' && (
        <div className={styles.card}>
          <form className={styles.form} onSubmit={saveProfile}>
            <div className={styles.grid}>
              <label className={styles.field}>
                <span className={styles.label}>Name</span>
                <input className={styles.input} value={form.name} onChange={update('name')} required />
              </label>
              <label className={styles.field}>
                <span className={styles.label}>Age</span>
                <input className={styles.input} type="number" min="0" value={form.age} onChange={update('age')} />
              </label>
              <label className={styles.field}>
                <span className={styles.label}>Condition</span>
                <input className={styles.input} value={form.condition} onChange={update('condition')} required />
              </label>
              <label className={styles.field}>
                <span className={styles.label}>Assigned doctor</span>
                <select className={styles.select} value={form.doctorId} onChange={update('doctorId')} required>
                  <option value="">Select a doctor</option>
                  {doctors.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} — {d.specialization}
                    </option>
                  ))}
                </select>
              </label>
              <label className={`${styles.field} ${styles.full}`}>
                <span className={styles.label}>Notes</span>
                <input className={styles.input} value={form.notes} onChange={update('notes')} />
              </label>
            </div>
            <div className={styles.formActions}>
              <button type="submit" className={styles.saveBtn} disabled={saving}>
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'prescriptions' && (
        <div className={styles.card}>
          <form className={styles.rxForm} onSubmit={addRx}>
            <div className={styles.grid}>
              <label className={styles.field}>
                <span className={styles.label}>Medication</span>
                <input className={styles.input} value={rx.medication} onChange={(e) => setRx((p) => ({ ...p, medication: e.target.value }))} required />
              </label>
              <label className={styles.field}>
                <span className={styles.label}>Dosage</span>
                <input className={styles.input} value={rx.dosage} onChange={(e) => setRx((p) => ({ ...p, dosage: e.target.value }))} />
              </label>
              <label className={styles.field}>
                <span className={styles.label}>Frequency</span>
                <input className={styles.input} value={rx.frequency} onChange={(e) => setRx((p) => ({ ...p, frequency: e.target.value }))} />
              </label>
              <label className={styles.field}>
                <span className={styles.label}>Duration</span>
                <input className={styles.input} value={rx.duration} onChange={(e) => setRx((p) => ({ ...p, duration: e.target.value }))} />
              </label>
              <label className={`${styles.field} ${styles.full}`}>
                <span className={styles.label}>Notes</span>
                <input className={styles.input} value={rx.notes} onChange={(e) => setRx((p) => ({ ...p, notes: e.target.value }))} />
              </label>
            </div>
            <div className={styles.formActions}>
              <button type="submit" className={styles.saveBtn} disabled={rxSaving}>
                {rxSaving ? 'Adding…' : 'Add Prescription'}
              </button>
            </div>
          </form>

          <div className={styles.rxList}>
            {(patient.prescriptions || []).length === 0 && (
              <EmptyState title="No prescriptions" message="Add a prescription above." />
            )}
            {(patient.prescriptions || []).map((p) => (
              <div key={p._id} className={styles.rxItem}>
                <div className={styles.rxMain}>
                  <span className={styles.rxMed}>{p.medication}</span>
                  <span className={styles.rxMeta}>
                    {[p.dosage, p.frequency, p.duration].filter(Boolean).join(' · ') || 'No dosage details'}
                  </span>
                  {p.notes && <span className={styles.rxNotes}>{p.notes}</span>}
                  <span className={styles.rxDate}>
                    {p.prescribedBy ? `${p.prescribedBy} · ` : ''}
                    {p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''}
                  </span>
                </div>
                <button type="button" className={styles.delBtn} onClick={() => removeRx(p._id)}>
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}