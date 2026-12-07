// Temporary measure for CI (see docs/OPEN_QUESTIONS.md): the log of a public repository shows only
// the names of failed tests. No error message, no output of a test and no answer of the application.
import type { FullConfig, Reporter, Suite, TestCase, TestResult } from '@playwright/test/reporter';

function write(line: string): void {
  process.stdout.write(`${line}\n`);
}

function nameOf(test: TestCase): string {
  return test.titlePath().filter(Boolean).join(' › ');
}

export default class NamesOnlyReporter implements Reporter {
  private suite: Suite | undefined;
  private errorsOutsideTests = 0;

  onBegin(_config: FullConfig, suite: Suite): void {
    this.suite = suite;
    write(`Running ${suite.allTests().length} tests. Only the names of failed tests are printed.`);
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    if (result.status !== test.expectedStatus && result.status !== 'skipped') {
      write(`failed: ${nameOf(test)}`);
    }
    // the retry (phase 5a, playwright.config.ts) that made this pass is itself a "failed" result
    // above; this fires once the whole test is done, when its outcome is settled as "flaky"
    if (test.results.length === result.retry + 1 && test.outcome() === 'flaky') {
      write(`flaky: ${nameOf(test)}`);
    }
  }

  onError(): void {
    this.errorsOutsideTests++;
  }

  onEnd(): void {
    const tests = this.suite?.allTests() ?? [];
    const count = (matches: (test: TestCase) => boolean): number => tests.filter(matches).length;
    // a test that was meant to run but has no result did not run, for example after a failed setup
    const notRun = count(
      (test) => test.outcome() === 'skipped' && test.expectedStatus !== 'skipped',
    );
    write(
      `${count((test) => test.outcome() === 'expected')} passed, ` +
        `${count((test) => test.outcome() === 'unexpected')} failed, ` +
        `${count((test) => test.outcome() === 'flaky')} flaky, ${notRun} did not run`,
    );
    if (this.errorsOutsideTests > 0) {
      write(`Errors outside of tests: ${this.errorsOutsideTests} (details are not printed)`);
    }
    // "did not run" means some dependency project failed and skipped everything depending on it
    // (phase 5a, PR #16 review): real coverage went unchecked, so this must not pass as green even
    // when every test that did run passed. Playwright's own exit code ignores skipped tests.
    if (notRun > 0) {
      write(`FAIL: ${notRun} test(s) did not run (see dependency chain in playwright.config.ts).`);
      process.exitCode = 1;
    }
  }

  /** Tells Playwright not to add its own reporter, which would print the details. */
  printsToStdio(): boolean {
    return true;
  }
}
