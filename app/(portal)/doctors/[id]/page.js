'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useTheme } from '@/context/ThemeContext';
import { PageHeader } from '@/components/layout/AppLayout';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { useToast } from '@/components/ui/Toast';
import SpecializationCombobox from '@/components/doctors/SpecializationCombobox';
import styles from './doctorProfile.module.css';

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

const STATUS_OPTIONS = [
  { value: 'unverified', label: 'Unverified' },
  { value: 'pending', label: 'Pending review' },
  { value: 'verified', label: 'Verified' },
];

export default function DoctorProfilePage() {
  const params = useParams();
  const id = params?.id;
  const { resolved } = useTheme();
  const toast = useToast();

  const [doctor, setDoctor] = useState(null);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('profile');

  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const list = await api.get('/doctors', { query: { limit: 100 } });
      const found = (list.data || []).find((d) => d._id === id);
      if (!found) {
        setError('Doctor not found');
        return;
      }
      setDoctor(found);
      setForm({
        name: found.name || '',
        specialization: found.specialization || '',
        hospital: found.hospital || '',
        phone: found.phone || '',
        email: found.email || '',
        verificationStatus: found.verificationStatus || 'unverified',
        licenseNumber: found.licenseNumber || '',
        verificationNotes: found.verificationNotes || '',
        surgeriesCount: found.surgeriesCount ?? 0,
        previousWorkHistory: Array.isArray(found.previousWorkHistory)
          ? found.previousWorkHistory.map((e) => ({
              organization: e.organization || '',
              role: e.role || '',
              period: e.period || '',
              notes: e.notes || '',
            }))
          : [],
        previousWorkSummary: found.previousWorkSummary || '',
      });

      try {
        const assigned = await api.get(`/doctors/${id}/patients`, { query: { limit: 100 } });
        setPatients(assigned.data || []);
      } catch {
        setPatients([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load doctor');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const addEntry = () =>
    setForm((prev) => ({
      ...prev,
      previousWorkHistory: [
        ...prev.previousWorkHistory,
        { organization: '', role: '', period: '', notes: '' },
      ],
    }));

  const updateEntry = (i, key) => (e) =>
    setForm((prev) => ({
      ...prev,
      previousWorkHistory: prev.previousWorkHistory.map((entry, idx) =>
        idx === i ? { ...entry, [key]: e.target.value } : entry
      ),
    }));

  const removeEntry = (i) =>
    setForm((prev) => ({
      ...prev,
      previousWorkHistory: prev.previousWorkHistory.filter((_, idx) => idx !== i),
    }));

  const saveBackground = async (e) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const updated = await api.patch(`/doctors/${id}`, {
        surgeriesCount: Number(form.surgeriesCount) || 0,
        previousWorkHistory: form.previousWorkHistory,
        previousWorkSummary: form.previousWorkSummary,
      });
      setDoctor((prev) => ({ ...prev, ...updated }));
      toast.success('Surgical & career background saved');
    } catch (err) {
      toast.error(err.message || 'Failed to save background');
    } finally {
      setSaving(false);
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const updated = await api.patch(`/doctors/${id}`, {
        name: form.name,
        specialization: form.specialization,
        hospital: form.hospital,
        phone: form.phone,
        email: form.email,
      });
      setDoctor((prev) => ({ ...prev, ...updated }));
      toast.success('Doctor profile updated');
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const saveVerification = async (e) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const updated = await api.patch(`/doctors/${id}`, {
        verificationStatus: form.verificationStatus,
        licenseNumber: form.licenseNumber,
        verificationNotes: form.verificationNotes,
      });
      setDoctor((prev) => ({ ...prev, ...updated }));
      setForm((prev) => ({ ...prev, verificationStatus: updated.verificationStatus }));
      toast.success('Verification details saved');
    } catch (err) {
      toast.error(err.message || 'Failed to save verification');
    } finally {
      setSaving(false);
    }
  };

  const quickVerify = async () => {
    if (!form) return;
    const next = form.verificationStatus === 'verified' ? 'unverified' : 'verified';
    setVerifying(true);
    try {
      const updated = await api.patch(`/doctors/${id}`, { verificationStatus: next });
      setDoctor((prev) => ({ ...prev, ...updated }));
      setForm((prev) => ({ ...prev, verificationStatus: updated.verificationStatus }));
      toast.success(next === 'verified' ? 'Doctor marked as verified' : 'Verification removed');
    } catch (err) {
      toast.error(err.message || 'Failed to update verification');
    } finally {
      setVerifying(false);
    }
  };

  if (loading) return <LoadingState label="Loading doctor…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!doctor || !form) return <EmptyState title="Doctor not found" message="This doctor may have been removed." />;

  const status = doctor.verificationStatus || 'unverified';
  const statusClass =
    status === 'verified' ? styles.vVerified : status === 'pending' ? styles.vPending : styles.vUnverified;
  const created = doctor.createdAt
    ? new Date(doctor.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '—';

  return (
    <div className={styles.page}>
      {resolved === 'clinical' && <ClinicalBackdrop />}

      <Link href="/doctors" className={styles.backBtn}>
        ← Back to Doctors
      </Link>

      <PageHeader title={doctor.name} subtitle="Doctor profile, verification & assigned patients" />

      <div className={styles.summaryCard}>
        <div className={styles.summaryMain}>
          <span className={styles.avatar}>{(doctor.name || 'U').charAt(0).toUpperCase()}</span>
          <div>
            <div className={styles.nameRow}>
              <span className={styles.doctorName}>{doctor.name}</span>
              <span className={`${styles.vBadge} ${statusClass}`}>{status}</span>
            </div>
            <span className={styles.meta}>
              {doctor.specialization} · {doctor.hospital}
            </span>
          </div>
        </div>
        <div className={styles.summarySide}>
          <span className={styles.meta}>Registered {created}</span>
          <span className={styles.meta}>{patients.length} assigned patient{patients.length === 1 ? '' : 's'}</span>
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
          Profile
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'verification'}
          className={`${styles.tab} ${tab === 'verification' ? styles.tabActive : ''}`}
          onClick={() => setTab('verification')}
        >
          Verification
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'patients'}
          className={`${styles.tab} ${tab === 'patients' ? styles.tabActive : ''}`}
          onClick={() => setTab('patients')}
        >
          Assigned Patients ({patients.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'background'}
          className={`${styles.tab} ${tab === 'background' ? styles.tabActive : ''}`}
          onClick={() => setTab('background')}
        >
          Surgical &amp; Career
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
                <span className={styles.label}>Specialization</span>
                <SpecializationCombobox
                  value={form.specialization}
                  onChange={(v) => setForm((prev) => ({ ...prev, specialization: v }))}
                />
              </label>
              <label className={styles.field}>
                <span className={styles.label}>Hospital</span>
                <input className={styles.input} value={form.hospital} onChange={update('hospital')} required />
              </label>
              <label className={styles.field}>
                <span className={styles.label}>Phone</span>
                <input className={styles.input} value={form.phone} onChange={update('phone')} required />
              </label>
              <label className={styles.field}>
                <span className={styles.label}>Email</span>
                <input className={styles.input} type="email" value={form.email} onChange={update('email')} required />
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

      {tab === 'verification' && (
        <div className={styles.card}>
          <div className={styles.verifyBar}>
            <div>
              <span className={styles.label}>Current status</span>
              <div className={styles.nameRow}>
                <span className={`${styles.vBadge} ${statusClass}`}>{status}</span>
                {doctor.verifiedAt && (
                  <span className={styles.meta}>
                    Verified {new Date(doctor.verifiedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              className={status === 'verified' ? styles.unverifyBtn : styles.verifyBtn}
              onClick={quickVerify}
              disabled={verifying}
            >
              {verifying ? 'Updating…' : status === 'verified' ? 'Remove verification' : 'Quick verify'}
            </button>
          </div>

          <form className={styles.form} onSubmit={saveVerification}>
            <div className={styles.grid}>
              <label className={styles.field}>
                <span className={styles.label}>Verification status</span>
                <select className={styles.select} value={form.verificationStatus} onChange={update('verificationStatus')}>
                  {STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className={styles.field}>
                <span className={styles.label}>License number</span>
                <input className={styles.input} value={form.licenseNumber} onChange={update('licenseNumber')} />
              </label>
              <label className={`${styles.field} ${styles.full}`}>
                <span className={styles.label}>Verification notes</span>
                <input className={styles.input} value={form.verificationNotes} onChange={update('verificationNotes')} />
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

      {tab === 'background' && (
        <div className={styles.card}>
          <form className={styles.form} onSubmit={saveBackground}>
            <div className={styles.grid}>
              <label className={styles.field}>
                <span className={styles.label}>Surgeries Done</span>
                <input
                  className={styles.input}
                  type="number"
                  min="0"
                  value={form.surgeriesCount}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      surgeriesCount: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                />
              </label>
              <label className={`${styles.field} ${styles.full}`}>
                <span className={styles.label}>Previous Working Summary</span>
                <input
                  className={styles.input}
                  value={form.previousWorkSummary}
                  onChange={update('previousWorkSummary')}
                  placeholder="Short summary of prior experience"
                />
              </label>
            </div>

            <div className={styles.workList}>
              {form.previousWorkHistory.length === 0 && (
                <p className={styles.workEmpty}>No previous workplace records added.</p>
              )}
              {form.previousWorkHistory.map((entry, i) => (
                <div key={i} className={styles.workItem}>
                  <div className={styles.workGrid}>
                    <input
                      className={styles.input}
                      placeholder="Hospital / Clinic Name"
                      value={entry.organization}
                      onChange={updateEntry(i, 'organization')}
                    />
                    <input
                      className={styles.input}
                      placeholder="Role / Designation"
                      value={entry.role}
                      onChange={updateEntry(i, 'role')}
                    />
                    <input
                      className={styles.input}
                      placeholder="Duration / Period"
                      value={entry.period}
                      onChange={updateEntry(i, 'period')}
                    />
                    <input
                      className={styles.input}
                      placeholder="Notes"
                      value={entry.notes}
                      onChange={updateEntry(i, 'notes')}
                    />
                  </div>
                  <button type="button" className={styles.removeBtn} onClick={() => removeEntry(i)}>
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className={styles.formActions} style={{ justifyContent: 'space-between' }}>
              <button type="button" className={styles.addEntryBtn} onClick={addEntry}>
                + Add previous workplace
              </button>
              <button type="submit" className={styles.saveBtn} disabled={saving}>
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'patients' && (
        <div className={styles.card}>
          {patients.length === 0 ? (
            <EmptyState title="No assigned patients" message="Patients assigned to this doctor will appear here." />
          ) : (
            <div className={styles.patientList}>
              {patients.map((p) => {
                const reg = p.createdAt
                  ? new Date(p.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                  : '—';
                return (
                  <div key={p._id} className={styles.patientItem}>
                    <div className={styles.patientMain}>
                      <Link href={`/patients/${p._id}`} className={styles.patientName} aria-label={`Open profile for ${p.name}`}>
                        {p.name}
                      </Link>
                      <span className={styles.patientMeta}>
                        {p.condition || 'No condition'} · Age {p.age ?? '—'} · Registered {reg}
                      </span>
                    </div>
                    <Link href={`/patients/${p._id}`} className={styles.viewBtn}>
                      View
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}