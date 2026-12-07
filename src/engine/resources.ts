import type { Material, Object3D, Texture } from 'three'

/**
 * GPU resource helpers. React Three Fiber disposes objects it creates declaratively;
 * objects created imperatively (procedural models, loaded GLTF clones) must be released
 * with these helpers when a page is left.
 */

function isTexture(value: unknown): value is Texture {
  return typeof value === 'object' && value !== null && (value as Texture).isTexture === true
}

export function disposeMaterial(material: Material) {
  for (const value of Object.values(material)) {
    if (isTexture(value)) value.dispose()
  }
  material.dispose()
}

export function disposeObject3D(root: Object3D) {
  root.traverse((object) => {
    const mesh = object as Object3D & {
      geometry?: { dispose(): void }
      material?: Material | Material[]
    }
    mesh.geometry?.dispose()
    if (Array.isArray(mesh.material)) mesh.material.forEach(disposeMaterial)
    else if (mesh.material) disposeMaterial(mesh.material)
  })
}
