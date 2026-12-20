import { formatDateTime } from '../dates.js';
import StatusMessage from './StatusMessage.jsx';

export default function AuditTrail({ data, loading, error, reload }) {
  return (
    <section className="panel" aria-labelledby="audit-h">
      <h2 id="audit-h">Audit trail</h2>
      {loading && !data && <StatusMessage kind="loading">Loading audit trail...</StatusMessage>}
      {error && <StatusMessage kind="error" onRetry={reload}>{error}</StatusMessage>}
      {data?.audit.length === 0 && <StatusMessage kind="empty">No changes recorded yet.</StatusMessage>}
      <ol className="audit" tabIndex={0} aria-label="Latest changes">
        {data?.audit.map((a) => (
          <li key={a.id}>{formatDateTime(a.at)} | {a.user} ({a.role}) | {a.action}</li>
        ))}
      </ol>
    </section>
  );
}
