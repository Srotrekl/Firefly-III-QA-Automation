/**
 * Turns an amount as the API sends it ("100.00", "0", "0.010000000000") into whole cents.
 * Money is never compared as a floating point number.
 */
export function toCents(amount: string): number {
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(amount);
  if (!match) {
    throw new Error(`Not a decimal amount: "${amount}"`);
  }
  const [, sign, units, fraction = ''] = match;
  // never round silently: a part smaller than one cent would hide a difference
  if (/[1-9]/.test(fraction.slice(2))) {
    throw new Error(`Amount "${amount}" has more than two decimal places`);
  }
  const cents = Number(units) * 100 + Number(fraction.slice(0, 2).padEnd(2, '0'));
  // above this limit whole numbers are no longer exact
  if (!Number.isSafeInteger(cents)) {
    throw new Error(`Amount "${amount}" is too large to compare exactly in cents`);
  }
  return sign === '-' && cents !== 0 ? -cents : cents;
}

/** The opposite of toCents for positive amounts: 5 gives "0.05", 1001 gives "10.01". */
export function fromCents(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents < 0) {
    throw new Error(`Not a positive whole number of cents: ${cents}`);
  }
  const text = String(cents).padStart(3, '0');
  return `${text.slice(0, -2)}.${text.slice(-2)}`;
}

/**
 * The same amount written the shortest way: "0.001000000000" and "0.001" both give "0.001".
 * For comparing amounts with more decimals than cents.
 */
export function shortestAmount(amount: string): string {
  return amount.includes('.') ? amount.replace(/\.?0+$/, '') : amount;
}
