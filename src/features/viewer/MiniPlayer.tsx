import { useMemo, useState } from 'react'
import { Timeline } from '../../engine/timeline.ts'
import { getModel } from '../../lib/content.ts'
import type { Entry } from '../../schema/entry.ts'
import { useIsDark } from '../../stores/preferences.ts'
import { useAnimationClip } from './useAnimationClip.ts'
import ViewerCanvas from './ViewerCanvas.tsx'

/** Small autoplaying preview for catalogue cards (one instance at a time). */
export default function MiniPlayer({ entry, label }: { entry: Entry; label: string }) {
  const { clip } = useAnimationClip(entry.animation?.id)
  const dark = useIsDark()
  const [ready, setReady] = useState(false)
  const timeline = useMemo(
    () => (clip ? new Timeline({ duration: clip.duration, fps: clip.fps, loop: true, playing: true }) : null),
    [clip],
  )
  if (!clip || !timeline) return null
  const model = entry.aircraft[0] ? getModel(entry.aircraft[0]) : undefined
  return (
    <div className={`absolute inset-0 transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true">
      <ViewerCanvas
        mode="preview"
        clip={clip}
        timeline={timeline}
        model={model}
        palette={dark ? 'dark' : 'light'}
        trackLabels={[]}
        display={{ trajectory: true, arrows: false, labels: false, grid: true, annotations: false }}
        ariaLabel={label}
        onReady={() => setReady(true)}
      />
    </div>
  )
}
