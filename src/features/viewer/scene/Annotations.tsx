import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import type { AnimationClip } from '../../../engine/animation.ts'
import { resolveAnchor } from '../../../engine/annotations.ts'
import type { Timeline } from '../../../engine/timeline.ts'
import type { Annotation } from '../../../schema/entry.ts'

function AnnotationMarker({ annotation, clip, timeline, text }: { annotation: Annotation; clip: AnimationClip; timeline: Timeline; text: string }) {
  const group = useRef<Group>(null)
  const label = useRef<HTMLDivElement>(null)

  // Visibility and position are updated imperatively each frame; React does not re-render.
  useFrame(() => {
    const t = timeline.time
    const active = t >= annotation.start && t <= annotation.end
    if (label.current) label.current.style.display = active ? '' : 'none'
    if (active && group.current && resolveAnchor(annotation.anchor, clip, t, group.current.position)) {
      group.current.position.y += 9
    }
  })

  return (
    <group ref={group}>
      <Html ref={label} center zIndexRange={[20, 0]} className="pointer-events-none select-none" style={{ display: 'none' }}>
        <div className="max-w-56 rounded-md border border-accent/40 bg-surface/95 px-2.5 py-1.5 text-center text-xs font-medium leading-snug text-ink shadow">
          {text}
        </div>
      </Html>
    </group>
  )
}

/** Annotation System: timed notes anchored to an aircraft, a point on its path, or the world. */
export function Annotations({
  annotations,
  clip,
  timeline,
  texts,
}: {
  annotations: readonly Annotation[]
  clip: AnimationClip
  timeline: Timeline
  texts: readonly string[]
}) {
  return (
    <>
      {annotations.map((annotation, i) => (
        <AnnotationMarker key={annotation.id} annotation={annotation} clip={clip} timeline={timeline} text={texts[i] ?? ''} />
      ))}
    </>
  )
}
