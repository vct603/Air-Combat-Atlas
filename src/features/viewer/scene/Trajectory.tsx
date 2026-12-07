import { Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { type ComponentRef, useLayoutEffect, useMemo, useRef } from 'react'
import { ConeGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Vector3 } from 'three'
import type { ClipTrack } from '../../../engine/animation.ts'
import type { Timeline } from '../../../engine/timeline.ts'
import { directionMarkers, drawnSegmentsAt } from '../../../engine/trajectory.ts'

function toPoints(track: ClipTrack): [number, number, number][] {
  const points: [number, number, number][] = []
  for (let i = 0; i < track.positions.length; i += 3) {
    points.push([track.positions[i] ?? 0, track.positions[i + 1] ?? 0, track.positions[i + 2] ?? 0])
  }
  return points
}

/**
 * Trajectory Renderer: a faint full path plus a highlighted part that ends at the current
 * time. The highlight only changes how many segments are drawn (no geometry rebuild).
 */
export function Trajectory({
  track,
  timeline,
  color,
  faintColor,
  progress,
  width = 2.5,
}: {
  track: ClipTrack
  timeline: Timeline
  color: string
  faintColor: string
  progress: boolean
  width?: number
}) {
  const points = useMemo(() => toPoints(track), [track])
  const progressRef = useRef<ComponentRef<typeof Line>>(null)

  useFrame(() => {
    const line = progressRef.current
    if (!line) return
    const geometry = line.geometry as { instanceCount: number }
    geometry.instanceCount = drawnSegmentsAt(track, timeline.time)
  })

  if (!progress) return <Line points={points} color={color} lineWidth={width} />
  return (
    <>
      <Line points={points} color={faintColor} lineWidth={width * 0.7} transparent opacity={0.7} />
      <Line ref={progressRef} points={points} color={color} lineWidth={width} />
    </>
  )
}

/** Small cones along the path pointing in the direction of travel. */
export function DirectionArrows({ track, color, count, size = 1 }: { track: ClipTrack; color: string; count: number; size?: number }) {
  const markers = useMemo(() => directionMarkers(track, count), [track, count])
  const mesh = useMemo(() => {
    const geometry = new ConeGeometry(0.9 * size, 2.6 * size, 10)
    const material = new MeshBasicMaterial({ color })
    const instanced = new InstancedMesh(geometry, material, Math.max(1, markers.length))
    const matrix = new Matrix4()
    const scale = new Vector3(1, 1, 1)
    markers.forEach((marker, i) => {
      instanced.setMatrixAt(i, matrix.compose(marker.position, marker.quaternion, scale))
    })
    instanced.count = markers.length
    instanced.instanceMatrix.needsUpdate = true
    instanced.computeBoundingSphere()
    return instanced
  }, [markers, color, size])

  useLayoutEffect(
    () => () => {
      mesh.geometry.dispose()
      ;(mesh.material as MeshBasicMaterial).dispose()
      mesh.dispose()
    },
    [mesh],
  )

  return <primitive object={mesh} />
}
