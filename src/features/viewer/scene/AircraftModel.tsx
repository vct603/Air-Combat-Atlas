import { useGLTF } from '@react-three/drei'
import { Suspense, useEffect, useMemo } from 'react'
import { createProceduralAircraft, normalizeModel } from '../../../engine/aircraft.ts'
import { disposeObject3D } from '../../../engine/resources.ts'
import { ErrorBoundary } from '../../../components/ErrorBoundary.tsx'
import { assetUrl } from '../../../lib/assets.ts'
import type { AircraftModel as AircraftModelDef, ProceduralStyle } from '../../../schema/model.ts'

interface Colors {
  body: string
  accent: string
}

function ProceduralModel({ style, colors }: { style: ProceduralStyle; colors: Colors }) {
  const { body, accent } = colors
  const object = useMemo(() => createProceduralAircraft(style, { body, accent }), [style, body, accent])
  useEffect(() => () => disposeObject3D(object), [object])
  return <primitive object={object} />
}

function GltfModel({ file }: { file: string }) {
  // Draco/Meshopt decoders are disabled so no code is fetched from third-party CDNs.
  const gltf = useGLTF(assetUrl(file), false, false)
  const object = useMemo(() => normalizeModel(gltf.scene.clone(true)), [gltf])
  useEffect(() => () => disposeObject3D(object), [object])
  return <primitive object={object} />
}

/** Model Renderer: draws a display model. Changing the model never changes the motion. */
export function AircraftModel({ model, colors }: { model: AircraftModelDef | undefined; colors: Colors }) {
  if (!model) return <ProceduralModel style="jet" colors={colors} />
  if (model.kind === 'procedural') return <ProceduralModel style={model.style} colors={colors} />
  const fallback = <ProceduralModel style={model.fallbackStyle} colors={colors} />
  return (
    <ErrorBoundary fallback={() => fallback}>
      <Suspense fallback={fallback}>
        <GltfModel file={model.file} />
      </Suspense>
    </ErrorBoundary>
  )
}
