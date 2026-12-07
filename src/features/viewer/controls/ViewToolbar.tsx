import { useTranslation } from 'react-i18next'
import { Icon } from '../../../components/Icon.tsx'
import type { ViewPreset } from '../../../engine/camera.ts'
import { pick } from '../../../lib/localize.ts'
import type { Locale } from '../../../schema/common.ts'
import type { AircraftModel } from '../../../schema/model.ts'
import { DISPLAY_KEYS, useDisplaySettings, type DisplayToggles } from '../displaySettings.ts'

const VIEWS: { preset: ViewPreset; key: string }[] = [
  { preset: 'default', key: 'viewer.viewDefault' },
  { preset: 'top', key: 'viewer.viewTop' },
  { preset: 'side', key: 'viewer.viewSide' },
  { preset: 'front', key: 'viewer.viewFront' },
]

const DISPLAY_LABELS: Record<keyof DisplayToggles, string> = {
  trajectory: 'viewer.trajectory',
  arrows: 'viewer.arrows',
  labels: 'viewer.labels',
  grid: 'viewer.grid',
  annotations: 'viewer.annotations',
}

export function ViewToolbar({
  onView,
  activeView,
  models,
  modelId,
  onModel,
  lang,
  hasAnnotations,
}: {
  onView: (preset: ViewPreset) => void
  activeView: ViewPreset
  models: AircraftModel[]
  modelId: string | undefined
  onModel: (id: string) => void
  lang: Locale
  hasAnnotations: boolean
}) {
  const { t } = useTranslation()
  const settings = useDisplaySettings()

  return (
    <div className="grid gap-3 border-t border-line px-3 py-3 text-sm md:grid-cols-[auto_1fr_auto] md:items-start">
      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-muted">{t('viewer.view')}</legend>
        <div className="flex flex-wrap gap-1.5">
          {VIEWS.map((view) => (
            <button key={view.preset} type="button" className="chip" aria-pressed={activeView === view.preset} onClick={() => onView(view.preset)}>
              {t(view.key)}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-muted">{t('viewer.display')}</legend>
        <div className="flex flex-wrap gap-1.5">
          {DISPLAY_KEYS.filter((key) => key !== 'annotations' || hasAnnotations).map((key) => (
            <button key={key} type="button" className="chip" aria-pressed={settings[key]} onClick={() => settings.toggle(key)}>
              {settings[key] ? <Icon name="check" className="size-3.5" /> : null}
              {t(DISPLAY_LABELS[key])}
            </button>
          ))}
        </div>
      </fieldset>
      {models.length > 1 ? (
        <label className="grid gap-1.5">
          <span className="text-xs font-medium text-muted">
            {t('viewer.model')} <span className="font-normal">· {t('viewer.modelHint')}</span>
          </span>
          <select className="input py-1.5" value={modelId} onChange={(e) => onModel(e.target.value)}>
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {pick(model.name, lang)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  )
}
