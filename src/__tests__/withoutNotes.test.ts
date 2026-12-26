import withoutNotes from '../../scripts/withoutNotes.mjs';

test('comments on lines of their own are left out of styles, and nothing else is', () => {
  const source = `
const Card = styled.a\`
  /* Gives a little
     under the finger. */
  scale: 1; /* beside something */
  /* one */ color: red;
  /* another */
  background: url('/a/*.png');
\`;
/** What it is for. */
const files = '/*';
`;
  expect(withoutNotes(source)).toBe(`
const Card = styled.a\`
  scale: 1; /* beside something */
  /* one */ color: red;
  background: url('/a/*.png');
\`;
const files = '/*';
`);
});
