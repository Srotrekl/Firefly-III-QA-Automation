/** Values that must be refused as an amount: one value for every kind of wrong input. */
export const INVALID_WITHDRAWAL_AMOUNTS = [
  { label: 'zero', amount: '0' },
  { label: 'negative', amount: '-5' },
  { label: 'text', amount: 'abc' },
  { label: 'empty', amount: '' },
];

/**
 * Very large amounts. The first two sit just below and on the limit of Firefly III 6.7.14
 * (docs/OPEN_QUESTIONS.md, OQ-05), the others are higher orders of magnitude.
 */
export const LARGE_AMOUNTS = [
  '10019092019.99',
  '10019092020',
  '999999999999.99',
  '9999999999999999.99',
  '99999999999999999999.99',
];

export const NOT_POSITIVE_AMOUNTS = [
  { label: 'zero', amount: '0' },
  { label: 'negative', amount: '-5' },
];
