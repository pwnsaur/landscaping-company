import { fireEvent } from '@testing-library/react';

import { render, screen } from '@/utils/test-utils';

import ServiceIndex from '../ServiceIndex';

const services = [
  { id: 'a', title: 'Ainavu projektēšana', excerpt: 'Plāns', href: '/services/a', imageSrc: 'https://images.test/a.jpg' },
  { id: 'b', title: 'Zāliena ierīkošana', href: '/services/b', imageSrc: 'https://images.test/b.jpg' },
  { id: 'c', title: 'Dārza kopšana', href: '/services/c' },
];

const photo = (container: HTMLElement, name: string) =>
  container.querySelector(`img[src="https://images.test/${name}.jpg"]`);

describe('ServiceIndex', () => {
  test('links every service', () => {
    render(<ServiceIndex services={services} />);
    services.forEach(({ title, href }) => {
      expect(screen.getByRole('link', { name: new RegExp(title) })).toHaveAttribute('href', href);
    });
  });

  test('the photo follows the row under the pointer or in focus', () => {
    const { container } = render(<ServiceIndex services={services} />);
    expect(photo(container, 'a')).toHaveStyle({ opacity: '1' });
    expect(photo(container, 'b')).toHaveStyle({ opacity: '0' });

    fireEvent.focus(screen.getByRole('link', { name: /Zāliena/ }));
    expect(photo(container, 'a')).toHaveStyle({ opacity: '0' });
    expect(photo(container, 'b')).toHaveStyle({ opacity: '1' });
  });

  test('a service without a photo keeps the last one showing', () => {
    const { container } = render(<ServiceIndex services={services} />);
    fireEvent.focus(screen.getByRole('link', { name: /Dārza/ }));
    expect(photo(container, 'a')).toHaveStyle({ opacity: '1' });
  });
});
