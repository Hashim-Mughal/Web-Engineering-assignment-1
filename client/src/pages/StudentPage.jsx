import { useEffect, useState } from 'react';
import { api } from '../api.js';
import ReportCard from '../components/ReportCard.jsx';
import ReportForm from '../components/ReportForm.jsx';
import StatusMessage from '../components/StatusMessage.jsx';
import TrackForm from '../components/TrackForm.jsx';
import { useNotifications } from '../context/NotificationsContext.jsx';
import { useLoad } from '../hooks/useLoad.js';

export default function StudentPage() {
  const { data, loading, error, reload } = useLoad('/reports');
  const [editing, setEditing] = useState(null);     // the report being edited, or null
  const [formKey, setFormKey] = useState(0);        // a new key gives React a fresh, empty form
  const [message, setMessage] = useState(null);     // { ok, text }

  // A new notification means a status changed, so refresh the list as well
  const newest = useNotifications().data?.notifications[0]?.id;
  useEffect(() => { if (newest) reload(); }, [newest, reload]);

  function showForm(report) {
    setEditing(report);
    setFormKey((k) => k + 1);
  }

  function handleSaved(saved) {
    setMessage({
      ok: true,
      text: editing
        ? `Report ${saved.trackingId} updated.`
        : `Report received. Your tracking ID is ${saved.trackingId}. Keep it to check the status later.`,
    });
    showForm(null);
    reload();
  }

  async function handleWithdraw(report) {
    if (!window.confirm(`Withdraw report ${report.trackingId}? This cannot be undone.`)) return;
    try {
      await api('DELETE', `/reports/${report.trackingId}`);
      setMessage({ ok: true, text: `Report ${report.trackingId} withdrawn.` });
      if (editing?.trackingId === report.trackingId) showForm(null);
    } catch (err) {
      setMessage({ ok: false, text: err.message });
    }
    reload();
  }

  return (
    <div data-view="reporter">
      <title>My reports | Campus Safety Issue Reporter</title>
      <section className="panel" aria-labelledby="report-h">
        <h2 id="report-h">{editing ? `Edit report ${editing.trackingId}` : 'Submit a demo report'}</h2>
        <ReportForm key={formKey} report={editing} onSaved={handleSaved} onConflict={reload}
          onCancel={() => showForm(null)} onChange={() => setMessage(null)} />
        {message && <div className={`confirm ${message.ok ? '' : 'bad'}`} role="status">{message.text}</div>}
      </section>

      <div className="stack">
        <section className="panel" aria-labelledby="track-h">
          <h2 id="track-h">Check a report's status</h2>
          <TrackForm />
        </section>

        <section className="panel" aria-labelledby="mine-h">
          <h2 id="mine-h">My reports</h2>
          {loading && !data && <StatusMessage kind="loading">Loading your reports...</StatusMessage>}
          {error && <StatusMessage kind="error" onRetry={reload}>{error}</StatusMessage>}
          {data?.reports.length === 0 && (
            <StatusMessage kind="empty">You have not submitted any reports yet. Use the form to send your first one.</StatusMessage>
          )}
          <div className="cards one" aria-busy={loading}>
            {data?.reports.map((report) => (
              <ReportCard key={report.trackingId} report={report}>
                {report.editable ? (
                  <div className="actions">
                    <button type="button" className="btn secondary small" aria-label={`Edit ${report.trackingId}`}
                      onClick={() => { setMessage(null); showForm(report); }}>Edit</button>
                    <button type="button" className="btn danger small" aria-label={`Withdraw ${report.trackingId}`}
                      onClick={() => handleWithdraw(report)}>Withdraw</button>
                  </div>
                ) : <p className="hint">Locked: staff have started reviewing this report.</p>}
              </ReportCard>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
