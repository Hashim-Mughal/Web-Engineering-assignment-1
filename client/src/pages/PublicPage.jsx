import CountUp from '../components/CountUp.jsx';
import StatusMessage from '../components/StatusMessage.jsx';
import { CATEGORIES, STATUSES } from '../constants.js';
import { useLoad } from '../hooks/useLoad.js';

export default function PublicPage() {
  const { data, loading, error, reload } = useLoad('/summary');
  return (
    <section className="panel" data-view="public" aria-labelledby="public-h">
      <title>Public summary | Campus Safety Issue Reporter</title>
      <h2 id="public-h">Public safety status</h2>
      <p>Totals only. No descriptions, locations, or notes are shown here.</p>
      {loading && !data && <StatusMessage kind="loading">Loading totals...</StatusMessage>}
      {error && <StatusMessage kind="error" onRetry={reload}>{error}</StatusMessage>}
      {data?.total === 0 && <StatusMessage kind="empty">No reports have been filed yet.</StatusMessage>}
      {data && (
        <>
          <div className="stats">
            {STATUSES.map((s) => (
              <div key={s} className={`stat stat-${s.replace(' ', '')}`}>
                <CountUp target={data.byStatus[s]} /><span>{s}</span>
              </div>
            ))}
          </div>
          <h3>Reports by category</h3>
          <table>
            <caption className="sr">Number of reports per category</caption>
            <thead><tr><th scope="col">Category</th><th scope="col">Reports</th></tr></thead>
            <tbody>
              {CATEGORIES.map((c) => <tr key={c}><td>{c}</td><td>{data.byCategory[c]}</td></tr>)}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
