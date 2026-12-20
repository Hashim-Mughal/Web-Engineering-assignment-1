// The part of a report that students and staff both see. Extra controls go in as children.
export default function ReportCard({ report, children }) {
  const { trackingId, category, severity, location, date, reporter, description, status } = report;
  return (
    <article className={`card sev-${severity}`}>
      <span className={`badge badge-${status.replace(' ', '')}`}>{status}</span>
      <h3>{trackingId}: {category}</h3>
      <p className="meta">{severity} severity | {location} | {date}{reporter && ` | by ${reporter}`}</p>
      <p>{description}</p>
      {children}
    </article>
  );
}
