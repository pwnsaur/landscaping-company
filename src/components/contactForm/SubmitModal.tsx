import { useEffect } from 'react';
import styled from 'styled-components';

import {
  color,
  Portal,
  focusRing,
  radius,
  shadow,
  space,
  text,
  transition,
  z,
} from '@/design-system';

interface ModalProps {
  isOpen: boolean;
  message: string;
  isError: boolean;
  onClose: () => void;
}

const Modal = ({ isOpen, message, isError, onClose }: ModalProps) => {
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        onClose();
      }, 4200);

      return () => {
        clearTimeout(timer);
      };
    }
  }, [isOpen, onClose]);

  return (
    <Portal>
      <ModalContainer
        $isOpen={isOpen}
        $isError={isError}
        aria-hidden={!isOpen}
        role={isError ? 'alert' : 'status'}
        aria-live={isError ? 'assertive' : 'polite'}
      >
        <Message>{message}</Message>
        <CloseButton type='button' onClick={onClose} aria-label='Aizvērt paziņojumu'>
          ×
        </CloseButton>
      </ModalContainer>
    </Portal>
  );
};

const ModalContainer = styled.div<{ $isOpen: boolean; $isError: boolean }>`
  position: fixed;
  bottom: ${space[4]};
  left: 50%;
  z-index: ${z.toast};
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${space[3]};
  width: min(32rem, calc(100vw - ${space[8]}));
  min-height: 3rem;
  padding: ${space[2]} ${space[3]} ${space[2]} ${space[5]};
  border-radius: ${radius.lg};
  background: ${({ $isError }) => ($isError ? color.feedback.error : color.feedback.success)};
  color: ${color.action.onPrimary};
  box-shadow: ${shadow.lg};
  transform: translateX(-50%) translateY(${({ $isOpen }) => ($isOpen ? '0' : space[2])});
  opacity: ${({ $isOpen }) => ($isOpen ? 1 : 0)};
  visibility: ${({ $isOpen }) => ($isOpen ? 'visible' : 'hidden')};
  pointer-events: ${({ $isOpen }) => ($isOpen ? 'auto' : 'none')};
  ${transition(['opacity', 'transform'], 'fast')}
`;

const Message = styled.p`
  ${text.label}
  flex: 1;
`;

const CloseButton = styled.button`
  ${text.body}
  flex-shrink: 0;
  width: 1.75rem;
  height: 1.75rem;
  border: 1px solid ${color.border.inverseStrong};
  border-radius: ${radius.pill};
  color: inherit;
  line-height: 1;
  ${focusRing}
`;

export default Modal;
