// Decides which results of a CI run may be uploaded. Artifacts of a public repository can be
// downloaded by other people, so they pass the same check as the report on the web.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { DashboardData } from './model.ts';
import { isSensitive } from './report-content.ts';

export interface ArtifactDecision {
  /** the Playwright HTML report */
  report: boolean;
  /** the folder of the built dashboard */
  dashboard: boolean;
}

/** False whenever something cannot be checked. */
function passes(check: () => boolean): boolean {
  try {
    return check();
  } catch {
    return false;
  }
}

export function checkArtifacts(site: string): ArtifactDecision {
  return {
    // the decision the build already made for the web, see report-gate.ts
    report: passes(() => {
      const data = JSON.parse(readFileSync(path.join(site, 'data.json'), 'utf8')) as DashboardData;
      return data.fullReport.available;
    }),
    dashboard: passes(() => {
      const files = readdirSync(site, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => path.join(entry.parentPath, entry.name));
      return (
        files.length > 0 &&
        files
          .filter((file) => !file.endsWith('.png'))
          .every((file) => !isSensitive(readFileSync(file, 'utf8')))
      );
    }),
  };
}
