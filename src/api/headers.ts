/** Headers for every Firefly III API call. Without a token the request is anonymous. */
export function apiHeaders(token?: string): Record<string, string> {
  return {
    Accept: 'application/vnd.api+json',
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}
