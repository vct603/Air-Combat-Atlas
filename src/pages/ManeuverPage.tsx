import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { Icon } from '../components/Icon.tsx'
import { Markdown } from '../components/Markdown.tsx'
import { useDocumentTitle, useLang } from '../components/hooks.ts'
import { Collapsible, EmptyState, Section, StatusBadge } from '../components/ui.tsx'
import { SITE } from '../config/site.ts'
import { EntryCard } from '../features/catalog/EntryCard.tsx'
import { ManeuverViewer } from '../features/viewer/ManeuverViewer.tsx'
import { StaticIllustration } from '../features/viewer/StaticIllustration.tsx'
import { CONTENT, getEntryById, getEntryBySlug, getTerm, isPreview } from '../lib/content.ts'
import { correctionIssueUrl } from '../lib/github.ts'
import { localize, pick } from '../lib/localize.ts'
import { entryLabel, entryName, nameLang } from '../lib/names.ts'
import type { Locale, LocalizedText } from '../schema/common.ts'
import type { Entry } from '../schema/entry.ts'

function LocalizedMarkdown({ value, lang }: { value: LocalizedText; lang: Locale }) {
  const { t } = useTranslation()
  const result = localize(value, lang)
  if (!result.text.trim()) return <p className="text-muted">{t('entry.emptySection')}</p>
  return (
    <>
      {result.isFallback ? (
        <p className="mb-2 text-xs text-muted">{t('entry.fallbackLanguage', { lang: t(`lang.${result.lang}`) })}</p>
      ) : null}
      <Markdown lang={result.lang === 'zh-TW' ? 'zh-Hant-TW' : 'en'}>{result.text}</Markdown>
    </>
  )
}

function BackLink() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const fromCatalog = (location.state as { fromCatalog?: boolean } | null)?.fromCatalog
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-1 text-sm text-muted hover:text-accent"
      onClick={(event) => {
        // Going back restores the catalogue's search, filters and scroll position.
        if (fromCatalog) {
          event.preventDefault()
          void navigate(-1)
        }
      }}
    >
      <Icon name="chevronLeft" className="size-4" />
      {t('entry.back')}
    </Link>
  )
}

