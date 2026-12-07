import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useDocumentTitle } from '../components/hooks.ts'
import { EmptyState } from '../components/ui.tsx'

export default function NotFoundPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('notFound.title'))
  return (
    <div className="px-4 py-8">
      <EmptyState title={t('notFound.title')}>
        <p className="mt-4">
          <Link className="btn" to="/">
            {t('notFound.back')}
          </Link>
        </p>
      </EmptyState>
    </div>
  )
}
