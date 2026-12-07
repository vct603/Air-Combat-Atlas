import { useMemo } from 'react'
import { useParams } from 'react-router'
import { thumbnailTime, THUMBNAIL_SPEC } from '../engine/thumbnail.ts'
import { Timeline } from '../engine/timeline.ts'
import ViewerCanvas from '../features/viewer/ViewerCanvas.tsx'
import { useAnimationClip } from '../features/viewer/useAnimationClip.ts'
import { getEntryBySlug, getModel } from '../lib/content.ts'

/**
 * Hidden, development-only route used by scripts/generate-thumbnails.ts. Renders an entry
 * with the fixed thumbnail specification (size, palette, camera, model style).
 */
export default function ThumbnailPage() {
  const { slug = '' } = useParams()
  const entry = getEntryBySlug(slug)
  const { clip, status } = useAnimationClip(entry?.animation?.id)
  const timeline = useMemo(() => {
    if (!clip) return null
    const timeline = new Timeline({ duration: clip.duration, fps: clip.fps, playing: false })
    timeline.seek(thumbnailTime(clip.duration, entry?.animation?.thumbnailTime))
    return timeline
  }, [clip, entry])

  if (!entry?.animation) return <p data-thumbnail-error="no-animation">No animated entry "{slug}".</p>
  if (status === 'error') return <p data-thumbnail-error="load">Animation failed to load.</p>
  if (!clip || !timeline) return null
  const model = entry.aircraft[0] ? getModel(entry.aircraft[0]) : undefined

  return (
    <div id="thumbnail" style={{ width: THUMBNAIL_SPEC.width, height: THUMBNAIL_SPEC.height }}>
      <ViewerCanvas
        mode="thumbnail"
        clip={clip}
        timeline={timeline}
        model={model}
        palette="thumbnail"
        trackLabels={[]}
        display={{ trajectory: true, arrows: true, labels: false, grid: true, annotations: false }}
        fixedView={THUMBNAIL_SPEC.view}
        ariaLabel={entry.id}
        onReady={() => {
          window.__ACA_THUMBNAIL_READY__ = true
        }}
      />
    </div>
  )
}
