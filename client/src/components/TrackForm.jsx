import { useState } from 'react';
import { api } from '../api.js';
import { PUBLIC_MESSAGES } from '../constants.js';
import Field from './Field.jsx';

export default function TrackForm() {
  const [trackingId, setTrackingId] = useState('');
  const [result, setResult] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    const id = trackingId.trim();
    if (!id) return setResult('Enter a tracking ID.');
    setResult('Looking up...');
    try {
      const { report } = await api('GET', `/reports/${encodeURIComponent(id)}`);
      setResult(`${report.trackingId} (${report.category}): ${report.status}. ${PUBLIC_MESSAGES[report.status]}`);
    } catch (err) {
      setResult(err.message);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} noValidate>
        <Field label="Tracking ID">
          {(props) => (
            <input {...props} type="text" value={trackingId} onChange={(e) => setTrackingId(e.target.value)}
              required maxLength={20} placeholder="e.g. CSR-1001" autoComplete="off" />
          )}
        </Field>
        <button type="submit" className="btn secondary">Check status</button>
      </form>
      <p className="result" role="status">{result}</p>
    </>
  );
}
