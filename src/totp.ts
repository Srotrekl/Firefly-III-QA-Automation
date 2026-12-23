// One-time codes of an authenticator app (RFC 6238: HMAC-SHA1, 30-second steps, 6 digits), made with
// node:crypto only, so no library is needed. Used by the two-factor test (TC-AUTH-09).
import { createHmac } from 'node:crypto';

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const STEP_SECONDS = 30;

/** The bytes of a base32 text ("JBSWY3DPEHPK3PXP"), as shown for an MFA secret. */
export function decodeBase32(text: string): Buffer {
  let bits = '';
  for (const character of text.replace(/[\s=]/g, '').toUpperCase()) {
    const value = BASE32.indexOf(character);
    if (value === -1) {
      throw new Error('The text is not base32.');
    }
    bits += value.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let start = 0; start + 8 <= bits.length; start += 8) {
    bytes.push(Number.parseInt(bits.slice(start, start + 8), 2));
  }
  return Buffer.from(bytes);
}

/** The code that is valid at this moment, or "offsetSteps" 30-second steps later (or earlier). */
export function totp(secret: string, now: Date = new Date(), offsetSteps = 0): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(now.getTime() / 1000 / STEP_SECONDS) + offsetSteps));
  const hash = createHmac('sha1', decodeBase32(secret)).update(counter).digest();
  const offset = hash[hash.length - 1] & 0x0f;
  const value = hash.readUInt32BE(offset) & 0x7fffffff;
  return String(value % 1_000_000).padStart(6, '0');
}
