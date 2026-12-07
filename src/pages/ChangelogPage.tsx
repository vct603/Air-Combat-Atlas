import { useTranslation } from 'react-i18next'
import { Markdown } from '../components/Markdown.tsx'
import { useDocumentTitle } from '../components/hooks.ts'
import changelog from '../../CHANGELOG.md?raw'

export default function ChangelogPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('changelog.title'))
  // The first heading of CHANGELOG.md is replaced by the page title.
  const body = changelog.replace(/^# .*\n/, '')
  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="text-2xl font-bold tracking-tight">{t('changelog.title')}</h1>
      <Markdown>{body}</Markdown>
    </div>
  )
}
