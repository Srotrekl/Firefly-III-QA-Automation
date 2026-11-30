/**
 * One id for the whole test run. The Playwright config imports this first, so the worker
 * processes inherit the variable and all of them use the same id.
 */
export const runId = (process.env.QA_RUN_ID ??= Date.now().toString(36));
