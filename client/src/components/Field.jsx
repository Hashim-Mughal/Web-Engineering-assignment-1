import { useId } from 'react';

// A label, its input and its error message, linked together for screen readers.
// `children` is a function that receives the props the input needs.
export default function Field({ label, error, hint, children }) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="error" id={`${id}-err`} role="alert">{error}</p>}
    </div>
  );
}
