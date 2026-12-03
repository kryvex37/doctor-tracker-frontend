'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Modal from '@/components/ui/Modal';
import SpecializationCombobox from './SpecializationCombobox';
import styles from '@/components/ui/ui.module.css';

const EMPTY = { name: '', specialization: '', hospital: '', phone: '', email: '', surgeriesCount: 0, previousWorkHistory: [] };
const EMPTY_ENTRY = { organization: '', role: '', period: '', notes: '' };

export default function DoctorFormModal({ open, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(EMPTY);
      setError('');
    }
  }, [open]);

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const addEntry = () =>
    setForm((prev) => ({ ...prev, previousWorkHistory: [...prev.previousWorkHistory, { ...EMPTY_ENTRY }] }));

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

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/doctors', form);
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create doctor');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Add Doctor"
      onClose={onClose}
      footer={
        <>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="doctor-form" className={`${styles.btn} ${styles.btnPrimary}`} disabled={saving}>
            {saving ? 'Saving…' : 'Create'}
          </button>
        </>
      }
    >
      <form id="doctor-form" onSubmit={submit}>
        {error && <div className={styles.formError}>{error}</div>}
        <div className={styles.formGrid}>
          <div className={styles.formField}>
            <label htmlFor="d-name">Name</label>
            <input id="d-name" className={styles.input} value={form.name} onChange={update('name')} required />
          </div>
          <div className={styles.formField}>
            <label htmlFor="d-spec">Specialization</label>
            <SpecializationCombobox
              value={form.specialization}
              onChange={(v) => setForm((prev) => ({ ...prev, specialization: v }))}
            />
          </div>
          <div className={styles.formField}>
            <label htmlFor="d-hospital">Hospital</label>
            <input id="d-hospital" className={styles.input} value={form.hospital} onChange={update('hospital')} required />
          </div>
          <div className={styles.formField}>
            <label htmlFor="d-phone">Phone</label>
            <input id="d-phone" className={styles.input} value={form.phone} onChange={update('phone')} required />
          </div>
          <div className={`${styles.formField} ${styles.formFieldFull}`}>
            <label htmlFor="d-email">Email</label>
            <input id="d-email" type="email" className={styles.input} value={form.email} onChange={update('email')} required />
          </div>
          <div className={styles.formField}>
            <label htmlFor="d-surgeries">Surgeries Done</label>
            <input
              id="d-surgeries"
              type="number"
              min="0"
              className={styles.input}
              value={form.surgeriesCount}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, surgeriesCount: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value) || 0) }))
              }
            />
          </div>
          <div className={`${styles.formField} ${styles.formFieldFull}`}>
            <span className={styles.sectionTitle}>Previous Working Details</span>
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
                  <button type="button" className={`${styles.btn} ${styles.btnDanger}`} onClick={() => removeEntry(i)}>
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={addEntry}>
              + Add previous workplace
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}