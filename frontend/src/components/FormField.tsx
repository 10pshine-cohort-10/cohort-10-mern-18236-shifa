import type { ChangeEvent, ReactElement } from "react";

interface FormFieldProps {
  id: string;
  label: string;
  type: "text" | "email" | "password";
  value: string;
  autoComplete: string;
  error?: string;
  onChange: (value: string) => void;
}

/** One labelled input with its error message. */
const FormField = ({
  id,
  label,
  type,
  value,
  autoComplete,
  error,
  onChange,
}: FormFieldProps): ReactElement => {
  const errorId: string = `${id}-error`;
  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        autoComplete={autoComplete}
        aria-required="true"
        aria-invalid={error !== undefined}
        aria-describedby={error !== undefined ? errorId : undefined}
        onChange={(event: ChangeEvent<HTMLInputElement>): void => onChange(event.target.value)}
      />
      {error !== undefined && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
};

export default FormField;
