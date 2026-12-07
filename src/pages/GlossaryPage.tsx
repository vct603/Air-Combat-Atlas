import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { Markdown } from '../components/Markdown.tsx'
import { useDocumentTitle, useLang } from '../components/hooks.ts'
import { EmptyState, StatusBadge } from '../components/ui.tsx'
import { normalizeQuery } from '../features/catalog/search.ts'
import { CONTENT, getEntryById, getTerm, isPreview } from '../lib/content.ts'
import { localize, otherLocale, pick } from '../lib/localize.ts'
import { primaryName } from '../lib/names.ts'

export default function GlossaryPage() {
  const { t } = useTranslation()
  const lang = useLang()
  const location = useLocation()
  const [query, setQuery] = useState('')
  useDocumentTitle(t('glossary.title'))

  const collator = useMemo(() => new Intl.Collator(lang === 'zh-TW' ? 'zh-Hant-TW' : 'en'), [lang])
  const terms = useMemo(() => {
    const q = normalizeQuery(query)
    return CONTENT.glossary
      .filter((term) => {
        if (!q) return true
        const haystack = [term.term['zh-TW'], term.term.en, ...term.aliases].map(normalizeQuery)
        return haystack.some((value) => value.includes(q))
      })
      .sort((a, b) => collator.compare(pick(a.term, lang), pick(b.term, lang)))
  }, [query, lang, collator])

  // Scroll to #term anchors after render (links from entry pages).
  useEffect(() => {
    if (!location.hash) return
    document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView()
  }, [location.hash])

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="text-2xl font-bold tracking-tight">{t('glossary.title')}</h1>
      <p className="mt-1 text-muted">{t('glossary.intro')}</p>
      <label className="mt-4 block">
        <span className="sr-only">{t('glossary.search')}</span>
        <input type="search" className="input" placeholder={t('glossary.search')} value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      {CONTENT.glossary.length === 0 ? (
        <EmptyState title={t('glossary.empty')} />
      ) : terms.length === 0 ? (
        <EmptyState title={t('glossary.noMatch')} />
      ) : (
        <dl className="mt-6 divide-y divide-line">
          {terms.map((term) => {
            const name = localize(term.term, lang)
            const definition = localize(term.definition, lang)
            const related = term.relatedEntries.map(getEntryById).filter((e) => e !== undefined)
            const relatedTerms = term.relatedTerms.map(getTerm).filter((x) => x !== undefined)
            return (
              <div key={term.id} id={term.id} className="scroll-mt-20 py-5">
                <dt className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-lg font-semibold" lang={name.lang === 'zh-TW' ? 'zh-Hant-TW' : 'en'}>
                    {name.text}
                  </span>
                  <span className="text-sm text-muted">{pick(term.term, otherLocale(lang))}</span>
                  {term.aliases.length ? <span className="text-sm text-muted">· {term.aliases.join('、')}</span> : null}
                  {isPreview ? <StatusBadge status={term.status} /> : null}
                </dt>
                <dd className="mt-1">
                  <Markdown lang={definition.lang === 'zh-TW' ? 'zh-Hant-TW' : 'en'}>{definition.text}</Markdown>
                  {related.length || relatedTerms.length ? (
                    <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      {related.length ? (
                        <span>
                          <span className="text-muted">{t('glossary.relatedEntries')}: </span>
                          {related.map((e, i) => (
                            <span key={e.id}>
                              {i > 0 ? '、' : ''}
                              <Link className="link" to={`/maneuver/${e.slug}`}>
                                {primaryName(e.name)}
                              </Link>
                            </span>
                          ))}
                        </span>
                      ) : null}
                      {relatedTerms.length ? (
                        <span>
                          <span className="text-muted">{t('glossary.relatedTerms')}: </span>
                          {relatedTerms.map((x, i) => (
                            <span key={x.id}>
                              {i > 0 ? '、' : ''}
                              <a className="link" href={`#${x.id}`}>
                                {pick(x.term, lang)}
                              </a>
                            </span>
                          ))}
                        </span>
                      ) : null}
                    </p>
                  ) : null}
                  {term.references.length ? (
                    <p className="mt-1 text-xs text-muted">
                      {term.references.map((r) => `${r.author}, ${r.title}${r.year ? ` (${r.year})` : ''}`).join('；')}
                    </p>
                  ) : null}
                </dd>
              </div>
            )
          })}
        </dl>
      )}
    </div>
  )
}
