// Damaged and forged versions of a real token. A token (JWT) has three parts separated by
// dots: header, content (it says whose token it is) and a signature that protects both.

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');

function parts(token: string) {
  const [header, content, signature] = token.split('.');
  const claims = JSON.parse(Buffer.from(content, 'base64url').toString()) as { sub: string };
  return { header, content, signature, claims };
}

export interface ForgedToken {
  label: string;
  /** makes the token from a valid one; "victimId" is the user whom the forger wants to be */
  make: (validToken: string, victimId: string) => string;
}

export const FORGED_TOKENS: ForgedToken[] = [
  { label: 'random text', make: () => 'this-is-not-a-token' },
  { label: 'empty', make: () => '' },
  { label: 'cut off', make: (token) => token.slice(0, -20) },
  {
    label: 'one character of the signature changed',
    make: (token) => {
      const { header, content, signature } = parts(token);
      // a character in the middle: all of its bits count
      const changed = signature[10] === 'A' ? 'B' : 'A';
      return `${header}.${content}.${signature.slice(0, 10)}${changed}${signature.slice(11)}`;
    },
  },
  {
    label: 'user id rewritten, old signature kept',
    make: (token, victimId) => {
      const { header, signature, claims } = parts(token);
      return `${header}.${encode({ ...claims, sub: victimId })}.${signature}`;
    },
  },
  {
    label: 'unsigned token with algorithm "none"',
    make: (token, victimId) => {
      const { claims } = parts(token);
      return `${encode({ typ: 'JWT', alg: 'none' })}.${encode({ ...claims, sub: victimId })}.`;
    },
  },
];
