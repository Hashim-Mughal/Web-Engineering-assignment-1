import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../context/NotificationsContext.jsx';

export default function Header() {
  const { user, logout } = useAuth();
  const unread = useNotifications().data?.unread ?? 0;
  const [error, setError] = useState('');

  async function handleLogout() {
    setError('');
    try { await logout(); } catch (err) { setError(err.message); }
  }

  return (
    <header className="site-header">
      <div className="brand">
        <svg className="shield" viewBox="0 0 48 56" aria-hidden="true" focusable="false">
          <path d="M24 2 4 10v16c0 14 9 24 20 28 11-4 20-14 20-28V10z" />
          <path className="tick" d="M14 28l8 8 14-16" />
        </svg>
        <div className="brand-text">
          <h1><Link to="/">Campus Safety Issue Reporter</Link></h1>
          <p>Submit a demo report, track its status, or view campus safety totals.</p>
        </div>
      </div>
      <nav className="account" aria-label="Account">
        {user && <p className="who">Signed in as <strong>{user.username}</strong> ({user.role})</p>}
        <div className="account-links">
          {user ? <NavLink to="/">Dashboard</NavLink> : <NavLink to="/login">Log in</NavLink>}
          {user?.role === 'student' && (
            <NavLink to="/notifications">
              Notifications{unread > 0 && <span className="bubble">{unread}<span className="sr"> unread</span></span>}
            </NavLink>
          )}
          <NavLink to="/public">Public summary</NavLink>
          {user && <button type="button" className="btn secondary small" onClick={handleLogout}>Log out</button>}
        </div>
        {error && <p role="alert">{error}</p>}
      </nav>
    </header>
  );
}
