import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LANGUAGES } from '../i18n/index.ts'
import {
  useCanHover,
  usePreferences,
  type MotionPreference,
  type ThemePreference,
} from '../stores/preferences.ts'
import { Icon } from './Icon.tsx'

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="mt-3">
      <legend className="mb-1.5 text-xs font-medium text-muted">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className="chip"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function SettingsMenu() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const prefs = usePreferences()
  const canHover = useCanHover()

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className="btn-icon"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="settings" title={t('settings.title')} />
      </button>
      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label={t('settings.title')}
          className="card absolute right-0 z-40 mt-2 w-72 p-4 shadow-lg"
        >
          <Segmented
            label={t('settings.language')}
            value={prefs.language}
            options={LANGUAGES.map((l) => ({ value: l.code, label: l.label }))}
            onChange={prefs.setLanguage}
          />
          <Segmented<ThemePreference>
            label={t('settings.theme')}
            value={prefs.theme}
            options={[
              { value: 'system', label: t('settings.themeSystem') },
              { value: 'light', label: t('settings.themeLight') },
              { value: 'dark', label: t('settings.themeDark') },
            ]}
            onChange={prefs.setTheme}
          />
          <Segmented<MotionPreference>
            label={t('settings.motion')}
            value={prefs.motion}
            options={[
              { value: 'system', label: t('settings.motionSystem') },
              { value: 'reduce', label: t('settings.motionReduce') },
              { value: 'full', label: t('settings.motionFull') },
            ]}
            onChange={prefs.setMotion}
          />
          {canHover ? (
            <label className="mt-4 flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={prefs.hoverPreview ?? true}
                onChange={(e) => prefs.setHoverPreview(e.target.checked)}
              />
              <span>
                {t('settings.hoverPreview')}
                <span className="block text-xs text-muted">{t('settings.hoverPreviewHint')}</span>
              </span>
            </label>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
