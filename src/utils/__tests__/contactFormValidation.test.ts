import {
  CONTACT_FORM_LIMITS,
  getContactFieldError,
  hasContactFormErrors,
  normalizeContactFormFields,
  validateContactFormFields,
} from '@/utils/contactFormValidation';

describe('contactFormValidation', () => {
  test('normalizes whitespace and lowercases email', () => {
    const normalized = normalizeContactFormFields({
      name: '  Janis   Berzins ',
      email: '  TEST@MAIL.LV  ',
      phone: ' +371 22 22 22 22 ',
      message: '  Sveiki! \n\n   Vajag   konsultaciju.   ',
    });

    expect(normalized).toEqual({
      name: 'Janis Berzins',
      email: 'test@mail.lv',
      phone: '+371 22 22 22 22',
      message: 'Sveiki!\n\nVajag konsultaciju.',
    });
  });

  test('keeps the line breaks of a message, whatever the platform', () => {
    const { message } = normalizeContactFormFields({
      message: 'Labdien!\r\nMums ir dārzs:\n- 600 m²\n\n\n\nPaldies,\rAnna',
    });
    expect(message).toBe('Labdien!\nMums ir dārzs:\n- 600 m²\n\nPaldies,\nAnna');
  });

  test('single-line fields never carry a line break (they end up in mail headers)', () => {
    const { name, email } = normalizeContactFormFields({
      name: 'Anna\r\nBcc: spam@example.com',
      email: 'anna@example.com\n',
    });
    expect(name).toBe('Anna Bcc: spam@example.com');
    expect(email).toBe('anna@example.com');
  });

  test('returns validation errors for invalid payload', () => {
    const errors = validateContactFormFields({
      name: 'A',
      email: 'broken-email',
      phone: 'abc',
      message: 'short',
    });

    expect(hasContactFormErrors(errors)).toBe(true);
    expect(errors.name).toBeTruthy();
    expect(errors.email).toBeTruthy();
    expect(errors.phone).toBeTruthy();
    expect(errors.message).toBeTruthy();
  });

  test('accepts valid payload', () => {
    const errors = validateContactFormFields({
      name: 'Janis Berzins',
      email: 'janis@example.com',
      phone: '+37129123456',
      message: 'Labdien! Vēlos pieteikt konsultāciju savam pagalmam.',
    });

    expect(hasContactFormErrors(errors)).toBe(false);
    expect(errors).toEqual({});
  });

  const phoneError = (phone: string) =>
    getContactFieldError('phone', normalizeContactFormFields({ phone }));

  test.each([
    '+371 20 000 000',
    '+371 67 000 000',
    '20000000',
    '2000-0000',
    '00371 20000000',
    '+ 371 20000000',
    '+7 (999) 123-45-67',
    '8 (999) 123–45–67',
    '+(7) 999 123 45 67',
    '(+44) 20 7946 0958',
    '(030) 123/456',
    '+1-202-555-0143',
    '+44 (0)20 7946 0958',
    '+683 4000',
    '+123 456 789 012 345',
    '00123456789012345',
  ])('accepts a phone number from any country: %s', (phone) => {
    expect(phoneError(phone)).toBeUndefined();
  });

  test('a number copied from a phone brings invisible marks along', () => {
    expect(normalizeContactFormFields({ phone: '\u202a+371 20 000 000\u202c' }).phone).toBe('+371 20 000 000');
  });

  test.each([
    ['one digit and dashes', '1------'],
    ['only punctuation', '-------'],
    ['only brackets and spaces', '( ) ( ) ( )'],
    ['only a plus', '+'],
    ['a digit too few', '200000'],
    ['a digit too few, spread out', '20 - 00 - 00'],
    ['a digit too many', '+123 456 789 012 3456'],
    ['a digit too many after 00', '001234567890123456'],
    ['longer than the field allows', `20${'-'.repeat(25)}000000`],
    ['a plus in the middle', '371+20000000'],
    ['a plus at the end', '20000000+'],
    ['two pluses', '++371 20000000'],
    ['two pluses, one in brackets', '+(+371) 20000000'],
    ['letters', '+371 20 000 00a'],
  ])('is not a phone number: %s (%s)', (_, phone) => {
    expect(phoneError(phone)).toBe('invalid');
  });

  test('caps message by configured limit', () => {
    const errors = validateContactFormFields({
      name: 'Janis Berzins',
      email: 'janis@example.com',
      phone: '+37129123456',
      message: 'a'.repeat(CONTACT_FORM_LIMITS.messageMax + 1),
    });

    expect(errors.message).toBeTruthy();
  });
});
