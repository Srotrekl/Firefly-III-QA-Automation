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
  return sign === '-' && cents !== 0 ? -cents : cents;
}
