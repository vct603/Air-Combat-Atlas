import {
  Box3,
  CircleGeometry,
  ConeGeometry,
  DoubleSide,
  FrontSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three'
import type { ProceduralStyle } from '../schema/model.ts'

/**
 * Model Renderer core.
 *
 * Body frame used everywhere in the engine: nose towards -Z, canopy towards +Y, right wing
 * towards +X. Models are schematic and roughly MODEL_LENGTH units long; they change the
 * look of a scene only, never its motion.
 */
export const MODEL_LENGTH = 6

export interface AircraftColors {
  body: string
  accent: string
}

function material(color: string, options: Partial<{ opacity: number }> = {}) {
  return new MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: 0.55,
    metalness: 0.05,
    transparent: options.opacity !== undefined,
    opacity: options.opacity ?? 1,
    side: options.opacity !== undefined ? DoubleSide : FrontSide,
  })
}

/** Lathe profile given as [radius, position along the body] from tail (+) to nose (-). */
function fuselage(profile: [number, number][], segments: number) {
  const points = profile.map(([r, z]) => new Vector2(r, -z))
  const geometry = new LatheGeometry(points, segments)
  // Lathe revolves around +Y; rotate so the profile axis runs along Z (nose at -Z).
  geometry.rotateX(-Math.PI / 2)
  return geometry
}

/** Flat surface in the XZ plane (outline given as [x, z]), `thickness` thick, centred on y. */
function flatSurface(outline: [number, number][], thickness: number) {
  const shape = new Shape(outline.map(([x, z]) => new Vector2(x, z)))
  const geometry = new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
  geometry.rotateX(Math.PI / 2)
  geometry.translate(0, thickness / 2, 0)
  return geometry
}

/** Vertical surface in the ZY plane (outline given as [z, y]), centred on x = 0. */
function finSurface(outline: [number, number][], thickness: number) {
  const shape = new Shape(outline.map(([z, y]) => new Vector2(z, y)))
  const geometry = new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
  geometry.rotateY(-Math.PI / 2)
  geometry.translate(thickness / 2, 0, 0)
  return geometry
}

/**
 * Mirrors the outline of a right half (x >= 0, first and last points on the centre line)
 * into a closed full-span outline without duplicate points.
 */
function mirrored(points: [number, number][]): [number, number][] {
  const left = points
    .slice(1, -1)
    .reverse()
    .map(([x, z]): [number, number] => [-x, z])
  return [...points, ...left]
}

const STYLES: Record<
  ProceduralStyle,
  {
    body: [number, number][]
    wing: [number, number][]
    tail: [number, number][]
    fin: [number, number][]
    canopy: { z: number; y: number; scale: [number, number, number] }
    propeller: boolean
  }
> = {
  jet: {
    body: [
      [0.0, 3.05],
      [0.3, 3.0],
      [0.46, 2.4],
      [0.5, 0.6],
      [0.44, -1.4],
      [0.26, -2.5],
      [0.0, -3.05],
    ],
    wing: [
      [0.0, -0.9],
      [2.85, 0.95],
      [2.85, 1.45],
      [0.0, 1.55],
    ],
    tail: [
      [0.0, 1.9],
      [1.35, 2.75],
      [1.35, 3.05],
      [0.0, 3.0],
    ],
    fin: [
      [1.7, 0.35],
      [2.75, 1.75],
      [3.1, 1.75],
      [3.05, 0.35],
    ],
    canopy: { z: -1.35, y: 0.42, scale: [0.32, 0.28, 0.85] },
    propeller: false,
  },
  prop: {
    body: [
      [0.0, 3.0],
      [0.18, 2.9],
      [0.4, 1.8],
      [0.55, 0.0],
      [0.58, -1.6],
      [0.5, -2.55],
      [0.32, -2.75],
    ],
    wing: [
      [0.0, -0.75],
      [3.25, -0.35],
      [3.25, 0.25],
      [0.0, 0.65],
    ],
    tail: [
      [0.0, 2.25],
      [1.2, 2.45],
      [1.2, 2.8],
      [0.0, 2.95],
    ],
    fin: [
      [2.05, 0.4],
      [2.55, 1.35],
      [2.95, 1.35],
      [2.95, 0.4],
    ],
    canopy: { z: -0.55, y: 0.5, scale: [0.3, 0.3, 0.7] },
    propeller: true,
  },
  trainer: {
    body: [
      [0.0, 3.0],
      [0.25, 2.9],
      [0.42, 2.1],
      [0.5, 0.2],
      [0.48, -1.6],
      [0.3, -2.6],
      [0.0, -3.0],
    ],
    wing: [
      [0.0, -0.55],
      [2.9, -0.05],
      [2.9, 0.45],
      [0.0, 0.85],
    ],
    tail: [
      [0.0, 2.1],
      [1.2, 2.45],
      [1.2, 2.8],
      [0.0, 2.95],
    ],
    fin: [
      [1.95, 0.35],
      [2.6, 1.5],
      [2.95, 1.5],
      [2.95, 0.35],
    ],
    canopy: { z: -0.95, y: 0.44, scale: [0.3, 0.27, 1.1] },
    propeller: false,
  },
}

