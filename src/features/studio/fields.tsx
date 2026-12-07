import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { sanitizeText } from '../../lib/text-safety.ts'
import type { LocalizedText } from '../../schema/common.ts'

/** Form primitives for Atlas Studio. Every text value is sanitised as it is typed. */

export function Fieldset({ title, children, description }: { title: string; children: ReactNode; description?: string }) {
  return (
    <fieldset className="card grid gap-4 p-4">
      <legend className="px-1 text-base font-semibold">{title}</legend>
      {description ? <p className="-mt-2 text-sm text-muted">{description}</p> : null}
      {children}
    </fieldset>
  )
}

export function Field({ label, hint, children, id }: { label: string; hint?: string; children: ReactNode; id: string }) {
  return (
    <div className="grid content-start gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  )
}

export function TextInput({
  label,
  value,
  onChange,
  hint,
  type = 'text',
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  hint?: string
  type?: 'text' | 'url' | 'date'
  placeholder?: string
}) {
  const id = useId()
  return (
    <Field label={label} hint={hint} id={id}>
      <input id={id} type={type} className="input" value={value} placeholder={placeholder} onChange={(e) => onChange(sanitizeText(e.target.value))} />
    </Field>
  )
}

export function NumberInput({
  label,
  value,
  onChange,
  step = 1,
  min,
}: {
  label: string
  value: number | null | undefined
  onChange: (value: number | null) => void
  step?: number
  min?: number
}) {
  const id = useId()
  return (
    <Field label={label} id={id}>
      <input
        id={id}
        type="number"
        className="input"
        step={step}
        min={min}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
      />
    </Field>
  )
}

export function TextArea({
  label,
  value,
  onChange,
  rows = 3,
  hint,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  rows?: number
  hint?: string
}) {
  const id = useId()
  return (
    <Field label={label} hint={hint} id={id}>
      <textarea id={id} className="input" rows={rows} value={value} onChange={(e) => onChange(sanitizeText(e.target.value))} />
    </Field>
  )
}

/** Side-by-side Chinese and English inputs for one localized field. */
export function LocalizedInput({
  label,
  value,
  onChange,
  multiline = false,
  rows = 4,
  hint,
}: {
  label: string
  value: LocalizedText
  onChange: (value: LocalizedText) => void
  multiline?: boolean
  rows?: number
  hint?: string
}) {
  const { t } = useTranslation()
  const set = (lang: 'zh-TW' | 'en', text: string) => onChange({ ...value, [lang]: sanitizeText(text) })
  const idZh = useId()
  const idEn = useId()
  return (
    <div className="grid gap-1">
      <span className="text-sm font-medium">{label}</span>
      <div className="grid gap-2 md:grid-cols-2">
        {(
          [
            ['zh-TW', idZh, 'zh-Hant-TW'],
            ['en', idEn, 'en'],
          ] as const
        ).map(([lang, id, htmlLang]) => (
          <div key={lang} className="grid gap-1">
            <label htmlFor={id} className="text-xs text-muted">
              {t(`lang.${lang}`)}
            </label>
            {multiline ? (
              <textarea id={id} lang={htmlLang} className="input" rows={rows} value={value[lang]} onChange={(e) => set(lang, e.target.value)} />
            ) : (
              <input id={id} lang={htmlLang} className="input" value={value[lang]} onChange={(e) => set(lang, e.target.value)} />
            )}
          </div>
        ))}
      </div>
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  )
}

export function CheckboxGroup({
  label,
  options,
  selected,
  onChange,
}: {
  label: string
  options: { id: string; label: string }[]
  selected: readonly string[]
  onChange: (selected: string[]) => void
}) {
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        {options.map((option) => (
          <label key={option.id} className="inline-flex items-center gap-1.5 text-sm">
            <input
              type="checkbox"
              checked={selected.includes(option.id)}
              onChange={(e) =>
                onChange(e.target.checked ? [...selected, option.id] : selected.filter((v) => v !== option.id))
              }
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Repeatable group of fields (references, licences, contributors, annotations). */
export function ListEditor<T>({
  items,
  onChange,
  create,
  render,
  itemLabel,
}: {
  items: readonly T[]
  onChange: (items: NoInfer<T>[]) => void
  create: () => NoInfer<T>
  render: (item: NoInfer<T>, update: (item: NoInfer<T>) => void, index: number) => ReactNode
  itemLabel: (item: NoInfer<T>, index: number) => string
}) {
  const { t } = useTranslation()
  const replace = (index: number, item: T) => onChange(items.map((current, i) => (i === index ? item : current)))
  return (
    <div className="grid gap-3">
      {items.map((item, index) => (
        <div key={index} className="rounded-md border border-line p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-sm font-medium">{itemLabel(item, index)}</span>
            <span className="flex gap-1">
              {index > 0 ? (
                <button
                  type="button"
                  className="btn min-h-7 px-2 text-xs"
                  onClick={() => {
                    const next = [...items]
                    ;[next[index - 1], next[index]] = [next[index] as T, next[index - 1] as T]
                    onChange(next)
                  }}
                >
                  {t('studio.moveUp')}
                </button>
              ) : null}
              <button type="button" className="btn min-h-7 px-2 text-xs" onClick={() => onChange(items.filter((_, i) => i !== index))}>
                {t('studio.remove')}
              </button>
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">{render(item, (next) => replace(index, next), index)}</div>
        </div>
      ))}
      <div>
        <button type="button" className="btn" onClick={() => onChange([...items, create()])}>
          + {t('studio.add')}
        </button>
      </div>
    </div>
  )
}
