'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Modal from '@/components/ui/Modal';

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
          <button type="button" className="btn btnSecondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="patient-form" className="btn btnPrimary" disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </>
      }
    >
      <form id="patient-form" onSubmit={submit}>
        {error && <div className="formError">{error}</div>}
        <div className="formGrid">
          <div className="formField">
            <label htmlFor="pe-name">Name</label>
            <input id="pe-name" className="input" value={form.name} onChange={update('name')} required />
          </div>
          <div className="formField">
            <label htmlFor="pe-condition">Condition</label>
            <input id="pe-condition" className="input" value={form.condition} onChange={update('condition')} required />
          </div>
          <div className="formField">
            <label htmlFor="pe-age">Age</label>
            <input
              id="pe-age"
              type="number"
              min="0"
              className="input"
              value={form.age}
              onChange={update('age')}
            />
          </div>
          <div className="formField">
            <label htmlFor="pe-doctor">Doctor</label>
            <select id="pe-doctor" className="select" value={form.doctorId} onChange={update('doctorId')} required>
              <option value="">Select a doctor</option>
              {doctors.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} — {d.specialization}
                </option>
              ))}
            </select>
          </div>
          <div className="formField formFieldFull">
            <label htmlFor="pe-notes">Notes</label>
            <input id="pe-notes" className="input" value={form.notes} onChange={update('notes')} />
          </div>
        </div>
      </form>
    </Modal>
  );
}