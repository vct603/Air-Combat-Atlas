import { GITHUB_URL, SITE } from '../config/site.ts'

/** Links into the project's GitHub repository. No tokens are ever used in the browser. */

export function entryFilePath(id: string) {
  return `src/data/entries/${id}.json`
}

export function newIssueUrl(template: string, title: string, extra: Record<string, string> = {}) {
  const params = new URLSearchParams({ template, title, ...extra })
  return `${GITHUB_URL}/issues/new?${params.toString()}`
}

export function correctionIssueUrl(entryId: string, entryName: string) {
  return newIssueUrl('content_correction.yml', `[更正] ${entryName} (${entryId})`, { entry: entryId })
}

/** GitHub's "create new file" page, prefilled. Non-collaborators are guided to fork + PR. */
export function newFileUrl(path: string, content: string) {
  const params = new URLSearchParams({ filename: path, value: content })
  return `${GITHUB_URL}/new/${SITE.defaultBranch}?${params.toString()}`
}

export function editFileUrl(path: string) {
  return `${GITHUB_URL}/edit/${SITE.defaultBranch}/${path}`
}

export function pullRequestSearchUrl(term: string) {
  const params = new URLSearchParams({ q: `is:pr ${term}` })
  return `${GITHUB_URL}/pulls?${params.toString()}`
}

/** Practical upper bound for a prefilled URL before browsers or GitHub reject it. */
export const MAX_PREFILL_URL_LENGTH = 8000