function Taxonomy({ entry, lang }: { entry: Entry; lang: Locale }) {
  const { t } = useTranslation()
  const eras = CONTENT.taxonomy.eras.filter((e) => entry.eras.includes(e.id))
  const categories = CONTENT.taxonomy.categories.filter((c) => entry.categories.includes(c.id))
  return (
    <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
      <div className="flex flex-wrap items-center gap-1.5">
        <dt className="text-muted">{t('entry.eras')}</dt>
        {eras.map((e) => (
          <dd key={e.id}>
            <Link className="link" to={`/?era=${e.id}`}>
              {pick(e.label, lang)}
            </Link>
          </dd>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <dt className="text-muted">{t('entry.categories')}</dt>
        {categories.map((c) => (
          <dd key={c.id}>
            <Link className="link" to={`/?cat=${c.id}`}>
              {pick(c.label, lang)}
            </Link>
          </dd>
        ))}
      </div>
    </dl>
  )
}

export default function ManeuverPage() {
  const { t } = useTranslation()
  const lang = useLang()
  const { slug = '' } = useParams()
  const entry = getEntryBySlug(slug)
  useDocumentTitle(entry ? entryLabel(entry.name) : t('entry.notFound'))

  if (!entry) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <EmptyState title={t('entry.notFound')}>
          <p>{t('entry.notFoundHint')}</p>
          <p className="mt-4">
            <Link className="btn" to="/">
              {t('entry.back')}
            </Link>
          </p>
        </EmptyState>
      </div>
    )
  }

  const { primary: name, secondary } = entryName(entry.name)
  const related = entry.related.map(getEntryById).filter((e): e is Entry => Boolean(e))
  const terms = entry.glossaryTerms.map(getTerm).filter((term) => term !== undefined)

  return (
    <article className="mx-auto max-w-5xl px-4 py-6">
      <BackLink />
      <header className="mt-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 lang={nameLang(name)} className="text-2xl font-bold tracking-tight sm:text-3xl">
            {name.text}
          </h1>
          {isPreview ? <StatusBadge status={entry.status} /> : null}
          {!entry.categories.includes(SITE.featuredCategory) ? (
            <span className="rounded border border-line px-1.5 py-0.5 text-xs font-medium text-muted" title={t('catalog.backgroundIntro')}>
              {t('entry.backgroundLabel')}
            </span>
          ) : null}
          {!entry.animation ? (
            <span className="rounded border border-line px-1.5 py-0.5 text-xs font-medium text-muted">{t('entry.staticLabel')}</span>
          ) : null}
        </div>
        {secondary ? (
          <p lang={nameLang(secondary)} className="text-lg text-muted">
            {secondary.text}
          </p>
        ) : null}
        {entry.aliases.length ? (
          <p className="mt-1 text-sm text-muted">
            {t('entry.aliases')}: {entry.aliases.join('、')}
          </p>
        ) : null}
        <Taxonomy entry={entry} lang={lang} />
      </header>

      <div className="mt-5">
        {entry.animation ? <ManeuverViewer entry={entry} lang={lang} /> : <StaticIllustration entry={entry} lang={lang} />}
        {entry.animation ? <p className="mt-2 text-xs text-muted">{t('entry.disclaimer')}</p> : null}
      </div>

      {entry.aiAssisted ? (
        <p className="mt-4 flex items-start gap-2 rounded-md border border-line bg-surface-2 px-3 py-2 text-sm text-muted">
          <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
          {t('entry.aiAssisted')}
        </p>
      ) : null}

      {isPreview && entry.reviewNotes ? (
        <aside className="mt-4 rounded-md border border-warning-ink/30 bg-warning-bg px-3 py-2 text-sm text-warning-ink">
          <p className="font-semibold">{t('entry.reviewNotes')}</p>
          <p className="mt-1 whitespace-pre-line">{entry.reviewNotes}</p>
        </aside>
      ) : null}

      <Section title={t('entry.description')} id="overview">
        <LocalizedMarkdown value={entry.description} lang={lang} />
      </Section>
      <Collapsible title={t('entry.history')}>
        <LocalizedMarkdown value={entry.history} lang={lang} />
      </Collapsible>
      <Collapsible title={t('entry.principles')}>
        <LocalizedMarkdown value={entry.principles} lang={lang} />
      </Collapsible>

      {terms.length ? (
        <Section title={t('entry.glossary')} id="terms">
          <ul className="flex flex-wrap gap-2">
            {terms.map((term) => (
              <li key={term.id}>
                <Link className="chip" to={`/glossary#${term.id}`}>
                  {pick(term.term, lang)}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {related.length ? (
        <Section title={t('entry.related')} id="related">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {related.map((r) => (
              <EntryCard key={r.id} entry={r} lang={lang} hoverPreview={false} />
            ))}
          </ul>
        </Section>
      ) : null}

      <Section title={t('entry.references')} id="references">
        {entry.references.length ? (
          <ol className="grid list-decimal gap-3 pl-5 text-sm">
            {entry.references.map((ref) => (
              <li key={ref.id}>
                <span>
                  {ref.author}. {ref.url ? (
                    <a className="link" href={ref.url} target="_blank" rel="noopener noreferrer nofollow">
                      {ref.title}
                    </a>
                  ) : (
                    <cite>{ref.title}</cite>
                  )}
                  {ref.year ? ` (${ref.year})` : ''}
                  {ref.publication ? `. ${ref.publication}` : ''}.
                </span>
                <span className="block text-muted">
                  {t('entry.claim')}: {ref.claim}
                  {ref.accessed ? ` · ${t('entry.accessed')} ${ref.accessed}` : ''}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-danger">{t('entry.noReferences')}</p>
        )}
      </Section>

      <Collapsible title={t('entry.licenses')} open={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-1 pr-3 font-medium">{t('entry.asset')}</th>
                <th className="py-1 pr-3 font-medium">{t('entry.license')}</th>
                <th className="py-1 pr-3 font-medium">{t('entry.author')}</th>
                <th className="py-1 font-medium">{t('entry.source')}</th>
              </tr>
            </thead>
            <tbody>
              {entry.licenses.map((record, i) => (
                <tr key={i} className="border-t border-line align-top">
                  <td className="py-1.5 pr-3">{record.asset}</td>
                  <td className="py-1.5 pr-3">{record.license}</td>
                  <td className="py-1.5 pr-3">{record.author}</td>
                  <td className="py-1.5">
                    {record.source}
                    {record.attribution ? <span className="block text-muted">{record.attribution}</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Collapsible>

      <Section title={t('entry.contributors')} id="contributors">
        {entry.contributors.length ? (
          <ul className="flex flex-wrap gap-2 text-sm">
            {entry.contributors.map((c) => (
              <li key={c.name} className="rounded-full border border-line px-3 py-1">
                {c.github ? (
                  <a className="link" href={`https://github.com/${c.github}`} target="_blank" rel="noopener noreferrer">
                    {c.name}
                  </a>
                ) : (
                  c.name
                )}
                {c.roles.length ? <span className="text-muted"> · {c.roles.map((r) => t(`roles.${r}`)).join('、')}</span> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{t('entry.noContributors')}</p>
        )}
      </Section>

      <footer className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 text-sm text-muted">
        <span>
          {t('entry.updated')}: <time dateTime={entry.updatedAt}>{entry.updatedAt}</time>
        </span>
        <a className="link" href={correctionIssueUrl(entry.id, pick(entry.name, 'zh-TW'))} target="_blank" rel="noopener noreferrer">
          {t('entry.reportIssue')}
        </a>
        {SITE.studioEnabled ? (
          <Link className="link" to={`/studio?edit=${entry.id}`}>
            {t('entry.editInStudio')}
          </Link>
        ) : null}
      </footer>
    </article>
  )
}
