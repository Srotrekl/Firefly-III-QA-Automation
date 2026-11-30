// Groups the tests tagged @security into topics a non-specialist understands.
// A @security test that is not listed here is shown under "Other security checks".

export interface TopicDefinition {
  id: string;
  title: string;
  /** says only what the listed tests check, see docs/TEST_CASES.md */
  description: string;
  scenarios: string[];
}

function scenarios(area: 'SEC' | 'AUTH', numbers: number[]): string[] {
  return numbers.map((number) => `TC-${area}-${String(number).padStart(2, '0')}`);
}

export const isolationTopicId = 'isolation';

export const securityTopics: TopicDefinition[] = [
  {
    id: isolationTopicId,
    title: 'Data isolation (IDOR)',
    description:
      'A second user tries to read, change, delete, search for or reuse the data of the first ' +
      'user, for example by changing an id in a request.',
    scenarios: scenarios('SEC', [1, 2, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]),
  },
  {
    id: 'mass-assignment',
    title: 'Mass assignment',
    description: 'Extra owner fields added to a request must not hand data to somebody else.',
    scenarios: scenarios('SEC', [20, 21]),
  },
  {
    id: 'tokens',
    title: 'API tokens',
    description:
      'Requests with a missing, damaged, forged or revoked token are refused, and a second user ' +
      'cannot revoke the token of the first one.',
    scenarios: [...scenarios('AUTH', [1, 2]), ...scenarios('SEC', [23, 24, 25])],
  },
  {
    id: 'administration',
    title: 'Administration rights',
    description:
      'A regular user is refused when trying to list, read, block, delete or create users, to ' +
      'become the owner or to switch registration on.',
    scenarios: scenarios('SEC', [22]),
  },
  {
    id: 'information-leaks',
    title: 'Selected error answers',
    description:
      'A fixed list of error answers is checked for stack traces, file paths and SQL. Other ' +
      'error answers are not covered.',
    scenarios: scenarios('SEC', [26]),
  },
];
