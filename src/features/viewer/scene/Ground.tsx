import { Grid } from '@react-three/drei'
import type { Box3 } from 'three'
import { Vector3 } from 'three'
import type { ScenePalette } from '../../../engine/scene.ts'

/** Ground grid at y = 0, fading out with distance. */
export function Ground({ bounds, palette }: { bounds: Box3; palette: ScenePalette }) {
  const size = bounds.getSize(new Vector3())
  const extent = Math.max(size.x, size.z, 60)
  const cell = extent > 300 ? 20 : 10
  return (
    <Grid
      position={[0, 0, 0]}
      args={[10, 10]}
      cellSize={cell}
      cellThickness={0.6}
      cellColor={palette.grid}
      sectionSize={cell * 5}
      sectionThickness={1}
      sectionColor={palette.gridSection}
      fadeDistance={extent * 3}
      fadeStrength={1.5}
      infiniteGrid
      followCamera={false}
    />
  )
}
