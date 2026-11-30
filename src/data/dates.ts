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

/** The first and the last day of the current month, as YYYY-MM-DD. */
export function monthOfToday(): { start: string; end: string } {
  const month = dateFromToday(0).slice(0, 7);
  const [year, number] = month.split('-').map(Number);
  // day 0 of the next month is the last day of this one
  const lastDay = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return { start: `${month}-01`, end: `${month}-${lastDay}` };
}
