import { useTranslation } from 'react-i18next'
import { Icon } from '../../components/Icon.tsx'
import type { StudioIssue } from './validate.ts'

export function ValidationPanel({ issues }: { issues: StudioIssue[] }) {
  const { t } = useTranslation()
  const errors = issues.filter((i) => i.level === 'error')
  const warnings = issues.filter((i) => i.level === 'warning')
  return (
    <section aria-labelledby="validation-title" className="card p-4">
      <h2 id="validation-title" className="font-semibold">
        {t('studio.validation.title')}
      </h2>
      <p className="mt-1 text-sm" aria-live="polite">
        {issues.length === 0 ? (
          <span className="inline-flex items-center gap-1 text-success">
            <Icon name="check" className="size-4" />
            {t('studio.validation.ok')}
          </span>
        ) : (
          t('studio.validation.summary', { errors: errors.length, warnings: warnings.length })
        )}
      </p>
      {issues.length ? (
        <ul className="mt-3 grid max-h-[50vh] gap-2 overflow-auto text-sm">
          {[...errors, ...warnings].map((issue, i) => (
            <li key={i} className={`rounded border-l-4 bg-surface-2 px-2 py-1.5 ${issue.level === 'error' ? 'border-danger' : 'border-warning-ink/50'}`}>
              <span className={`mr-1 text-xs font-semibold ${issue.level === 'error' ? 'text-danger' : 'text-warning-ink'}`}>
                {issue.level === 'error' ? '✕' : '!'}
              </span>
              {issue.path ? <code className="mr-1 text-xs text-muted">{issue.path}</code> : null}
              {issue.message}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-3 text-xs text-muted">{t('studio.validation.note')}</p>
    </section>
  )
}
