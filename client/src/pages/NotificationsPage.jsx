import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../api.js';
import StatusMessage from '../components/StatusMessage.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../context/NotificationsContext.jsx';
import { formatDateTime } from '../dates.js';

export default function NotificationsPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useNotifications();
  const [failure, setFailure] = useState('');

  if (user.role !== 'student') return <Navigate to="/" replace />;

  async function markRead(path) {
    setFailure('');
    try { await api('PATCH', path); } catch (err) { setFailure(err.message); }
    reload();
  }

  return (
    <section className="panel" aria-labelledby="notes-h">
      <title>Notifications | Campus Safety Issue Reporter</title>
      <h2 id="notes-h">Notifications</h2>
      <p>You get a message here each time staff change the status of one of your reports.</p>
      {loading && !data && <StatusMessage kind="loading">Loading notifications...</StatusMessage>}
      {error && <StatusMessage kind="error" onRetry={reload}>{error}</StatusMessage>}
      {failure && <StatusMessage kind="error">{failure}</StatusMessage>}
      {data?.notifications.length === 0 && <StatusMessage kind="empty">Nothing yet. Staff have not changed any of your reports.</StatusMessage>}
      {data?.unread > 0 && (
        <button type="button" className="btn secondary small" onClick={() => markRead('/notifications/read-all')}>Mark all as read</button>
      )}
      <ul className="notifications">
        {data?.notifications.map((n) => (
          <li key={n.id} className={n.read ? '' : 'unread'}>
            <div>
              <p>{!n.read && <span className="sr">Unread: </span>}{n.message}</p>
              <p className="hint">{formatDateTime(n.at)}</p>
            </div>
            {!n.read && (
              <button type="button" className="btn secondary small" aria-label={`Mark as read: ${n.message}`}
                onClick={() => markRead(`/notifications/${n.id}/read`)}>Mark as read</button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
