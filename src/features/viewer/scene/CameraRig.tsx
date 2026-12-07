import { CameraControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { type ComponentRef, useEffect, useLayoutEffect, useRef } from 'react'
import { Vector3, type PerspectiveCamera } from 'three'
import type { AnimationClip } from '../../../engine/animation.ts'
import { framePoints, type ViewPreset } from '../../../engine/camera.ts'

export interface ViewRequest {
  preset: ViewPreset
  /** Increment to re-apply the same preset (e.g. "reset view"). */
  nonce: number
}

/**
 * Camera Controller: free orbit / pan / zoom with mouse and touch, plus framing presets.
 * Transitions are skipped when reduced motion is requested.
 */
export function InteractiveCamera({
  clip,
  padding,
  request,
  reducedMotion,
}: {
  clip: AnimationClip
  /** World-space padding around the path (half the displayed model length). */
  padding: number
  request: ViewRequest
  reducedMotion: boolean
}) {
  const controls = useRef<ComponentRef<typeof CameraControls>>(null)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  const first = useRef(true)
  const radius = clip.bounds.getSize(new Vector3()).length() / 2 || 50
  // Latest values read when a view is requested; resizing alone does not re-frame the view.
  const latest = useRef({ fov: camera.fov, aspect: 1, reducedMotion })
  useLayoutEffect(() => {
    latest.current = { fov: camera.fov, aspect: size.width / Math.max(1, size.height), reducedMotion }
  })

  useEffect(() => {
    const instance = controls.current
    if (!instance) return
    const { fov, aspect, reducedMotion: reduce } = latest.current
    const framing = framePoints(clip.framingPoints, request.preset, { fov, aspect, padding })
    const smooth = !first.current && !reduce
    first.current = false
    void instance.setLookAt(...framing.position, ...framing.target, smooth)
  }, [clip, padding, request.preset, request.nonce])

  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={radius * 0.15}
      maxDistance={radius * 8}
      smoothTime={reducedMotion ? 0 : 0.25}
      draggingSmoothTime={reducedMotion ? 0 : 0.1}
    />
  )
}

/** Fixed camera for thumbnails and hover previews. */
export function FixedCamera({ clip, padding, preset, margin }: { clip: AnimationClip; padding: number; preset: ViewPreset; margin?: number }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    const framing = framePoints(clip.framingPoints, preset, { fov: camera.fov, aspect: size.width / Math.max(1, size.height), margin, padding })
    camera.position.set(...framing.position)
    camera.lookAt(...framing.target)
    camera.updateProjectionMatrix()
    invalidate()
  }, [clip, padding, preset, margin, camera, size.width, size.height, invalidate])
  return null
}
