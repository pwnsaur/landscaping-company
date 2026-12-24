import {
  Field,
  FieldControl,
  FieldError,
  FieldHint,
  FieldLabel,
  FieldLeaf,
  FieldMeta,
  FieldTextarea,
} from '@/design-system';

/** The counter appears when this many characters are left; before that nobody needs it. */
const COUNT_FROM = 200;

type TextareaProps = {
  id: string;
  /** Stands in the empty field; screen readers hear it as the field's name all the time. */
  label: string;
  value: string;
  maxLength?: number;
  error?: string;
  /** Filled in well: a leaf grows on the line. */
  isDone?: boolean;
  onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onBlur?: (event: React.FocusEvent<HTMLTextAreaElement>) => void;
  required?: boolean;
};

const Textarea = ({
  id,
  label,
  value,
  maxLength,
  error,
  onChange,
  onBlur,
  required,
  isDone = false,
}: TextareaProps) => {
  const errorId = error ? `${id}-error` : undefined;
  const charCount = value.length;

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <FieldControl>
        <FieldTextarea
          id={id}
          name={id}
          value={value}
          placeholder={label}
          onChange={onChange}
          onBlur={onBlur}
          required={required}
          maxLength={maxLength}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
        />
        {isDone && <FieldLeaf />}
      </FieldControl>
      <FieldMeta>
        <FieldError id={errorId}>{error}</FieldError>
        {maxLength && maxLength - charCount <= COUNT_FROM && <FieldHint>{`${charCount}/${maxLength}`}</FieldHint>}
      </FieldMeta>
    </Field>
  );
};

export default Textarea;
