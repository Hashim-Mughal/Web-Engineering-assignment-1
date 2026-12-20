import { useEffect, useState } from 'react';
import AuditTrail from '../components/AuditTrail.jsx';
import FilterBar from '../components/FilterBar.jsx';
import ReportCard from '../components/ReportCard.jsx';
import StaffControls from '../components/StaffControls.jsx';
import StatusMessage from '../components/StatusMessage.jsx';
import { useLoad } from '../hooks/useLoad.js';

// The sort order is the only thing kept in browser storage, and it is not sensitive.
const SORT_KEY = 'campus-safety-staff-sort';
function savedSort() {
  try { return localStorage.getItem(SORT_KEY) === 'newest' ? 'newest' : 'severity'; } catch { return 'severity'; }
}
function saveSort(sort) {
  try { localStorage.setItem(SORT_KEY, sort); } catch { /* storage blocked: ignore */ }
}

const NO_FILTERS = { q: '', category: '', status: '', severity: '', waiting: '', sort: 'severity' };

// { q: 'lab', status: 'New' } -> "/reports?q=lab&status=New", leaving out empty values
function reportsPath(filters) {
  const used = Object.entries(filters).filter(([, value]) => value.trim());
  return `/reports?${new URLSearchParams(used)}`;
}

export default function StaffPage() {
  const [filters, setFilters] = useState(() => ({ ...NO_FILTERS, sort: savedSort() }));
  const [path, setPath] = useState(() => reportsPath(filters));
  const reports = useLoad(path);
  const audit = useLoad('/audit');

  useEffect(() => {                        // wait until typing pauses before asking the server
    const timer = setTimeout(() => setPath(reportsPath(filters)), 250);
    return () => clearTimeout(timer);
  }, [filters]);

  function changeFilters(change) {
    if (change.sort) saveSort(change.sort);
    setFilters((old) => ({ ...old, ...change }));
  }

  const reloadAll = () => Promise.all([reports.reload(), audit.reload()]);
  const { data, loading, error } = reports;
  const locations = [...new Set(data?.reports.map((r) => r.location))];   // suggestions for the search box

  return (
    <div data-view="staff">
      <title>Triage dashboard | Campus Safety Issue Reporter</title>
      <section className="panel" aria-labelledby="triage-h">
        <h2 id="triage-h">Triage dashboard</h2>
        <FilterBar filters={filters} locations={locations} onChange={changeFilters} onClear={() => changeFilters(NO_FILTERS)} />
        {loading && !data && <StatusMessage kind="loading">Loading reports...</StatusMessage>}
        {error && <StatusMessage kind="error" onRetry={reports.reload}>{error}</StatusMessage>}
        {data && (
          <p className="hint count" role="status">
            {loading ? 'Updating...' : `Showing ${data.reports.length} of ${data.total} reports.`}
          </p>
        )}
        {data?.reports.length === 0 && (
          <StatusMessage kind="empty">No reports match these filters. Clear a filter or change your search.</StatusMessage>
        )}
        <div className="cards" aria-busy={loading}>
          {data?.reports.map((report) => (
            <ReportCard key={report.trackingId} report={report}>
              {report.waitingDays && <p className="waiting">Still New after {report.waitingDays} days</p>}
              <StaffControls report={report} onChanged={reloadAll} />
            </ReportCard>
          ))}
        </div>
      </section>
      <AuditTrail {...audit} />
    </div>
  );
}
