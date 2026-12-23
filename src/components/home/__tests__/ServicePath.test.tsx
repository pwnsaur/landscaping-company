import { render, screen } from '@/utils/test-utils';

import ServicePath from '../ServicePath';

const services = [
  { id: 'a', title: 'Ainavu projektēšana', excerpt: 'Plāns', href: '/services/a', imageSrc: 'https://images.test/a.jpg' },
  { id: 'b', title: 'Dārza kopšana', href: '/services/b' },
];

describe('ServicePath', () => {
  test('links every service', () => {
    render(<ServicePath services={services} />);
    services.forEach(({ title, href }) => {
      expect(screen.getByRole('link', { name: new RegExp(title) })).toHaveAttribute('href', href);
    });
  });
});
