/** @jest-environment node */
import { NextIntlClientProvider } from 'next-intl';
import { renderToString } from 'react-dom/server';

import ContactForm from '@/components/contactForm/ContactForm';
import messages from '@/i18n/messages/lv.json';

test('before its scripts run the form cannot be sent, and says how to reach us if they never do', () => {
  const html = renderToString(
    <NextIntlClientProvider locale='lv' messages={messages} timeZone='Europe/Riga'>
      <ContactForm />
    </NextIntlClientProvider>
  );

  expect(html).toMatch(/<form[^>]*method="post"/);
  expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
  expect(html).toContain(messages.form.notReady);
});
