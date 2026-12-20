import { useState } from 'react';
import { api } from '../api.js';
import { TRANSITIONS } from '../constants.js';
import { formatDateTime } from '../dates.js';
import Field from './Field.jsx';

// Status menu, notes and the "add a note" form on a staff report card.
export default function StaffControls({ report, onChanged }) {
  const { trackingId, status, notes } = report;
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState('');
  const [statusError, setStatusError] = useState('');
  const [busy, setBusy] = useState(false);

  async function changeStatus(event) {
    setStatusError('');
    setBusy(true);
    try {
      await api('PATCH', `/reports/${trackingId}/status`, { status: event.target.value });
    } catch (err) {
      setStatusError(err.message);
    }
    await onChanged();
    setBusy(false);
  }

  async function addNote(event) {
    event.preventDefault();
    if (note.trim().length < 3) return setNoteError('Write a note of at least 3 characters.');
    setNoteError('');
    setBusy(true);
    try {
      await api('POST', `/reports/${trackingId}/notes`, { note });
      setNote('');
      await onChanged();
    } catch (err) {
      setNoteError(err.message);
    }
    setBusy(false);
  }

  return (
    <>
      <div className="status-row">
        <label htmlFor={`status-${trackingId}`}>Status</label>
        <select id={`status-${trackingId}`} value={status} onChange={changeStatus} disabled={busy}>
          {[status, ...TRANSITIONS[status]].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {statusError && <p className="error" role="alert">{statusError}</p>}

      <h4>Staff notes</h4>
      {notes.length === 0 ? <p className="hint">No notes yet.</p> : (
        <ul className="notes">
          {notes.map((n) => <li key={n.at + n.text}>{n.text} ({n.by}, {formatDateTime(n.at)})</li>)}
        </ul>
      )}
      <form className="note-form" onSubmit={addNote} noValidate>
        <Field label="Add a note" error={noteError}>
          {(props) => (
            <input {...props} type="text" value={note} maxLength={200} required
              onChange={(e) => { setNote(e.target.value); setNoteError(''); }} />
          )}
        </Field>
        <button type="submit" className="btn secondary small" disabled={busy}>Save note</button>
      </form>
    </>
  );
}
