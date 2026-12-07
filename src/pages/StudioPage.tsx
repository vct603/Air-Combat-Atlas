import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { useDocumentTitle, useLang } from '../components/hooks.ts'
import { EmptyState } from '../components/ui.tsx'
import { SITE } from '../config/site.ts'
import candidateIndex from '../data/candidates.json'
import { useDrafts } from '../features/studio/drafts.ts'
import { EntryEditor } from '../features/studio/EntryEditor.tsx'
import { PreviewPanel } from '../features/studio/PreviewPanel.tsx'
import { SubmitPanel } from '../features/studio/SubmitPanel.tsx'
import { entryFromCandidate, entryFromImport, newEntryTemplate, sanitizeDeep } from '../features/studio/template.ts'
import { validateDraft } from '../features/studio/validate.ts'
import { ValidationPanel } from '../features/studio/ValidationPanel.tsx'
import { CONTENT, getEntryById } from '../lib/content.ts'
import { pick } from '../lib/localize.ts'
import { entryLabel } from '../lib/names.ts'
import { candidateIndexSchema } from '../schema/candidates.ts'

const TABS = ['edit', 'preview', 'submit'] as const
type Tab = (typeof TABS)[number]

const candidates = candidateIndexSchema
  .parse(candidateIndex)
  .candidates.filter((c) => c.status === 'candidate' || c.status === 'researching')

