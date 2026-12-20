import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import Field from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { user, login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.message);
      setPassword('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <title>Log in | Campus Safety Issue Reporter</title>
      <section className="panel narrow" aria-labelledby="login-h">
        <h2 id="login-h">Log in</h2>
        {error && <div className="confirm bad" role="alert">{error}</div>}
        <form onSubmit={handleSubmit}>
          <Field label="Username">
            {(props) => (
              <input {...props} type="text" value={username} onChange={(e) => setUsername(e.target.value)}
                required maxLength={50} autoComplete="username" />
            )}
          </Field>
          <Field label="Password">
            {(props) => (
              <input {...props} type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                required autoComplete="current-password" />
            )}
          </Field>
          <button type="submit" className="btn" disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</button>
        </form>
        <p className="hint">
          Demo accounts are listed in the README. Student: <code>ayesha</code> / <code>ayesha123</code>.
          Staff: <code>staff</code> / <code>staff123</code>. Admin: <code>admin</code> / <code>admin123</code>.
        </p>
      </section>
      <section className="panel narrow" aria-labelledby="how-h">
        <h2 id="how-h">How it works</h2>
        <ol className="steps">
          <li><strong>Report.</strong> Describe the problem and get a tracking ID.</li>
          <li><strong>Review.</strong> Campus staff check it and update its status.</li>
          <li><strong>Follow.</strong> You get a notification at every step until it is resolved.</li>
        </ol>
      </section>
    </>
  );
}
