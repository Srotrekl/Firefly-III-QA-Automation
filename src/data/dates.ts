/** The time zone of the application, see docker/.env.example. */
const APP_TIME_ZONE = 'Europe/Prague';

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/** A date as YYYY-MM-DD, counted from today. Negative numbers are in the past. */
export function dateFromToday(days: number): string {
  // the "en-CA" format is exactly YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIME_ZONE }).format(
    new Date(Date.now() + days * MILLISECONDS_PER_DAY),
  );
}
