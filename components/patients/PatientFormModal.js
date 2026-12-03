'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Modal from '@/components/ui/Modal';
import styles from '@/components/ui/ui.module.css';

export default function PatientFormModal({ open, patient, doctors, onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', condition: '', age: '', notes: '', doctorId: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && patient) {
      setForm({
        name: patient.name || '',
        condition: patient.condition || '',
        age: patient.age ?? '',
        notes: patient.notes || '',
        doctorId: patient.doctorId?._id || patient.doctorId || '',
      });
      setError('');
    }
  }, [open, patient]);

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!patient) return;
    setError('');
    setSaving(true);
    try {
      await api.patch(`/patients/${patient._id}`, {
        name: form.name,
        condition: form.condition,
        age: form.age === '' ? undefined : Number(form.age),
        notes: form.notes,
        doctorId: form.doctorId || undefined,
      });
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update patient');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Edit Patient"
      onClose={onClose}
      footer={
        <>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="patient-form" className={`${styles.btn} ${styles.btnPrimary}`} disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </>
      }
    >
      <form id="patient-form" onSubmit={submit}>
        {error && <div className={styles.formError}>{error}</div>}
        <div className={styles.formGrid}>
          <div className={styles.formField}>
            <label htmlFor="pe-name">Name</label>
            <input id="pe-name" className={styles.input} value={form.name} onChange={update('name')} required />
          </div>
          <div className={styles.formField}>
            <label htmlFor="pe-condition">Condition</label>
            <input id="pe-condition" className={styles.input} value={form.condition} onChange={update('condition')} required />
          </div>
          <div className={styles.formField}>
            <label htmlFor="pe-age">Age</label>
            <input
              id="pe-age"
              type="number"
              min="0"
              className={styles.input}
              value={form.age}
              onChange={update('age')}
            />
          </div>
          <div className={styles.formField}>
            <label htmlFor="pe-doctor">Doctor</label>
            <select id="pe-doctor" className={styles.select} value={form.doctorId} onChange={update('doctorId')} required>
              <option value="">Select a doctor</option>
              {doctors.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} — {d.specialization}
                </option>
              ))}
            </select>
          </div>
          <div className={`${styles.formField} ${styles.formFieldFull}`}>
            <label htmlFor="pe-notes">Notes</label>
            <input id="pe-notes" className={styles.input} value={form.notes} onChange={update('notes')} />
          </div>
        </div>
      </form>
    </Modal>
  );
}