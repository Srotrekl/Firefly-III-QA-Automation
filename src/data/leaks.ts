// Finding things in an answer that must not be there.

/**
 * The body without the "links" objects. Firefly III repeats the request address there, so a
 * search for some text would "find" that text in its own question.
 */
export function bodyWithoutLinks(text: string): string {
  try {
    return JSON.stringify(
      JSON.parse(text, (key, value: unknown) => (key === 'links' ? undefined : value)),
    );
  } catch {
    // not JSON, for example a CSV export or an HTML page
    return text;
  }
}

const INTERNAL_DETAILS: { what: string; pattern: RegExp }[] = [
  { what: 'stack trace', pattern: /"trace"\s*:|stack trace|#\d+ \/|vendor\//i },
  { what: 'file path', pattern: /\/var\/www|\.php\b/i },
  {
    what: 'SQL',
    pattern: /SQLSTATE|\bselect\b.+\bfrom\b ["`]|\binsert into\b|\bupdate ["`]\w+["`] set\b/i,
  },
  { what: 'database connection', pattern: /Connection: \w+, Host:/i },
];

/** Which kinds of internal details an answer contains. An empty list is what we want. */
export function internalDetails(text: string): string[] {
  // JSON writes "/" as "\/"
  const plain = text.replaceAll('\\/', '/');
  return INTERNAL_DETAILS.filter(({ pattern }) => pattern.test(plain)).map(({ what }) => what);
}
