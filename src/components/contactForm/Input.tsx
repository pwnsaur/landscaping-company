import {
  Field,
  FieldControl,
  FieldError,
  FieldInput,
  FieldLabel,
  FieldLeaf,
  FieldMeta,
} from '@/design-system';

type InputProps = {
  id: string;
  type: string;
  label: string;
  value: string;
  placeholder: string;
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
  placeholder,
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
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <FieldControl>
        <FieldInput
          id={id}
          name={id}
          type={type}
          value={value}
          placeholder={placeholder}
          onChange={onChange}
          onBlur={onBlur}
          autoComplete={autoComplete}
          inputMode={inputMode}
          maxLength={maxLength}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
        />
        {isDone && <FieldLeaf />}
      </FieldControl>
      <FieldMeta>
        <FieldError id={errorId}>{error}</FieldError>
      </FieldMeta>
    </Field>
  );
};

export default Input;
