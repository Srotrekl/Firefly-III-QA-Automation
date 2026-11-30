/** Values that must be refused as an amount: one value for every kind of wrong input. */
export const INVALID_WITHDRAWAL_AMOUNTS = [
  { label: 'zero', amount: '0' },
  { label: 'negative', amount: '-5' },
  { label: 'text', amount: 'abc' },
  { label: 'empty', amount: '' },
];

export const NOT_POSITIVE_AMOUNTS = [
  { label: 'zero', amount: '0' },
  { label: 'negative', amount: '-5' },
];
