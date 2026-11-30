import { fromCents, toCents } from '../money';

/**
 * Firefly III 6.7.14 refuses every amount from this value up. Source: the constant BIG_AMOUNT in
 * the application, app/Support/Validation/ValidatesAmountsTrait.php. Its error message says
 * "less than or equal", but this value itself is refused (docs/FINDINGS.md, F-003).
 */
export const AMOUNT_LIMIT = '10019092020';

/** One cent below the limit. */
export const LARGEST_ACCEPTED_AMOUNT = fromCents(toCents(AMOUNT_LIMIT) - 1);

/** The limit itself and higher orders of magnitude. */
export const REFUSED_LARGE_AMOUNTS = [
  AMOUNT_LIMIT,
  '999999999999.99',
  '9999999999999999.99',
  '99999999999999999999.99',
];
