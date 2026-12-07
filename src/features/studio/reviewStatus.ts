import { SITE } from '../../config/site.ts'

export interface PullSummary {
  number: number
  title: string
  url: string
  state: 'open' | 'closed' | 'merged'
  updatedAt: string
}

interface SearchResponse {
  items: {
    number: number
    title: string
    html_url: string
    state: 'open' | 'closed'
    updated_at: string
    pull_request?: { merged_at: string | null }
  }[]
}

/**
 * Looks up Pull Requests mentioning an entry id through GitHub's public search API.
 * Anonymous and read-only: no token is used, so it is rate-limited and may fail.
 */
export async function findPullRequests(term: string, signal?: AbortSignal): Promise<PullSummary[]> {
  const q = `repo:${SITE.repository} is:pr ${term} in:title,body`
  const response = await fetch(`https://api.github.com/search/issues?per_page=10&q=${encodeURIComponent(q)}`, {
    headers: { Accept: 'application/vnd.github+json' },
    signal,
  })
  if (!response.ok) throw new Error(`GitHub API responded ${response.status}`)
  const data = (await response.json()) as SearchResponse
  return data.items.map((item) => ({
    number: item.number,
    title: item.title,
    url: item.html_url,
    state: item.pull_request?.merged_at ? 'merged' : item.state,
    updatedAt: item.updated_at,
  }))
}
