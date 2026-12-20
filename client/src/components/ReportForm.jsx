import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { CATEGORIES, SEVERITIES } from '../constants.js';
import { today } from '../dates.js';
import { validateReport } from '../validateReport.js';
import Field from './Field.jsx';

const BLANK = { category: '', location: '', date: '', severity: 'Low', description: '' };
const FIELD_ORDER = ['category', 'location', 'date', 'severity', 'description'];

// Creates a report, or edits one when `report` is given.
export default function ReportForm({ report, onSaved, onCancel, onConflict, onChange }) {
  const [values, setValues] = useState(() => (report
    ? { category: report.category, location: report.location, date: report.date, severity: report.severity, description: report.description }
    : BLANK));
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);

  useEffect(() => {                       // editing: bring the form into view and focus it
    if (!report) return;
    formRef.current.scrollIntoView({ block: 'center' });
    formRef.current.elements.category.focus({ preventScroll: true });
  }, [report]);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((old) => ({ ...old, [name]: value }));
    setErrors((old) => ({ ...old, [name]: '' }));
    setFailure('');
    onChange();
  }

  function showErrors(found) {
    setErrors(found);
    const first = FIELD_ORDER.find((name) => found[name] && name !== 'severity');
    if (first) formRef.current.elements[first].focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFailure('');
    onChange();
    const found = validateReport(values);
    if (Object.keys(found).length > 0) return showErrors(found);

    setSaving(true);
    try {
      const result = report
        ? await api('PUT', `/reports/${report.trackingId}`, values)
        : await api('POST', '/reports', values);
      onSaved(result.report);
    } catch (err) {
      setSaving(false);
      setFailure(err.message);
      showErrors(err.fields);
      if (err.status === 409 || err.status === 404) onConflict();   // the report changed while it was being edited
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate>
      <Field label="Category" error={errors.category}>
        {(props) => (
          <select {...props} name="category" value={values.category} onChange={handleChange} required>
            <option value="">Choose a category</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        )}
      </Field>
      <Field label="Location" error={errors.location}>
        {(props) => (
          <input {...props} type="text" name="location" value={values.location} onChange={handleChange}
            required minLength={3} maxLength={80} placeholder="e.g. Library, 2nd floor stairwell" />
        )}
      </Field>
      <Field label="Date it happened" error={errors.date}>
        {(props) => (
          <input {...props} type="date" name="date" value={values.date} onChange={handleChange} required max={today()} />
        )}
      </Field>
      <fieldset className="field">
        <legend>Severity</legend>
        <div className="radios">
          {SEVERITIES.map((s) => (
            <label key={s}>
              <input type="radio" name="severity" value={s} checked={values.severity === s} onChange={handleChange} /> {s}
            </label>
          ))}
        </div>
        {errors.severity && <p className="error" role="alert">{errors.severity}</p>}
      </fieldset>
      <Field label="What happened?" error={errors.description}
        hint={`${values.description.length}/500 characters (minimum 20). Use fictional details only.`}>
        {(props) => (
          <textarea {...props} name="description" rows={5} value={values.description} onChange={handleChange}
            required minLength={20} maxLength={500} />
        )}
      </Field>
      <div className="actions">
        <button type="submit" className="btn" disabled={saving}>
          {saving ? 'Saving...' : report ? 'Save changes' : 'Submit report'}
        </button>
        {report && <button type="button" className="btn secondary" onClick={onCancel}>Cancel edit</button>}
      </div>
      {failure && <div className="confirm bad" role="alert">{failure}</div>}
    </form>
  );
}