/** Atlas Studio: form-based contribution tool, fully independent of the public pages. */
export default function StudioPage() {
  const { t } = useTranslation()
  const lang = useLang()
  useDocumentTitle(t('studio.title'))
  const { drafts, activeKey, create, update, remove, setActive, saveError, lastSaved } = useDrafts()
  const [tab, setTab] = useState<Tab>('edit')
  const [importError, setImportError] = useState<string | null>(null)
  const [params, setParams] = useSearchParams()
  const fileInput = useRef<HTMLInputElement>(null)
  const active = activeKey ? drafts[activeKey] : undefined

  // /studio?edit=<id> opens (or reuses) a draft of an existing entry.
  const editId = params.get('edit')
  useEffect(() => {
    if (!editId) return
    const existing = Object.values(useDrafts.getState().drafts).find((d) => d.baseId === editId)
    const entry = getEntryById(editId)
    if (existing) setActive(existing.key)
    else if (entry) create(sanitizeDeep(structuredClone(entry)), entry.id)
    setParams({}, { replace: true })
  }, [editId, create, setActive, setParams])

  const validation = useMemo(() => (active ? validateDraft(active.entry, lang, active.baseId) : null), [active, lang])
  const errorCount = validation?.issues.filter((i) => i.level === 'error').length ?? 0
  const draftList = Object.values(drafts).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  if (!SITE.studioEnabled) {
    return (
      <div className="px-4 py-8">
        <EmptyState title={t('studio.closed')}>
          <p>{t('studio.closedHint')}</p>
        </EmptyState>
      </div>
    )
  }

  const importFile = async (file: File) => {
    try {
      const entry = entryFromImport(JSON.parse(await file.text()))
      create(entry, CONTENT.entries.some((e) => e.id === entry.id) ? entry.id : undefined)
      setImportError(null)
    } catch (error) {
      setImportError(t('studio.importError', { message: (error as Error).message }))
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="text-2xl font-bold tracking-tight">{t('studio.title')}</h1>
      <p className="mt-1 max-w-3xl text-muted">{t('studio.intro')}</p>
      <p className="mt-3 max-w-3xl rounded-md border border-line bg-surface-2 px-3 py-2 text-sm text-muted">{t('studio.limits')}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[16rem_1fr]">
        <aside className="grid content-start gap-4">
          <div className="card grid gap-2 p-3">
            <button type="button" className="btn btn-primary" onClick={() => create(newEntryTemplate())}>
              + {t('studio.newEntry')}
            </button>
            <label className="grid gap-1 text-sm">
              <span className="text-xs text-muted">{t('studio.editExisting')}</span>
              <select
                className="input"
                value=""
                onChange={(e) => {
                  const entry = getEntryById(e.target.value)
                  if (entry) create(sanitizeDeep(structuredClone(entry)), entry.id)
                }}
              >
                <option value="">{t('studio.chooseEntry')}</option>
                {CONTENT.entries.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entryLabel(entry.name)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <span className="text-xs text-muted">{t('studio.fromCandidate')}</span>
              <select
                className="input"
                value=""
                onChange={(e) => {
                  const candidate = candidates.find((c) => c.id === e.target.value)
                  if (candidate) create(entryFromCandidate(candidate))
                }}
              >
                <option value="">{t('studio.chooseCandidate')}</option>
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {pick(c.name, lang)}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
              {t('studio.import')}
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void importFile(file)
                e.target.value = ''
              }}
            />
            {importError ? <p className="text-xs text-danger">{importError}</p> : null}
          </div>
          <nav aria-label={t('studio.drafts')} className="card p-3">
            <h2 className="mb-2 text-sm font-semibold">{t('studio.drafts')}</h2>
            {draftList.length === 0 ? <p className="text-sm text-muted">{t('studio.noDrafts')}</p> : null}
            <ul className="grid gap-1">
              {draftList.map((draft) => (
                <li key={draft.key} className="flex items-center gap-1">
                  <button
                    type="button"
                    className={`flex-1 truncate rounded px-2 py-1.5 text-left text-sm hover:bg-surface-2 ${draft.key === activeKey ? 'bg-surface-2 font-medium text-accent' : ''}`}
                    aria-current={draft.key === activeKey ? 'true' : undefined}
                    onClick={() => setActive(draft.key)}
                  >
                    {pick(draft.entry.name, lang) || draft.entry.id || t('studio.untitled')}
                  </button>
                  <button
                    type="button"
                    className="btn-icon size-7 text-xs text-muted"
                    aria-label={`${t('studio.delete')} ${pick(draft.entry.name, lang)}`}
                    onClick={() => window.confirm(t('studio.deleteConfirm')) && remove(draft.key)}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        {active && validation ? (
          <div className="grid min-w-0 gap-4 xl:grid-cols-[1fr_20rem]">
            <div className="min-w-0">
              <div role="tablist" aria-label={t('studio.title')} className="mb-4 flex gap-1 border-b border-line">
                {TABS.map((name) => (
                  <button
                    key={name}
                    type="button"
                    role="tab"
                    id={`tab-${name}`}
                    aria-selected={tab === name}
                    aria-controls={`panel-${name}`}
                    className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === name ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'}`}
                    onClick={() => setTab(name)}
                  >
                    {t(`studio.tabs.${name}`)}
                  </button>
                ))}
              </div>
              <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
                {tab === 'edit' ? <EntryEditor entry={active.entry} onChange={(entry) => update(active.key, entry)} lang={lang} /> : null}
                {tab === 'preview' ? <PreviewPanel entry={validation.entry ?? active.entry} lang={lang} /> : null}
                {tab === 'submit' ? (
                  <SubmitPanel entry={validation.entry ?? active.entry} baseId={active.baseId} errorCount={errorCount} lang={lang} />
                ) : null}
              </div>
            </div>
            <div className="grid content-start gap-2 xl:sticky xl:top-20 xl:self-start">
              <ValidationPanel issues={validation.issues} />
              <p className={`text-xs ${saveError ? 'text-danger' : 'text-muted'}`} aria-live="polite">
                {saveError
                  ? t('studio.saveFailed')
                  : lastSaved
                    ? t('studio.savedAt', { time: new Date(lastSaved).toLocaleTimeString(lang) })
                    : null}
              </p>
            </div>
          </div>
        ) : (
          <EmptyState title={t('studio.noDrafts')}>
            <p>{t('studio.newEntry')} · {t('studio.editExisting')} · {t('studio.fromCandidate')}</p>
          </EmptyState>
        )}
      </div>
    </div>
  )
}