/** Builds a low-poly schematic aircraft. Call disposeObject3D() on it when no longer used. */
export function createProceduralAircraft(style: ProceduralStyle, colors: AircraftColors): Group {
  const spec = STYLES[style]
  const group = new Group()
  group.name = `procedural-${style}`
  const body = material(colors.body)
  const accent = material(colors.accent)

  group.add(new Mesh(fuselage(spec.body, 10), body))
  group.add(new Mesh(flatSurface(mirrored(spec.wing), 0.1), body))
  group.add(new Mesh(flatSurface(mirrored(spec.tail), 0.07), body))
  group.add(new Mesh(finSurface(spec.fin, 0.08), accent))

  const canopy = new Mesh(new SphereGeometry(1, 12, 8), material('#1d2a38'))
  canopy.scale.set(...spec.canopy.scale)
  canopy.position.set(0, spec.canopy.y, spec.canopy.z)
  group.add(canopy)

  if (spec.propeller) {
    const spinner = new Mesh(new ConeGeometry(0.2, 0.45, 10), accent)
    spinner.rotation.x = -Math.PI / 2
    spinner.position.z = -3.0
    group.add(spinner)
    const disc = new Mesh(new CircleGeometry(1.05, 24), material('#8a96a3', { opacity: 0.28 }))
    disc.position.z = -2.82
    group.add(disc)
  }

  // Wing-tip markers follow the navigation-light convention (left red, right green), which
  // makes the roll attitude readable without relying on the accent colour alone.
  const tipGeometry = new SphereGeometry(0.13, 8, 6)
  const tipX = Math.max(...spec.wing.map(([x]) => x))
  const tipZ = (spec.wing[1]?.[1] ?? 0) * 0.5 + (spec.wing[2]?.[1] ?? 0) * 0.5
  for (const side of [-1, 1]) {
    const tip = new Mesh(tipGeometry, material(side > 0 ? '#009e73' : '#d55e00'))
    tip.position.set(side * tipX, 0.05, tipZ)
    group.add(tip)
  }
  return group
}

/**
 * Normalises an imported model so it fits the engine's body frame: scaled to MODEL_LENGTH
 * along its longest axis and centred on the origin. Models must be authored nose -Z, up +Y.
 */
export function normalizeModel(object: Object3D, length = MODEL_LENGTH): Object3D {
  const box = new Box3().setFromObject(object)
  const size = box.getSize(new Vector3())
  const longest = Math.max(size.x, size.y, size.z) || 1
  const scale = length / longest
  const center = box.getCenter(new Vector3())
  object.scale.multiplyScalar(scale)
  object.position.sub(center.multiplyScalar(scale))
  const wrapper = new Group()
  wrapper.add(object)
  return wrapper
}
