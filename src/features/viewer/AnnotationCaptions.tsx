import { useTranslation } from 'react-i18next'
import { pick } from '../../lib/localize.ts'
import type { Locale } from '../../schema/common.ts'
import type { Annotation } from '../../schema/entry.ts'
import type { Timeline } from '../../engine/timeline.ts'
import { useTimelineSelector } from './useTimeline.ts'

/** Text alternative for 3D annotations, announced politely to screen readers. */
export function AnnotationCaptions({ annotations, timeline, lang }: { annotations: readonly Annotation[]; timeline: Timeline; lang: Locale }) {
  const { t } = useTranslation()
  const activeKey = useTimelineSelector(timeline, (s) =>
    annotations
      .filter((a) => s.time >= a.start && s.time <= a.end)
      .map((a) => a.id)
      .join('|'),
  )
  const active = annotations.filter((a) => activeKey.split('|').includes(a.id))
  return (
    <div className="border-t border-line px-3 py-2 text-sm" aria-live="polite">
      <span className="mr-2 text-xs font-medium text-muted">{t('viewer.captions')}</span>
      {active.length ? active.map((a) => <span key={a.id} className="mr-3">{pick(a.text, lang)}</span>) : <span className="text-muted">{t('viewer.noCaption')}</span>}
    </div>
  )
}
