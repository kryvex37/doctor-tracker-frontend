const CHAT_PREFIX = 'doctor_tracker_chat_';

export function loadThread(doctorId, doctorName) {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CHAT_PREFIX + doctorId);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    /* ignore */
  }
  return [
    {
      id: `welcome-${doctorId}`,
      from: 'doctor',
      text: `Hi, I'm ${doctorName || 'the doctor'}. How can I help you today?`,
      at: new Date().toISOString(),
    },
  ];
}

export function saveThread(doctorId, messages) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CHAT_PREFIX + doctorId, JSON.stringify(messages));
  } catch {
    /* ignore */
  }
}