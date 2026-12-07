import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Icon } from '../../components/Icon.tsx'
import { StatusBadge } from '../../components/ui.tsx'
import { SITE } from '../../config/site.ts'
import { assetUrl } from '../../lib/assets.ts'
import { localize, otherLocale, pick } from '../../lib/localize.ts'
import type { Locale } from '../../schema/common.ts'
import type { Entry } from '../../schema/entry.ts'
import { useHoverPreview } from './hoverPreview.ts'

const MiniPlayer = lazy(() => import('../viewer/MiniPlayer.tsx'))
const HOVER_DELAY_MS = 400

/** Catalogue card: illustration and name only (spec §4). The whole card is one link. */
export function EntryCard({ entry, lang, hoverPreview }: { entry: Entry; lang: Locale; hoverPreview: boolean }) {
  const { t } = useTranslation()
  const [imageFailed, setImageFailed] = useState(false)
  const activeSlug = useHoverPreview((s) => s.slug)
  const setActive = useHoverPreview((s) => s.set)
  const timer = useRef<number | undefined>(undefined)
  const name = localize(entry.name, lang)
  const secondary = pick(entry.name, otherLocale(lang))
  const canPreview = hoverPreview && entry.animation !== null
  const previewing = canPreview && activeSlug === entry.slug

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const onEnter = () => {
    if (!canPreview) return
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setActive(entry.slug), HOVER_DELAY_MS)
  }
  const onLeave = () => {
    window.clearTimeout(timer.current)
    if (useHoverPreview.getState().slug === entry.slug) setActive(null)
  }

  const alt = pick(entry.thumbnail.alt, lang) + (entry.animation ? '' : t('catalog.staticAlt'))

  return (
    <li>
      <Link
        to={`/maneuver/${entry.slug}`}
        state={{ fromCatalog: true }}
        className="group block overflow-hidden rounded-lg border border-line bg-surface transition-colors hover:border-accent focus-visible:border-accent"
        onPointerEnter={(e) => e.pointerType === 'mouse' && onEnter()}
        onPointerLeave={onLeave}
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-surface-2">
          {imageFailed ? (
            <div className="flex size-full items-center justify-center text-muted" role="img" aria-label={alt}>
              <Icon name="image" className="size-8" />
            </div>
          ) : (
            <img
              src={assetUrl(entry.thumbnail.src)}
              alt={alt}
              width={640}
              height={480}
              loading="lazy"
              decoding="async"
              className="size-full object-cover transition-[filter] dark:brightness-90"
              onError={() => setImageFailed(true)}
            />
          )}
          {previewing ? (
            <Suspense fallback={null}>
              <MiniPlayer entry={entry} label={name.text} />
            </Suspense>
          ) : null}
          {SITE.contentMode === 'preview' && entry.status !== 'published' ? (
            <StatusBadge status={entry.status} className="absolute left-2 top-2" />
          ) : null}
        </div>
        <div className="px-3 py-2.5">
          <span lang={name.lang === 'zh-TW' ? 'zh-Hant-TW' : 'en'} className="block font-medium leading-snug group-hover:text-accent">
            {name.text}
          </span>
          {secondary && secondary !== name.text ? (
            <span lang={lang === 'zh-TW' ? 'en' : 'zh-Hant-TW'} className="block truncate text-xs text-muted">
              {secondary}
            </span>
          ) : null}
        </div>
      </Link>
    </li>
  )
}
