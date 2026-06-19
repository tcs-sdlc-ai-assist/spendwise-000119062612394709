import PropTypes from 'prop-types';
import clsx from 'clsx';

export function FormField({
  label,
  name,
  type = 'text',
  value,
  onChange,
  error,
  required = false,
  placeholder,
  options,
  rows,
  helpText,
}) {
  const errorId = `${name}-error`;
  const helpId = `${name}-help`;
  const hasError = Boolean(error);

  const sharedProps = {
    id: name,
    name,
    value,
    onChange,
    placeholder,
    'aria-required': required || undefined,
    'aria-invalid': hasError || undefined,
    'aria-describedby': clsx(hasError && errorId, helpText && helpId) || undefined,
    className: clsx(
      'block w-full rounded-lg border px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:border-primary-500',
      hasError
        ? 'border-red-500 focus:ring-red-500'
        : 'border-neutral-300 focus:ring-primary-500'
    ),
  };

  const renderInput = () => {
    if (type === 'select' && options) {
      return (
        <select {...sharedProps}>
          <option value="">{placeholder || 'Select...'}</option>
          {options.map((opt) => {
            const optValue = typeof opt === 'string' ? opt : opt.value;
            const optLabel = typeof opt === 'string' ? opt : opt.label;
            return (
              <option key={optValue} value={optValue}>
                {optLabel}
              </option>
            );
          })}
        </select>
      );
    }

    if (type === 'textarea') {
      return <textarea {...sharedProps} rows={rows || 3} />;
    }

    return <input {...sharedProps} type={type} />;
  };

  return (
    <div className="space-y-1">
      {label && (
        <label
          htmlFor={name}
          className="block text-sm font-medium text-neutral-700"
        >
          {label}
          {required && (
            <span className="ml-1 text-red-500" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {renderInput()}
      {helpText && !hasError && (
        <p id={helpId} className="text-xs text-neutral-500">
          {helpText}
        </p>
      )}
      {hasError && (
        <p id={errorId} className="text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

FormField.propTypes = {
  label: PropTypes.string,
  name: PropTypes.string.isRequired,
  type: PropTypes.string,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onChange: PropTypes.func.isRequired,
  error: PropTypes.string,
  required: PropTypes.bool,
  placeholder: PropTypes.string,
  options: PropTypes.arrayOf(
    PropTypes.oneOfType([
      PropTypes.string,
      PropTypes.shape({
        value: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
      }),
    ])
  ),
  rows: PropTypes.number,
  helpText: PropTypes.string,
};
