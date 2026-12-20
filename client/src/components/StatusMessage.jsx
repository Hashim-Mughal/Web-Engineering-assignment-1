// One look for every loading, empty, success and error message.
export default function StatusMessage({ kind, onRetry, children }) {
  return (
    <div className={`state state-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
      {onRetry && <button type="button" className="btn secondary small retry" onClick={onRetry}>Try again</button>}
    </div>
  );
}
