import { Fragment, useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { Icon } from '../components/Icon.tsx'
import { useDocumentTitle, useLang } from '../components/hooks.ts'
import { EmptyState } from '../components/ui.tsx'
import { EntryCard } from '../features/catalog/EntryCard.tsx'
import { matchesFilters, parseList, toggleValue } from '../features/catalog/filters.ts'
import { createSearchIndex } from '../features/catalog/search.ts'
import { SITE } from '../config/site.ts'
import { CONTENT } from '../lib/content.ts'
import { pick } from '../lib/localize.ts'
import { primaryName } from '../lib/names.ts'
import { useHoverPreviewEnabled } from '../stores/preferences.ts'
import type { Locale } from '../schema/common.ts'
import type { Entry } from '../schema/entry.ts'

const searchIndex = createSearchIndex(CONTENT.entries)
const collators = {
  'zh-TW': new Intl.Collator('zh-Hant-TW'),
  en: new Intl.Collator('en', { sensitivity: 'base' }),
}

/**
 * Catalogue home. Search text and filters live in the URL, so returning from an entry
 * (browser back) restores them; scroll position is restored by the router.
 */
export default function HomePage() {
  const { t } = useTranslation()
  const lang = useLang()
  const hoverPreview = useHoverPreviewEnabled()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const eraParam = params.get('era') ?? ''
  const catParam = params.get('cat') ?? ''
  const eras = parseList(eraParam)
  const categories = parseList(catParam)
  useDocumentTitle()

  const results = useMemo(() => {
    const filters = { eras: parseList(eraParam), categories: parseList(catParam) }
    const byId = new Map(CONTENT.entries.map((e) => [e.id, e]))
    if (query.trim()) {
      return searchIndex
        .search(query)
        .map((id) => byId.get(id))
        .filter((e): e is Entry => e !== undefined && matchesFilters(e, filters))
    }
    // The featured category (the site's focus) comes first, then everything else; each by name.
    const featured = (e: Entry) => (e.categories.includes(SITE.featuredCategory) ? 0 : 1)
    return CONTENT.entries
      .filter((e) => matchesFilters(e, filters))
      .sort((a, b) => featured(a) - featured(b) || collators[SITE.primaryNameLocale].compare(primaryName(a.name), primaryName(b.name)))
  }, [query, eraParam, catParam])

  const update = (key: 'q' | 'era' | 'cat', value: string) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }
  const toggle = (key: 'era' | 'cat', list: string[], value: string) => update(key, toggleValue(list, value).join(','))
  const hasFilters = Boolean(query || eras.length || categories.length)
  const featuredCategory = CONTENT.taxonomy.categories.find((c) => c.id === SITE.featuredCategory)

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="sr-only">{t('catalog.title')}</h1>
      <div className="grid gap-4">
        <label className="relative block">
          <span className="sr-only">{t('catalog.searchLabel')}</span>
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            className="input h-11 pl-10 text-base"
            placeholder={t('catalog.searchPlaceholder')}
            value={query}
            onChange={(e) => update('q', e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <div className="grid gap-2.5">
          <FilterGroup
            label={t('catalog.eras')}
            options={CONTENT.taxonomy.eras.map((e) => ({ id: e.id, label: pick(e.label, lang), title: pick(e.description, lang) }))}
            selected={eras}
            onToggle={(id) => toggle('era', eras, id)}
          />
          <FilterGroup
            label={t('catalog.categories')}
            options={CONTENT.taxonomy.categories.map((c) => ({
              id: c.id,
              label: pick(c.label, lang),
              title: pick(c.description, lang),
              group: c.id === SITE.featuredCategory ? undefined : t('catalog.backgroundGroup'),
            }))}
            selected={categories}
            onToggle={(id) => toggle('cat', categories, id)}
          />
        </div>
        <div className="flex items-center justify-between gap-3 text-sm text-muted">
          <p aria-live="polite">{t('catalog.results', { count: results.length })}</p>
          {hasFilters ? (
            <button type="button" className="btn" onClick={() => setParams({}, { replace: true, preventScrollReset: true })}>
              {t('catalog.clear')}
            </button>
          ) : null}
        </div>
      </div>

      {CONTENT.entries.length === 0 ? (
        <EmptyState title={t('catalog.emptyPublished')}>
          <p>{t('catalog.emptyPublishedHint')}</p>
        </EmptyState>
      ) : results.length === 0 ? (
        <EmptyState title={t('catalog.noResults')}>
          <p>{t('catalog.noResultsHint')}</p>
        </EmptyState>
      ) : hasFilters ? (
        <CardGrid entries={results} lang={lang} hoverPreview={hoverPreview} />
      ) : (
        <>
          <CatalogSection
            title={featuredCategory ? pick(featuredCategory.label, lang) : ''}
            intro={featuredCategory ? pick(featuredCategory.description, lang) : ''}
            entries={results.filter(isFeatured)}
            lang={lang}
            hoverPreview={hoverPreview}
          />
          <CatalogSection
            title={t('catalog.backgroundHeading')}
            intro={t('catalog.backgroundIntro')}
            entries={results.filter((e) => !isFeatured(e))}
            lang={lang}
            hoverPreview={hoverPreview}
          />
        </>
      )}
    </div>
  )
}

const isFeatured = (entry: Entry) => entry.categories.includes(SITE.featuredCategory)

function CardGrid({ entries, lang, hoverPreview }: { entries: Entry[]; lang: Locale; hoverPreview: boolean }) {
  return (
    <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
      {entries.map((entry) => (
        <EntryCard key={entry.id} entry={entry} lang={lang} hoverPreview={hoverPreview} />
      ))}
    </ul>
  )
}

/** One catalogue section: the site's focus (air combat) or the background material. */
function CatalogSection({ title, intro, entries, lang, hoverPreview }: { title: string; intro: string; entries: Entry[]; lang: Locale; hoverPreview: boolean }) {
  const id = useId()
  if (!entries.length) return null
  return (
    <section aria-labelledby={id} className="mt-8 first-of-type:mt-6">
      <h2 id={id} className="text-lg font-semibold tracking-tight">
        {title} <span className="text-sm font-normal text-muted">({entries.length})</span>
      </h2>
      {intro ? <p className="mt-0.5 max-w-3xl text-sm text-muted">{intro}</p> : null}
      <CardGrid entries={entries} lang={lang} hoverPreview={hoverPreview} />
    </section>
  )
}

function FilterGroup({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string
  options: { id: string; label: string; title: string; group?: string }[]
  selected: string[]
  onToggle: (id: string) => void
}) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id} className="flex flex-wrap items-center gap-1.5">
      <span id={id} className="w-full text-xs font-medium text-muted sm:mr-1 sm:w-12">
        {label}
      </span>
      {options.map((option, i) => (
        <Fragment key={option.id}>
          {option.group && option.group !== options[i - 1]?.group ? (
            <span className="ml-2 text-xs text-muted" aria-hidden="true">
              {option.group}:
            </span>
          ) : null}
          <button
            key={option.id}
            type="button"
            className="chip"
            title={option.title}
            aria-pressed={selected.includes(option.id)}
            onClick={() => onToggle(option.id)}
          >
            {option.label}
          </button>
        </Fragment>
      ))}
    </div>
  )
}
