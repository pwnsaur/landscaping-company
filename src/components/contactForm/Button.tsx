import { Button as DsButton } from '@/design-system';

type ButtonProps = {
  type: 'submit';
  children: React.ReactNode;
  disabled: boolean;
  isLoading?: boolean;
  onClick?: () => void;
};

const Button = ({ children, type, disabled, isLoading, onClick }: ButtonProps) => {
  return (
    <DsButton
      type={type}
      $variant='primary'
      onClick={onClick}
      disabled={disabled}
      aria-busy={isLoading}
    >
      {children}
    </DsButton>
  );
};

export default Button;
