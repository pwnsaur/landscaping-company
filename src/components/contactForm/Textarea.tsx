import {
  Field,
  FieldError,
  FieldHint,
  FieldLabel,
  FieldMeta,
  FieldTextarea,
} from '@/design-system';

type TextareaProps = {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  maxLength?: number;
  error?: string;
  onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onBlur?: (event: React.FocusEvent<HTMLTextAreaElement>) => void;
  required?: boolean;
};

const Textarea = ({
  id,
  label,
  value,
  placeholder,
  maxLength,
  error,
  onChange,
  onBlur,
  required,
}: TextareaProps) => {
  const errorId = error ? `${id}-error` : undefined;
  const charCount = value.length;

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <FieldTextarea
        id={id}
        name={id}
        value={value}
        placeholder={placeholder}
        onChange={onChange}
        onBlur={onBlur}
        required={required}
        maxLength={maxLength}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
      />
      <FieldMeta>
        <FieldError id={errorId}>{error}</FieldError>
        {maxLength && <FieldHint>{`${charCount}/${maxLength}`}</FieldHint>}
      </FieldMeta>
    </Field>
  );
};

export default Textarea;
