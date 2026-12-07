import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { displayScale, type AnimationClip } from '../../engine/animation.ts'
import { MODEL_LENGTH } from '../../engine/aircraft.ts'
import type { ViewPreset } from '../../engine/camera.ts'
import { SCENE_PALETTES, trackColor, type ScenePaletteName } from '../../engine/scene.ts'
import type { Timeline } from '../../engine/timeline.ts'
import type { Annotation } from '../../schema/entry.ts'
import type { AircraftModel } from '../../schema/model.ts'
import { Annotations } from './scene/Annotations.tsx'
import { FixedCamera, InteractiveCamera, type ViewRequest } from './scene/CameraRig.tsx'
import { Ground } from './scene/Ground.tsx'
import { TimelineDriver } from './scene/TimelineDriver.tsx'
import { Track, type TrackDisplay } from './scene/Track.tsx'

export type CanvasMode = 'viewer' | 'preview' | 'thumbnail'

export interface ViewerCanvasProps {
  mode: CanvasMode
  clip: AnimationClip
  timeline: Timeline
  model: AircraftModel | undefined
  palette: ScenePaletteName
  trackLabels: readonly string[]
  display: { trajectory: boolean; arrows: boolean; labels: boolean; grid: boolean; annotations: boolean }
  annotations?: readonly Annotation[]
  annotationTexts?: readonly string[]
  view?: ViewRequest
  fixedView?: ViewPreset
  reducedMotion?: boolean
  ariaLabel: string
  onContextLost?: () => void
  onReady?: () => void
}

const MODE_SETTINGS: Record<CanvasMode, { fov: number; dpr: [number, number] | number; lineWidth: number; arrowCount: number; progress: boolean; margin?: number }> = {
  viewer: { fov: 40, dpr: [1, 2], lineWidth: 2.5, arrowCount: 14, progress: true, margin: 1.1 },
  preview: { fov: 38, dpr: [1, 1.5], lineWidth: 2, arrowCount: 8, progress: true, margin: 1.06 },
  thumbnail: { fov: 34, dpr: 1, lineWidth: 3.5, arrowCount: 7, progress: false, margin: 1.06 },
}

/** Signals readiness after a few rendered frames (used by thumbnails and hover previews). */
function ReadySignal({ onReady }: { onReady: () => void }) {
  const frames = useRef(0)
  const invalidate = useThree((s) => s.invalidate)
  const done = useRef(false)
  useEffect(() => invalidate(), [invalidate])
  useFrame(() => {
    if (done.current) return
    frames.current += 1
    if (frames.current >= 3) {
      done.current = true
      onReady()
    } else {
      invalidate()
    }
  })
  return null
}

/**
 * Scene Manager: composes the display engine's parts for one scene. Loaded lazily so the
 * catalogue does not download three.js. GPU resources are released when it unmounts.
 */
export default function ViewerCanvas(props: ViewerCanvasProps) {
  const { mode, clip, timeline, model, display, trackLabels, onContextLost, onReady } = props
  const palette = SCENE_PALETTES[props.palette]
  const settings = MODE_SETTINGS[mode]
  const scale = useMemo(() => displayScale(clip, MODEL_LENGTH), [clip])
  const padding = (scale * MODEL_LENGTH) / 2
  const trackDisplay: TrackDisplay = {
    trajectory: display.trajectory,
    progress: settings.progress,
    arrows: display.arrows,
    arrowCount: settings.arrowCount,
    labels: display.labels,
    lineWidth: settings.lineWidth,
    scale,
  }

  return (
    <Canvas
      frameloop="demand"
      dpr={settings.dpr}
      camera={{ fov: settings.fov, near: 0.5, far: 8000, position: [200, 120, 200] }}
      gl={{ antialias: true, preserveDrawingBuffer: mode === 'thumbnail', powerPreference: 'default' }}
      aria-label={props.ariaLabel}
      role="img"
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (event) => {
          event.preventDefault()
          onContextLost?.()
        })
      }}
      style={{ touchAction: mode === 'viewer' ? 'none' : 'auto' }}
    >
      <color attach="background" args={[palette.background]} />
      <hemisphereLight args={[palette.hemisphereSky, palette.hemisphereGround, 1.6]} />
      <directionalLight position={[60, 120, 40]} intensity={1.8} />
      <directionalLight position={[-80, 40, -60]} intensity={0.5} />
      <TimelineDriver timeline={timeline} />
      {display.grid ? <Ground bounds={clip.bounds} palette={palette} /> : null}
      {clip.tracks.map((track, i) => (
        <Track
          key={track.id}
          track={track}
          timeline={timeline}
          model={model}
          palette={palette}
          color={trackColor(i, palette.trajectory)}
          label={trackLabels[i] ?? track.id}
          display={trackDisplay}
        />
      ))}
      {display.annotations && props.annotations?.length ? (
        <Annotations annotations={props.annotations} clip={clip} timeline={timeline} texts={props.annotationTexts ?? []} />
      ) : null}
      {mode === 'viewer' ? (
        <InteractiveCamera clip={clip} padding={padding} request={props.view ?? { preset: 'default', nonce: 0 }} reducedMotion={Boolean(props.reducedMotion)} />
      ) : (
        <FixedCamera clip={clip} padding={padding} preset={props.fixedView ?? 'default'} margin={settings.margin} />
      )}
      {onReady ? <ReadySignal onReady={onReady} /> : null}
    </Canvas>
  )
}
