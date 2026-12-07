import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from '../../components/Icon.tsx'
import { Markdown } from '../../components/Markdown.tsx'
import { ManeuverViewer } from '../viewer/ManeuverViewer.tsx'
import { StaticIllustration } from '../viewer/StaticIllustration.tsx'
import { assetUrl } from '../../lib/assets.ts'
import { pick } from '../../lib/localize.ts'
import { entryName, primaryName } from '../../lib/names.ts'
import type { Locale } from '../../schema/common.ts'
import type { Entry } from '../../schema/entry.ts'

function CardPreview({ entry, lang }: { entry: Entry; lang: Locale }) {
  const { t } = useTranslation()
  const [failed, setFailed] = useState(false)
  return (
    <div className="w-56 overflow-hidden rounded-lg border border-line bg-surface">
      <div className="aspect-[4/3] bg-surface-2">
        {failed ? (
          <div className="flex size-full flex-col items-center justify-center gap-1 p-3 text-center text-xs text-muted">
            <Icon name="image" className="size-6" />
            {t('studio.preview.noThumbnail')}
          </div>
        ) : (
          <img src={assetUrl(entry.thumbnail.src)} alt={pick(entry.thumbnail.alt, lang)} className="size-full object-cover" onError={() => setFailed(true)} />
        )}
      </div>
      <div className="px-3 py-2.5">
        <div className="font-medium">{primaryName(entry.name) || t('studio.untitled')}</div>
        {entryName(entry.name).secondary ? <div className="text-xs text-muted">{entryName(entry.name).secondary?.text}</div> : null}
      </div>
    </div>
  )
}

/** Shows a draft as it will appear on the site: card, 3D view and text in both languages. */
export function PreviewPanel({ entry, lang }: { entry: Entry; lang: Locale }) {
  const { t } = useTranslation()
  return (
    <div className="grid gap-6">
      <section>
        <h3 className="mb-2 font-semibold">{t('studio.preview.card')}</h3>
        <CardPreview entry={entry} lang={lang} />
      </section>
      <section>
        <h3 className="mb-2 font-semibold">{t('studio.preview.viewer')}</h3>
        {entry.animation ? <ManeuverViewer key={entry.animation.id} entry={entry} lang={lang} backTo="/studio" /> : <StaticIllustration entry={entry} lang={lang} />}
      </section>
      <section>
        <h3 className="mb-2 font-semibold">{t('studio.preview.text')}</h3>
        <div className="grid gap-4 md:grid-cols-2">
          {(['zh-TW', 'en'] as const).map((l) => (
            <div key={l} className="card p-4" lang={l === 'zh-TW' ? 'zh-Hant-TW' : 'en'}>
              <p className="text-xs text-muted">{t(`lang.${l}`)}</p>
              <h4 className="text-lg font-semibold">{entry.name[l]}</h4>
              {(['description', 'history', 'principles'] as const).map((field) =>
                entry[field][l].trim() ? (
                  <div key={field} className="mt-3">
                    <p className="text-sm font-medium text-muted">{t(`entry.${field}`)}</p>
                    <Markdown>{entry[field][l]}</Markdown>
                  </div>
                ) : null,
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
