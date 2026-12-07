import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from '../../components/Icon.tsx'
import { assetUrl } from '../../lib/assets.ts'
import { pick } from '../../lib/localize.ts'
import type { Locale } from '../../schema/common.ts'
import type { Entry } from '../../schema/entry.ts'

/** Static image used for static entries, and as the fallback when WebGL is unavailable. */
export function StaticIllustration({ entry, lang, notice }: { entry: Entry; lang: Locale; notice?: string }) {
  const { t } = useTranslation()
  const [failed, setFailed] = useState(false)
  return (
    <figure className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="relative aspect-[4/3] bg-surface-2 sm:aspect-[16/10]">
        {failed ? (
          <div className="flex size-full items-center justify-center text-muted">
            <Icon name="image" className="size-10" />
          </div>
        ) : (
          <img
            src={assetUrl(entry.thumbnail.src)}
            alt={pick(entry.thumbnail.alt, lang)}
            className="size-full object-contain"
            onError={() => setFailed(true)}
          />
        )}
        <span className="absolute left-3 top-3 rounded border border-line bg-surface/90 px-2 py-0.5 text-xs font-medium">
          {t('entry.staticLabel')}
        </span>
      </div>
      <figcaption className="border-t border-line px-3 py-2 text-sm text-muted">{notice ?? t('entry.staticNotice')}</figcaption>
    </figure>
  )
}
