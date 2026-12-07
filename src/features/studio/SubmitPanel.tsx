import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from '../../components/Icon.tsx'
import { editFileUrl, entryFilePath, MAX_PREFILL_URL_LENGTH, newFileUrl, newIssueUrl, pullRequestSearchUrl } from '../../lib/github.ts'
import { pick } from '../../lib/localize.ts'
import type { Locale } from '../../schema/common.ts'
import type { Entry } from '../../schema/entry.ts'
import { findPullRequests, type PullSummary } from './reviewStatus.ts'
import { serializeEntry } from './template.ts'

type Lookup = { state: 'idle' | 'loading' | 'error' } | { state: 'done'; pulls: PullSummary[] }

/**
 * Submission without tokens: download/copy the file, then open GitHub's own editor, which
 * forks the repository and proposes a Pull Request for contributors without write access.
 */
export function SubmitPanel({ entry, baseId, errorCount, lang }: { entry: Entry; baseId?: string; errorCount: number; lang: Locale }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  const [lookup, setLookup] = useState<Lookup>({ state: 'idle' })
  const json = serializeEntry(entry)
  const path = entryFilePath(entry.id || 'new-entry')
  const prefill = newFileUrl(path, json)
  const tooLong = prefill.length > MAX_PREFILL_URL_LENGTH
  const blocked = errorCount > 0

  const download = () => {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${entry.id || 'new-entry'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }
  const checkStatus = async () => {
    setLookup({ state: 'loading' })
    try {
      setLookup({ state: 'done', pulls: await findPullRequests(entry.id) })
    } catch {
      setLookup({ state: 'error' })
    }
  }

  const step = 'card grid gap-2 p-4'
  return (
    <div className="grid gap-4">
      <section className={step}>
        <h3 className="font-semibold">{t('studio.submit.step1')}</h3>
        {blocked ? <p className="text-sm text-danger">{t('studio.submit.blocked')}</p> : <p className="text-sm text-success">{t('studio.validation.ok')}</p>}
      </section>
      <section className={step}>
        <h3 className="font-semibold">{t('studio.submit.step2')}</h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={download}>
            {t('studio.submit.download')}
          </button>
          <button type="button" className="btn" onClick={() => void copy()}>
            {copied ? t('studio.submit.copied') : t('studio.submit.copy')}
          </button>
        </div>
        <details className="text-sm">
          <summary className="cursor-pointer text-muted">{path}</summary>
          <pre className="mt-2 max-h-80 overflow-auto rounded bg-surface-2 p-3 text-xs">{json}</pre>
        </details>
      </section>
      <section className={step}>
        <h3 className="font-semibold">{t('studio.submit.step3')}</h3>
        <p className="text-sm text-muted">{t('studio.submit.githubHelp', { id: entry.id })}</p>
        {tooLong && !baseId ? <p className="text-sm text-warning-ink">{t('studio.submit.tooLong')}</p> : null}
        <div className="flex flex-wrap gap-2">
          <a
            className={`btn btn-primary ${blocked ? 'pointer-events-none opacity-50' : ''}`}
            aria-disabled={blocked}
            href={baseId ? editFileUrl(entryFilePath(baseId)) : tooLong ? newFileUrl(path, '') : prefill}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => void copy()}
          >
            {baseId ? t('studio.submit.openEdit') : t('studio.submit.openNew')}
            <Icon name="external" className="size-4" />
          </a>
          <a
            className="btn"
            href={newIssueUrl('content_proposal.yml', `[投稿] ${pick(entry.name, lang) || entry.id}`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('studio.submit.openIssue')}
          </a>
        </div>
        <p className="text-xs text-muted">{t('studio.submit.manual')}</p>
      </section>
      <section className={step}>
        <h3 className="font-semibold">{t('studio.submit.step4')}</h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" disabled={!entry.id || lookup.state === 'loading'} onClick={() => void checkStatus()}>
            {t('studio.submit.checkStatus')}
          </button>
          <a className="btn" href={pullRequestSearchUrl(entry.id)} target="_blank" rel="noopener noreferrer">
            {t('studio.submit.openSearch')}
          </a>
        </div>
        {lookup.state === 'error' ? <p className="text-sm text-warning-ink">{t('studio.submit.statusError')}</p> : null}
        {lookup.state === 'done' ? (
          lookup.pulls.length ? (
            <ul className="grid gap-1 text-sm">
              {lookup.pulls.map((pull) => (
                <li key={pull.number}>
                  <a className="link" href={pull.url} target="_blank" rel="noopener noreferrer">
                    #{pull.number} {pull.title}
                  </a>{' '}
                  <span className="text-muted">· {t(`studio.submit.state.${pull.state}`)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">{t('studio.submit.statusNone', { id: entry.id })}</p>
          )
        ) : null}
      </section>
    </div>
  )
}
