import { randomInt } from 'node:crypto';

/** A random Czech IBAN with correct check digits (ISO 13616, "modulo 97"). */
export function randomIban(): string {
  const bankCode = '0800';
  const accountNumber = Array.from({ length: 16 }, () => randomInt(10)).join('');
  const bban = `${bankCode}${accountNumber}`;
  // for the calculation the country "CZ" is written as 1235 and the check digits as 00
  const checkDigits = 98n - (BigInt(`${bban}123500`) % 97n);
  return `CZ${checkDigits.toString().padStart(2, '0')}${bban}`;
}
