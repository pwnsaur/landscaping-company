import {
  Field,
  FieldControl,
  FieldError,
  FieldHint,
  FieldLabel,
  FieldLeaf,
  FieldMeta,
  fieldPlaceholder,
  FieldTextarea,
} from '@/design-system';

/** The counter appears when this many characters are left; before that nobody needs it. */
const COUNT_FROM = 200;

type TextareaProps = {
  id: string;
  /** Stands in the empty field, and under its line once something is written there. */
  label: string;
  value: string;
  /** How many characters fit. More can be written or pasted: cutting it off would lose words unseen. */
  limit?: number;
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
  limit,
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
      <FieldControl>
        <FieldTextarea
          id={id}
          name={id}
          value={value}
          placeholder={fieldPlaceholder(label, required)}
          onChange={onChange}
          onBlur={onBlur}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
        />
        {isDone && <FieldLeaf />}
      </FieldControl>
      <FieldMeta>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <FieldError id={errorId}>{error}</FieldError>
        {limit && limit - charCount <= COUNT_FROM && <FieldHint>{`${charCount}/${limit}`}</FieldHint>}
      </FieldMeta>
    </Field>
  );
};

export default Textarea;
