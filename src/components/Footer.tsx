import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { GITHUB_URL, SITE } from '../config/site.ts'

export function Footer() {
  const { t } = useTranslation()
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-2 px-4 py-8 text-sm text-muted">
        <p>{t('footer.disclaimer')}</p>
        <p>{t('footer.code')}</p>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <a className="link" href={GITHUB_URL} rel="noopener noreferrer" target="_blank">
            {t('footer.source')}
          </a>
          <Link className="link" to="/about">
            {t('nav.about')}
          </Link>
          <Link className="link" to="/changelog">
            {t('nav.changelog')}
          </Link>
          <span>
            {t('footer.version')} {SITE.version} ({SITE.commit})
          </span>
          <span>
            {t('footer.mode')}: {SITE.contentMode === 'preview' ? t('footer.modePreview') : t('footer.modePublished')}
          </span>
        </p>
      </div>
    </footer>
  )
}

export function PreviewBanner() {
  const { t } = useTranslation()
  if (SITE.contentMode !== 'preview') return null
  return (
    <div role="note" className="border-b border-warning-ink/20 bg-warning-bg px-4 py-2 text-center text-sm text-warning-ink">
      {t('banner.preview')}
    </div>
  )
}
