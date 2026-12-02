'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Modal from '@/components/ui/Modal';

const EMPTY = { name: '', specialization: '', hospital: '', phone: '', email: '' };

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
          <button type="button" className="btn btnSecondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="doctor-form" className="btn btnPrimary" disabled={saving}>
            {saving ? 'Saving…' : 'Create'}
          </button>
        </>
      }
    >
      <form id="doctor-form" onSubmit={submit}>
        {error && <div className="formError">{error}</div>}
        <div className="formGrid">
          <div className="formField">
            <label htmlFor="d-name">Name</label>
            <input id="d-name" className="input" value={form.name} onChange={update('name')} required />
          </div>
          <div className="formField">
            <label htmlFor="d-spec">Specialization</label>
            <input id="d-spec" className="input" value={form.specialization} onChange={update('specialization')} required />
          </div>
          <div className="formField">
            <label htmlFor="d-hospital">Hospital</label>
            <input id="d-hospital" className="input" value={form.hospital} onChange={update('hospital')} required />
          </div>
          <div className="formField">
            <label htmlFor="d-phone">Phone</label>
            <input id="d-phone" className="input" value={form.phone} onChange={update('phone')} required />
          </div>
          <div className="formField formFieldFull">
            <label htmlFor="d-email">Email</label>
            <input id="d-email" type="email" className="input" value={form.email} onChange={update('email')} required />
          </div>
        </div>
      </form>
    </Modal>
  );
}