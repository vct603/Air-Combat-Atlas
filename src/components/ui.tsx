import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { localize } from '../lib/localize.ts'
import type { EntryStatus, LocalizedText } from '../schema/common.ts'
import { useLang } from './hooks.ts'

/** Localized text with a correct `lang` attribute, including when falling back. */
export function Text({ value, as: Tag = 'span', className }: { value: LocalizedText; as?: 'span' | 'p' | 'div'; className?: string }) {
  const lang = useLang()
  const result = localize(value, lang)
  return (
    <Tag lang={result.lang === 'zh-TW' ? 'zh-Hant-TW' : 'en'} className={className}>
      {result.text}
    </Tag>
  )
}

const STATUS_STYLES: Record<EntryStatus, string> = {
  draft: 'bg-warning-bg text-warning-ink border-warning-ink/30',
  review: 'bg-surface-2 text-accent border-accent/40',
  published: 'bg-surface-2 text-success border-success/40',
  archived: 'bg-surface-2 text-muted border-line',
}

export function StatusBadge({ status, className = '' }: { status: EntryStatus; className?: string }) {
  const { t } = useTranslation()
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-medium ${STATUS_STYLES[status]} ${className}`}>
      {t(`status.${status}`)}
    </span>
  )
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card mx-auto my-10 max-w-lg p-8 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {children ? <div className="mt-2 text-sm text-muted">{children}</div> : null}
    </div>
  )
}

export function Section({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="mb-3 text-lg font-semibold">
        {title}
      </h2>
      {children}
    </section>
  )
}

/** Collapsible section built on <details>, so it works with keyboard and without JavaScript. */
export function Collapsible({ title, children, open = true }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group mt-8 border-t border-line pt-4">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-lg font-semibold [&::-webkit-details-marker]:hidden">
        <h2>{title}</h2>
        <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  )
}

export function PageLoading() {
  const { t } = useTranslation()
  return (
    <div role="status" className="flex min-h-[40vh] items-center justify-center text-muted">
      {t('common.loading')}
    </div>
  )
}
