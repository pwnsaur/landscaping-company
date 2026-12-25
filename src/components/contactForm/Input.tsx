import {
  Field,
  FieldControl,
  FieldError,
  FieldInput,
  FieldLabel,
  FieldLeaf,
  FieldMeta,
  fieldPlaceholder,
} from '@/design-system';

type InputProps = {
  id: string;
  type: string;
  /** Stands in the empty field, and under its line once something is written there. */
  label: string;
  value: string;
  autoComplete?: string;
  inputMode?:
    | 'none'
    | 'text'
    | 'tel'
    | 'url'
    | 'email'
    | 'numeric'
    | 'decimal'
    | 'search';
  maxLength?: number;
  required?: boolean;
  error?: string;
  /** Filled in well: a leaf grows on the line. */
  isDone?: boolean;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (event: React.FocusEvent<HTMLInputElement>) => void;
};

const Input = ({
  id,
  type,
  label,
  value,
  autoComplete,
  inputMode,
  maxLength,
  onChange,
  onBlur,
  required,
  error,
  isDone = false,
}: InputProps) => {
  const errorId = error ? `${id}-error` : undefined;

  return (
    <Field>
      <FieldControl>
        <FieldInput
          id={id}
          name={id}
          type={type}
          value={value}
          placeholder={fieldPlaceholder(label, required)}
          onChange={onChange}
          onBlur={onBlur}
          autoComplete={autoComplete}
          inputMode={inputMode}
          // What the Return key of a phone says; the form does it (ContactForm).
          enterKeyHint='next'
          maxLength={maxLength}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
        />
        {isDone && <FieldLeaf />}
      </FieldControl>
      <FieldMeta>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <FieldError id={errorId}>{error}</FieldError>
      </FieldMeta>
    </Field>
  );
};

export default Input;
