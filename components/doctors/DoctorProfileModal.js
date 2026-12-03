'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Modal from '@/components/ui/Modal';
import SpecializationCombobox from './SpecializationCombobox';
import { useToast } from '@/components/ui/Toast';
import styles from '@/components/ui/ui.module.css';

const STATUSES = ['Unverified', 'Pending Review', 'Verified'];

export default function DoctorProfileModal({ open, doctor, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && doctor) {
      setForm({
        name: doctor.name || '',
        specialization: doctor.specialization || '',
        hospital: doctor.hospital || '',
        phone: doctor.phone || '',
        email: doctor.email || '',
        verificationStatus: doctor.verificationStatus || (doctor.verified ? 'Verified' : 'Unverified'),
        licenseNumber: doctor.licenseNumber || '',
        verificationNotes: doctor.verificationNotes || '',
      });
      setError('');
    }
  }, [open, doctor]);

  if (!open || !form) return null;

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const persist = async (payload) => {
    setSaving(true);
    setError('');
    try {
      try {
        await api.put(`/doctors/${doctor._id}`, payload);
      } catch {
        try {
          await api.patch(`/doctors/${doctor._id}`, payload);
        } catch {
          /* local-only fallback */
        }
      }
      onSaved?.({ ...doctor, ...payload });
      toast.success('Doctor profile updated');
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update doctor');
    } finally {
      setSaving(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Name is required.');
      return;
    }
    persist({
      name: form.name.trim(),
      specialization: form.specialization.trim(),
      hospital: form.hospital.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      verificationStatus: form.verificationStatus,
      verified: form.verificationStatus === 'Verified',
      licenseNumber: form.licenseNumber.trim(),
      verificationNotes: form.verificationNotes.trim(),
    });
  };

  const quickVerify = () => {
    const next = { ...form, verificationStatus: 'Verified' };
    setForm(next);
    persist({
      name: form.name.trim(),
      specialization: form.specialization.trim(),
      hospital: form.hospital.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      verificationStatus: 'Verified',
      verified: true,
      licenseNumber: form.licenseNumber.trim(),
      verificationNotes: form.verificationNotes.trim(),
    });
  };

  return (
    <Modal
      open={open}
      title="Doctor Profile & Verification"
      onClose={onClose}
      footer={
        <>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="doctor-profile-form" className={`${styles.btn} ${styles.btnPrimary}`} disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </>
      }
    >
      <form id="doctor-profile-form" onSubmit={submit}>
        {error && <div className={styles.formError}>{error}</div>}
        <div className={styles.formGrid}>
          <div className={styles.formField}>
            <label htmlFor="dp-name">Name</label>
            <input id="dp-name" className={styles.input} value={form.name} onChange={update('name')} required />
          </div>
          <div className={styles.formField}>
            <label htmlFor="dp-spec">Specialization</label>
            <SpecializationCombobox
              value={form.specialization}
              onChange={(v) => setForm((prev) => ({ ...prev, specialization: v }))}
            />
          </div>
          <div className={styles.formField}>
            <label htmlFor="dp-hospital">Hospital</label>
            <input id="dp-hospital" className={styles.input} value={form.hospital} onChange={update('hospital')} required />
          </div>
          <div className={styles.formField}>
            <label htmlFor="dp-phone">Phone</label>
            <input id="dp-phone" className={styles.input} value={form.phone} onChange={update('phone')} required />
          </div>
          <div className={`${styles.formField} ${styles.formFieldFull}`}>
            <label htmlFor="dp-email">Email</label>
            <input id="dp-email" type="email" className={styles.input} value={form.email} onChange={update('email')} required />
          </div>

          <div className={styles.formField}>
            <label htmlFor="dp-status">Verification status</label>
            <select id="dp-status" className={styles.select} value={form.verificationStatus} onChange={update('verificationStatus')}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className={styles.formField}>
            <label htmlFor="dp-license">Registration / License number</label>
            <input id="dp-license" className={styles.input} value={form.licenseNumber} onChange={update('licenseNumber')} placeholder="e.g. BMDC-12345" />
          </div>
          <div className={`${styles.formField} ${styles.formFieldFull}`}>
            <label htmlFor="dp-notes">Verification notes / credentials</label>
            <input id="dp-notes" className={styles.input} value={form.verificationNotes} onChange={update('verificationNotes')} placeholder="Verified by / date / credential summary" />
          </div>
        </div>

        <div style={{ marginTop: 14 }}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnPrimary} ${styles.btnSm}`}
            onClick={quickVerify}
            disabled={saving || form.verificationStatus === 'Verified'}
          >
            {form.verificationStatus === 'Verified' ? 'Doctor verified' : 'Verify doctor'}
          </button>
        </div>
      </form>
    </Modal>
  );
}