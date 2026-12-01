// Fixed texts and addresses of the dashboard. No test results or counts belong here.

const repoUrl = 'https://github.com/Srotrekl/Firefly-III-QA-Automation';

export const siteConfig = {
  title: 'Firefly III – QA Automation',
  description:
    'Automated API, UI and database tests for Firefly III, an open-source personal finance app, ' +
    'built with Playwright and TypeScript.',
  author: {
    name: 'Štěpán Rotrekl',
    about:
      'Štěpán Rotrekl, QA tester with 2.5 years of manual testing in automotive (ECU testing), ' +
      'moving into test automation and security testing. Open to QA automation roles.',
    /** an empty address hides the link */
    linkedInUrl: 'https://www.linkedin.com/in/%C5%A1t%C4%9Bp%C3%A1n-rotrekl-41ba2b252',
    githubUrl: 'https://github.com/Srotrekl',
  },
  repoUrl,
  siteUrl: 'https://srotrekl.github.io/Firefly-III-QA-Automation/',
  docs: {
    aiWorkflow: `${repoUrl}/blob/main/docs/AI_WORKFLOW.md`,
    findings: `${repoUrl}/blob/main/docs/FINDINGS.md`,
    traceability: `${repoUrl}/blob/main/docs/TRACEABILITY.md`,
    securityTesting: `${repoUrl}#security-testing`,
  },
};

/** Areas of the coverage table, in the order they are shown. */
export const areaNames: Record<string, string> = {
  AUTH: 'Authentication',
  ACC: 'Accounts',
  TRX: 'Transactions',
  TRF: 'Transfers',
  BUD: 'Budgets',
  HIS: 'History and search',
  SEC: 'Permissions and security',
};
