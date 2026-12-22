import SubmitModal from '@/components/contactForm/SubmitModal';
import { render } from '@/utils/test-utils';

describe('SubmitModal component', () => {
  test('matches the snapshot on success', () => {
    // Rendered through a Portal into <body>, so snapshot the whole body.
    const { baseElement } = render(
      <SubmitModal
        isOpen={true}
        message={''}
        isError={false}
        onClose={function (): void {
          throw new Error('Function not implemented.');
        }}
      />
    );
    expect(baseElement).toMatchSnapshot();
  });

  test('matches the snapshot snapshot on error', () => {
    // Rendered through a Portal into <body>, so snapshot the whole body.
    const { baseElement } = render(
      <SubmitModal
        isOpen={true}
        message={''}
        isError={true}
        onClose={function (): void {
          throw new Error('Function not implemented.');
        }}
      />
    );
    expect(baseElement).toMatchSnapshot();
  });
});
