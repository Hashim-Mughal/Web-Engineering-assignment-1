import { CATEGORIES, SEVERITIES, STATUSES } from '../constants.js';
import Field from './Field.jsx';

function Choice({ label, name, value, options, onChange }) {
  return (
    <Field label={label}>
      {(props) => (
        <select {...props} value={value} onChange={(e) => onChange({ [name]: e.target.value })}>
          <option value="">All</option>
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
      )}
    </Field>
  );
}

export default function FilterBar({ filters, locations, onChange, onClear }) {
  return (
    <form className="filters" aria-label="Filter reports" onSubmit={(e) => e.preventDefault()}>
      <Field label="Search">
        {(props) => (
          <input {...props} type="search" list="locations" value={filters.q} placeholder="ID, location or text"
            onChange={(e) => onChange({ q: e.target.value })} />
        )}
      </Field>
      <datalist id="locations">{locations.map((name) => <option key={name} value={name} />)}</datalist>
      <Choice label="Category" name="category" value={filters.category} options={CATEGORIES} onChange={onChange} />
      <Choice label="Status" name="status" value={filters.status} options={STATUSES} onChange={onChange} />
      <Choice label="Severity" name="severity" value={filters.severity} options={[...SEVERITIES].reverse()} onChange={onChange} />
      <Field label="Sort">
        {(props) => (
          <select {...props} value={filters.sort} onChange={(e) => onChange({ sort: e.target.value })}>
            <option value="severity">Highest severity first</option>
            <option value="newest">Newest first</option>
          </select>
        )}
      </Field>
      <button type="button" className="btn secondary" onClick={onClear}>Clear filters</button>
      <label className="check">
        <input type="checkbox" checked={filters.waiting === '1'}
          onChange={(e) => onChange({ waiting: e.target.checked ? '1' : '' })} />
        Only reports still New after 3 days
      </label>
    </form>
  );
}
