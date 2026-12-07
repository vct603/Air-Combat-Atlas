import { useTranslation } from 'react-i18next'
import { CONTENT } from '../../lib/content.ts'
import { pick } from '../../lib/localize.ts'
import { primaryName } from '../../lib/names.ts'
import { sanitizeText } from '../../lib/text-safety.ts'
import { CONTRIBUTOR_ROLES, type Locale } from '../../schema/common.ts'
import type { Annotation, Entry } from '../../schema/entry.ts'
import { CheckboxGroup, Fieldset, ListEditor, LocalizedInput, NumberInput, TextArea, TextInput } from './fields.tsx'
import { today } from './template.ts'

const EMPTY = () => ({ 'zh-TW': '', en: '' })

/** Form for every entry field, grouped for non-programmers. */
export function EntryEditor({ entry, onChange, lang }: { entry: Entry; onChange: (entry: Entry) => void; lang: Locale }) {
  const { t } = useTranslation()
  const set = <K extends keyof Entry>(key: K, value: Entry[K]) => onChange({ ...entry, [key]: value, updatedAt: today() })
  const animation = entry.animation ? CONTENT.animations.find((a) => a.id === entry.animation?.id) : undefined
  const tracks = animation?.tracks ?? []

  const changeId = (raw: string) => {
    const id = raw.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-{2,}/g, '-')
    const autoThumb = entry.thumbnail.src === `thumbnails/${entry.id || 'new-entry'}.webp`
    onChange({
      ...entry,
      id,
      slug: entry.slug === entry.id ? id : entry.slug,
      thumbnail: autoThumb ? { ...entry.thumbnail, src: `thumbnails/${id || 'new-entry'}.webp` } : entry.thumbnail,
      updatedAt: today(),
    })
  }

  return (
    <div className="grid gap-5">
      <Fieldset title={t('studio.section.basics')}>
        <div className="grid gap-3 md:grid-cols-2">
          <TextInput label={t('studio.field.id')} value={entry.id} onChange={changeId} hint={t('studio.field.idHint')} placeholder="split-s" />
          <TextInput label={t('studio.field.slug')} value={entry.slug} onChange={(v) => set('slug', v.toLowerCase())} />
        </div>
        <LocalizedInput label={t('studio.field.name')} value={entry.name} onChange={(v) => set('name', v)} />
        <TextArea label={t('studio.field.aliases')} value={entry.aliases.join('\n')} onChange={(v) => set('aliases', v.split('\n'))} rows={3} />
        <CheckboxGroup
          label={t('studio.field.eras')}
          options={CONTENT.taxonomy.eras.map((e) => ({ id: e.id, label: pick(e.label, lang) }))}
          selected={entry.eras}
          onChange={(v) => set('eras', v)}
        />
        <CheckboxGroup
          label={t('studio.field.categories')}
          options={CONTENT.taxonomy.categories.map((c) => ({ id: c.id, label: pick(c.label, lang) }))}
          selected={entry.categories}
          onChange={(v) => set('categories', v)}
        />
        <TextInput label={t('studio.field.tags')} value={entry.tags.join(',')} onChange={(v) => set('tags', v.split(','))} />
      </Fieldset>

      <Fieldset title={t('studio.section.text')} description={t('studio.field.markdownHint')}>
        <LocalizedInput label={t('studio.field.description')} value={entry.description} onChange={(v) => set('description', v)} multiline rows={4} />
        <LocalizedInput label={t('studio.field.history')} value={entry.history} onChange={(v) => set('history', v)} multiline rows={6} />
        <LocalizedInput label={t('studio.field.principles')} value={entry.principles} onChange={(v) => set('principles', v)} multiline rows={6} />
      </Fieldset>

      <Fieldset title={t('studio.section.media')}>
        <fieldset className="flex flex-wrap gap-4 text-sm">
          <legend className="mb-1 text-sm font-medium">{t('studio.field.mediaType')}</legend>
          <label className="inline-flex items-center gap-1.5">
            <input
              type="radio"
              name="media-type"
              checked={entry.animation !== null}
              onChange={() => set('animation', { id: CONTENT.animations[0]?.id ?? '' })}
            />
            {t('studio.field.animated')}
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input type="radio" name="media-type" checked={entry.animation === null} onChange={() => onChange({ ...entry, animation: null, annotations: [] })} />
            {t('studio.field.static')}
          </label>
        </fieldset>
        {entry.animation ? (
          <div className="grid gap-3 md:grid-cols-2">
            <label className="grid gap-1 text-sm">
              <span className="font-medium">{t('studio.field.animation')}</span>
              <select className="input" value={entry.animation.id} onChange={(e) => set('animation', { ...entry.animation, id: e.target.value })}>
                {CONTENT.animations.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.id} ({a.duration}s)
                  </option>
                ))}
              </select>
            </label>
            <NumberInput
              label={t('studio.field.thumbnailTime')}
              value={entry.animation.thumbnailTime}
              step={0.1}
              min={0}
              onChange={(v) => {
                const next = { id: entry.animation?.id ?? '' }
                set('animation', v === null ? next : { ...next, thumbnailTime: v })
              }}
            />
          </div>
        ) : null}
        {entry.animation ? (
          <CheckboxGroup
            label={t('studio.field.models')}
            options={CONTENT.models.map((m) => ({ id: m.id, label: pick(m.name, lang) }))}
            selected={entry.aircraft}
            onChange={(v) => set('aircraft', v)}
          />
        ) : null}
        <TextInput
          label={t('studio.field.thumbnail')}
          value={entry.thumbnail.src}
          onChange={(v) => set('thumbnail', { ...entry.thumbnail, src: v })}
          hint={t('studio.field.thumbnailHint')}
        />
        <LocalizedInput label={t('studio.field.alt')} value={entry.thumbnail.alt} onChange={(v) => set('thumbnail', { ...entry.thumbnail, alt: v })} />
      </Fieldset>

      {entry.animation ? (
        <Fieldset title={t('studio.section.annotations')}>
          <ListEditor<Annotation>
            items={entry.annotations}
            onChange={(v) => set('annotations', v)}
            itemLabel={(a, i) => `#${i + 1} ${pick(a.text, lang)}`}
            create={() => ({
              id: `note-${entry.annotations.length + 1}`,
              start: 0,
              end: 1,
              text: EMPTY(),
              anchor: { type: 'follow', track: tracks[0]?.id ?? 'aircraft' },
            })}
            render={(a, update) => (
              <>
                <NumberInput label={t('studio.field.start')} value={a.start} step={0.1} min={0} onChange={(v) => update({ ...a, start: v ?? 0 })} />
                <NumberInput label={t('studio.field.end')} value={a.end} step={0.1} min={0} onChange={(v) => update({ ...a, end: v ?? 0 })} />
                <div className="md:col-span-2">
                  <LocalizedInput label={t('studio.field.text')} value={a.text} onChange={(v) => update({ ...a, text: v })} />
                </div>
                <label className="grid gap-1 text-sm">
                  <span className="font-medium">{t('studio.field.anchor')}</span>
                  <select
                    className="input"
                    value={a.anchor.type}
                    onChange={(e) => {
                      const track = a.anchor.type === 'world' ? (tracks[0]?.id ?? 'aircraft') : a.anchor.track
                      update({ ...a, anchor: e.target.value === 'path' ? { type: 'path', track, time: a.start } : { type: 'follow', track } })
                    }}
                  >
                    <option value="follow">{t('studio.field.anchorFollow')}</option>
                    <option value="path">{t('studio.field.anchorPath')}</option>
                  </select>
                </label>
                {a.anchor.type !== 'world' ? (
                  <label className="grid gap-1 text-sm">
                    <span className="font-medium">{t('studio.field.track')}</span>
                    <select className="input" value={a.anchor.track} onChange={(e) => update({ ...a, anchor: { ...a.anchor, track: e.target.value } as Annotation['anchor'] })}>
                      {tracks.map((track) => (
                        <option key={track.id} value={track.id}>
                          {track.label ? pick(track.label, lang) : track.id}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
                {a.anchor.type === 'path' ? (
                  <NumberInput
                    label={t('studio.field.time')}
                    value={a.anchor.time}
                    step={0.1}
                    min={0}
                    onChange={(v) => a.anchor.type === 'path' && update({ ...a, anchor: { ...a.anchor, time: v ?? 0 } })}
                  />
                ) : null}
              </>
            )}
          />
        </Fieldset>
      ) : null}

      <Fieldset title={t('studio.section.links')}>
        <CheckboxGroup
          label={t('studio.field.related')}
          options={CONTENT.entries.filter((e) => e.id !== entry.id).map((e) => ({ id: e.id, label: primaryName(e.name) }))}
          selected={entry.related}
          onChange={(v) => set('related', v)}
        />
        <CheckboxGroup
          label={t('studio.field.glossaryTerms')}
          options={CONTENT.glossary.map((g) => ({ id: g.id, label: pick(g.term, lang) }))}
          selected={entry.glossaryTerms}
          onChange={(v) => set('glossaryTerms', v)}
        />
      </Fieldset>

      <Fieldset title={t('studio.section.references')}>
        <ListEditor
          items={entry.references}
          onChange={(v) => set('references', v)}
          itemLabel={(r, i) => `#${i + 1} ${r.title}`}
          create={() => ({ id: `ref-${entry.references.length + 1}`, author: '', title: '', year: null, url: '', claim: '' })}
          render={(r, update) => (
            <>
              <TextInput label={t('studio.field.refId')} value={r.id} onChange={(v) => update({ ...r, id: v.toLowerCase() })} />
              <TextInput label={t('studio.field.author')} value={r.author} onChange={(v) => update({ ...r, author: v })} />
              <TextInput label={t('studio.field.refTitle')} value={r.title} onChange={(v) => update({ ...r, title: v })} />
              <NumberInput label={t('studio.field.year')} value={r.year} onChange={(v) => update({ ...r, year: v })} />
              <TextInput label={t('studio.field.publication')} value={r.publication ?? ''} onChange={(v) => update({ ...r, publication: v })} />
              <TextInput label={t('studio.field.url')} type="url" value={r.url ?? ''} onChange={(v) => update({ ...r, url: v })} />
              <TextInput label={t('studio.field.accessed')} type="date" value={r.accessed ?? ''} onChange={(v) => update({ ...r, accessed: v })} />
              <div className="md:col-span-2">
                <TextArea label={t('studio.field.claim')} value={r.claim} onChange={(v) => update({ ...r, claim: v })} rows={2} />
              </div>
            </>
          )}
        />
      </Fieldset>

      <Fieldset title={t('studio.section.licenses')}>
        <ListEditor
          items={entry.licenses}
          onChange={(v) => set('licenses', v)}
          itemLabel={(l) => `${l.asset} · ${l.license}`}
          create={() => ({ asset: 'thumbnail', license: 'CC-BY-4.0', author: '' })}
          render={(l, update) => (
            <>
              <label className="grid gap-1 text-sm">
                <span className="font-medium">{t('studio.field.asset')}</span>
                <select className="input" value={l.asset} onChange={(e) => update({ ...l, asset: e.target.value })}>
                  {['text', 'animation', 'thumbnail', 'illustration', 'model'].map((asset) => (
                    <option key={asset} value={asset}>
                      {asset}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                <span className="font-medium">{t('studio.field.license')}</span>
                <select className="input" value={l.license} onChange={(e) => update({ ...l, license: e.target.value })}>
                  {CONTENT.taxonomy.licenses.map((license) => (
                    <option key={license.id} value={license.id}>
                      {license.name}
                    </option>
                  ))}
                </select>
              </label>
              <TextInput label={t('studio.field.author')} value={l.author} onChange={(v) => update({ ...l, author: v })} />
              <TextInput label={t('studio.field.source')} value={l.source ?? ''} onChange={(v) => update({ ...l, source: v })} />
              <div className="md:col-span-2">
                <TextInput label={t('studio.field.attribution')} value={l.attribution ?? ''} onChange={(v) => update({ ...l, attribution: v })} />
              </div>
            </>
          )}
        />
      </Fieldset>

      <Fieldset title={t('studio.section.contributors')}>
        <ListEditor
          items={entry.contributors}
          onChange={(v) => set('contributors', v)}
          itemLabel={(c) => c.name || t('studio.untitled')}
          create={() => ({ name: '', roles: ['author' as const] })}
          render={(c, update) => (
            <>
              <TextInput label={t('studio.field.contributorName')} value={c.name} onChange={(v) => update({ ...c, name: v })} />
              <TextInput label={t('studio.field.github')} value={c.github ?? ''} onChange={(v) => update({ ...c, github: sanitizeText(v).replace(/^@/, '') })} />
              <div className="md:col-span-2">
                <CheckboxGroup
                  label={t('studio.field.roles')}
                  options={CONTRIBUTOR_ROLES.filter((r) => r !== 'founder' && r !== 'maintainer').map((r) => ({ id: r, label: t(`roles.${r}`) }))}
                  selected={c.roles}
                  onChange={(roles) => update({ ...c, roles: roles as typeof c.roles })}
                />
              </div>
            </>
          )}
        />
      </Fieldset>

      <Fieldset title={t('studio.section.status')}>
        <label className="grid gap-1 text-sm md:max-w-xs">
          <span className="font-medium">{t('studio.field.status')}</span>
          <select className="input" value={entry.status} onChange={(e) => set('status', e.target.value as Entry['status'])}>
            <option value="draft">{t('status.draft')}</option>
            <option value="review">{t('status.review')}</option>
            {entry.status === 'published' || entry.status === 'archived' ? (
              <option value={entry.status}>{t(`status.${entry.status}`)}</option>
            ) : null}
          </select>
          <span className="text-xs text-muted">{t('studio.field.statusHint')}</span>
        </label>
        <label className="inline-flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={entry.aiAssisted} onChange={(e) => set('aiAssisted', e.target.checked)} />
          {t('studio.field.aiAssisted')}
        </label>
        <TextArea label={t('studio.field.reviewNotes')} value={entry.reviewNotes ?? ''} onChange={(v) => set('reviewNotes', v)} rows={3} />
      </Fieldset>
    </div>
  )
}
