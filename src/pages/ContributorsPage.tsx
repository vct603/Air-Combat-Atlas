import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useDocumentTitle } from '../components/hooks.ts'
import { Section } from '../components/ui.tsx'
import { GITHUB_URL } from '../config/site.ts'
import { CONTENT } from '../lib/content.ts'
import type { Contributor } from '../schema/common.ts'

interface Credit {
  name: string
  github?: string
  roles: Set<string>
}

function merge(list: readonly Contributor[]): Credit[] {
  const map = new Map<string, Credit>()
  for (const c of list) {
    const key = (c.github ?? c.name).toLowerCase()
    const credit = map.get(key) ?? { name: c.name, github: c.github, roles: new Set<string>() }
    c.roles.forEach((r) => credit.roles.add(r))
    map.set(key, credit)
  }
  // Alphabetical only — the project never ranks people by number of contributions.
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
}

function CreditList({ credits }: { credits: Credit[] }) {
  const { t } = useTranslation()
  if (!credits.length) return <p className="text-sm text-muted">{t('contributors.none')}</p>
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {credits.map((c) => (
        <li key={c.github ?? c.name} className="card px-3 py-2 text-sm">
          {c.github ? (
            <a className="link font-medium" href={`https://github.com/${c.github}`} target="_blank" rel="noopener noreferrer">
              {c.name}
            </a>
          ) : (
            <span className="font-medium">{c.name}</span>
          )}
          {c.roles.size ? <span className="block text-muted">{[...c.roles].map((r) => t(`roles.${r}`)).join('、')}</span> : null}
        </li>
      ))}
    </ul>
  )
}

export default function ContributorsPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('contributors.title'))
  const project = useMemo(() => merge(CONTENT.projectContributors), [])
  const content = useMemo(
    () => merge([...CONTENT.entries.flatMap((e) => e.contributors), ...CONTENT.glossary.flatMap((g) => g.contributors)]),
    [],
  )
  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <h1 className="text-2xl font-bold tracking-tight">{t('contributors.title')}</h1>
      <p className="mt-1 text-muted">{t('contributors.intro')}</p>
      <Section title={t('contributors.project')} id="project">
        <CreditList credits={project} />
      </Section>
      <Section title={t('contributors.content')} id="content">
        <CreditList credits={content} />
      </Section>
      <p className="mt-10 text-sm">
        <a className="link" href={`${GITHUB_URL}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noopener noreferrer">
          {t('contributors.howTo')}
        </a>{' '}
        · <Link className="link" to="/studio">{t('nav.studio')}</Link>
      </p>
    </div>
  )
}
