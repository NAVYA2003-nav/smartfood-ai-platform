const FormField = ({ label, id, error, hint, children, required }) => (
  <div className="space-y-1.5">
    {label && (
      <label htmlFor={id} className="block text-sm font-semibold text-secondary-700 dark:text-slate-200">
        {label} {required && <span className="text-danger">*</span>}
      </label>
    )}
    {children}
    {error ? (
      <p className="text-xs font-medium text-danger">{error}</p>
    ) : hint ? (
      <p className="text-xs text-secondary-400 dark:text-slate-500">{hint}</p>
    ) : null}
  </div>
);

export default FormField;
