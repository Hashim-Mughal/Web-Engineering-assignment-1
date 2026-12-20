import { useState } from 'react';
import { api } from '../api.js';
import AuditTrail from '../components/AuditTrail.jsx';
import Field from '../components/Field.jsx';
import StatusMessage from '../components/StatusMessage.jsx';
import { useLoad } from '../hooks/useLoad.js';

const BLANK = { username: '', password: '', role: 'student' };

// Creates student and staff accounts. Shows the server's message next to each wrong field.
function AccountForm({ onCreated }) {
  const [values, setValues] = useState(BLANK);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);     // { ok, text }
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((old) => ({ ...old, [name]: value }));
    setErrors((old) => ({ ...old, [name]: '' }));
    setMessage(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrors({});
    setMessage(null);
    setSaving(true);
    try {
      const { user } = await api('POST', '/users', values);
      setValues(BLANK);
      setMessage({ ok: true, text: `Account ${user.username} created (${user.role}).` });
      onCreated();
    } catch (err) {
      setErrors(err.fields);
      setMessage({ ok: false, text: err.message });
    }
    setSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Field label="Username" error={errors.username}>
        {(props) => (
          <input {...props} type="text" name="username" value={values.username} onChange={handleChange}
            required maxLength={30} autoComplete="off" />
        )}
      </Field>
      <Field label="Password" error={errors.password} hint="At least 8 characters.">
        {(props) => (
          <input {...props} type="password" name="password" value={values.password} onChange={handleChange}
            required maxLength={72} autoComplete="new-password" />
        )}
      </Field>
      <Field label="Role" error={errors.role}>
        {(props) => (
          <select {...props} name="role" value={values.role} onChange={handleChange}>
            <option>student</option>
            <option>staff</option>
          </select>
        )}
      </Field>
      <button type="submit" className="btn" disabled={saving}>{saving ? 'Saving...' : 'Create account'}</button>
      {message && <div className={`confirm ${message.ok ? '' : 'bad'}`} role="status">{message.text}</div>}
    </form>
  );
}

export default function AdminPage() {
  const users = useLoad('/users');
  const audit = useLoad('/audit');
  const { data, loading, error } = users;

  return (
    <div data-view="admin">
      <title>Accounts | Campus Safety Issue Reporter</title>
      <section className="panel" aria-labelledby="create-h">
        <h2 id="create-h">Create an account</h2>
        <AccountForm onCreated={() => { users.reload(); audit.reload(); }} />
      </section>
      <section className="panel" aria-labelledby="users-h">
        <h2 id="users-h">Accounts</h2>
        {loading && !data && <StatusMessage kind="loading">Loading accounts...</StatusMessage>}
        {error && <StatusMessage kind="error" onRetry={users.reload}>{error}</StatusMessage>}
        {data && (
          <table>
            <thead><tr><th scope="col">Username</th><th scope="col">Role</th></tr></thead>
            <tbody>
              {data.users.map((u) => <tr key={u.username}><td>{u.username}</td><td>{u.role}</td></tr>)}
            </tbody>
          </table>
        )}
      </section>
      <AuditTrail {...audit} />
    </div>
  );
}
