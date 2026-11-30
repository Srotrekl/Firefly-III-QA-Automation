// Small building blocks of the page. Every text that comes from data goes through escapeHtml.
import { noValue } from '../format.ts';
import type { GroupResult } from '../model.ts';

const entities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(text: string | number): string {
  return String(text).replace(/[&<>"']/g, (character) => entities[character]);
}

export type IconName = 'passed' | 'failed' | 'incomplete' | 'none' | 'running';

// the shapes differ, so a state can be recognised without colour
const iconPaths: Record<IconName, string> = {
  passed: '<circle cx="8" cy="8" r="6.5"/><path d="m5 8.2 2.1 2.1L11.2 6"/>',
  failed: '<circle cx="8" cy="8" r="6.5"/><path d="m5.6 5.6 4.8 4.8m0-4.8-4.8 4.8"/>',
  incomplete: '<path d="M8 1.8 15 14H1z"/><path d="M8 6.2v3.6m0 2v.1"/>',
  none: '<circle cx="8" cy="8" r="6.5" stroke-dasharray="3 2.1"/>',
  running: '<circle cx="8" cy="8" r="6.5"/><path d="M8 4.5V8l2.6 1.6"/>',
};

export function icon(name: IconName): string {
  return `<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">${iconPaths[name]}</svg>`;
}

/** Icon plus text: a state is never shown by colour alone. */
export function state(name: IconName, text: string): string {
  return `<span class="state state-${name}">${icon(name)}<span>${escapeHtml(text)}</span></span>`;
}

const resultStates: Record<GroupResult, [IconName, string]> = {
  passed: ['passed', 'Passed'],
  failed: ['failed', 'Failed'],
  incomplete: ['incomplete', 'Incomplete'],
  'no-tests': ['none', 'No tests yet'],
};

export function resultState(result: GroupResult): string {
  return state(...resultStates[result]);
}

export function emptyState(message: string): string {
  return `<p class="empty">${icon('none')}<span>${escapeHtml(message)}</span></p>`;
}

export function link(href: string | null, text: string): string {
  return href
    ? `<a href="${escapeHtml(href)}">${escapeHtml(text)}</a>`
    : `<span>${escapeHtml(text || noValue)}</span>`;
}

export function section(id: string, title: string, intro: string, body: string): string {
  return `<section class="section" aria-labelledby="${id}-title" id="${id}">
  <div class="section-head">
    <h2 id="${id}-title">${escapeHtml(title)}</h2>
    ${intro ? `<p>${intro}</p>` : ''}
  </div>
  ${body}
</section>`;
}
