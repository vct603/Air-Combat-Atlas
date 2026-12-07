import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { sampleTrack, type ClipTrack } from '../../../engine/animation.ts'
import type { ScenePalette } from '../../../engine/scene.ts'
import type { Timeline } from '../../../engine/timeline.ts'
import type { AircraftModel as AircraftModelDef } from '../../../schema/model.ts'
import { AircraftModel } from './AircraftModel.tsx'
import { DirectionArrows, Trajectory } from './Trajectory.tsx'

export interface TrackDisplay {
  trajectory: boolean
  progress: boolean
  arrows: boolean
  arrowCount: number
  labels: boolean
  lineWidth: number
  /** Uniform schematic scale for the model, arrows and label offset (see displayScale). */
  scale: number
}

/** One aircraft: its model, path, direction arrows and label, all driven by the timeline. */
export function Track({
  track,
  timeline,
  model,
  palette,
  color,
  label,
  display,
}: {
  track: ClipTrack
  timeline: Timeline
  model: AircraftModelDef | undefined
  palette: ScenePalette
  color: string
  label: string
  display: TrackDisplay
}) {
  const aircraft = useRef<Group>(null)
  const labelAnchor = useRef<Group>(null)

  // Every frame, sample the pose from absolute time: no incremental drift.
  useFrame(() => {
    const object = aircraft.current
    if (!object) return
    sampleTrack(track, timeline.time, object.position, object.quaternion)
    labelAnchor.current?.position.set(object.position.x, object.position.y + 2.5 * display.scale, object.position.z)
  })

  return (
    <>
      {display.trajectory ? (
        <Trajectory
          track={track}
          timeline={timeline}
          color={color}
          faintColor={palette.trajectoryFaint}
          progress={display.progress}
          width={display.lineWidth}
        />
      ) : null}
      {display.arrows ? <DirectionArrows track={track} color={color} count={display.arrowCount} size={display.scale} /> : null}
      <group ref={aircraft} scale={display.scale}>
        <AircraftModel model={model} colors={{ body: palette.aircraftBody, accent: color }} />
      </group>
      <group ref={labelAnchor}>
        {display.labels ? (
          <Html center zIndexRange={[20, 0]} className="pointer-events-none select-none">
            <span className="whitespace-nowrap rounded-full border border-line bg-surface/90 px-2 py-0.5 text-xs font-medium text-ink shadow-sm">
              {label}
            </span>
          </Html>
        ) : null}
      </group>
    </>
  )
}
