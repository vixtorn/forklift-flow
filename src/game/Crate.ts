import * as THREE from 'three'

export type CrateType = 'brown' | 'red' | 'green' | 'blue'
export type InteractionHighlight = 'off' | 'moving' | 'waiting' | 'near' | 'valid'

const crateGeometry = new THREE.BoxGeometry(0.92, 0.88, 0.92)
const bandGeometry = new THREE.BoxGeometry(0.1, 0.91, 0.96)
const topBandGeometry = new THREE.BoxGeometry(0.96, 0.06, 0.12)
const labelGeometry = new THREE.BoxGeometry(0.34, 0.2, 0.025)

const crateMaterials: Record<CrateType, THREE.MeshStandardMaterial> = {
  brown: new THREE.MeshStandardMaterial({ color: 0xb77c4f, roughness: 0.88, metalness: 0.02 }),
  red: new THREE.MeshStandardMaterial({ color: 0xae4c47, roughness: 0.78, metalness: 0.04 }),
  green: new THREE.MeshStandardMaterial({ color: 0x4f8759, roughness: 0.78, metalness: 0.04 }),
  blue: new THREE.MeshStandardMaterial({ color: 0x4d78ab, roughness: 0.78, metalness: 0.04 }),
}

const brownBandMaterial = new THREE.MeshStandardMaterial({ color: 0x765039, roughness: 0.9, metalness: 0.01 })
const colorBandMaterial = new THREE.MeshStandardMaterial({ color: 0x354147, roughness: 0.78, metalness: 0.12 })
const labelMaterial = new THREE.MeshStandardMaterial({ color: 0xd7c7a6, roughness: 0.92, metalness: 0 })

/** Lightweight cargo object that can later be re-parented to the forklift. */
export class Crate {
  readonly group = new THREE.Group()
  readonly width = 0.92
  readonly height = 0.88
  readonly depth = 0.92
  readonly type: CrateType
  private readonly outlineMaterial: THREE.LineBasicMaterial
  private interactionHighlight: InteractionHighlight = 'off'

  constructor(type: CrateType) {
    this.type = type
    this.outlineMaterial = new THREE.LineBasicMaterial({
      color: 0xffe5a3,
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
    })
    const bandMaterial = type === 'brown' ? brownBandMaterial : colorBandMaterial
    this.addMesh(crateGeometry, crateMaterials[type], 0, 0, 0)
    this.addMesh(bandGeometry, bandMaterial, -0.25, 0, 0)
    this.addMesh(bandGeometry, bandMaterial, 0.25, 0, 0)
    this.addMesh(topBandGeometry, bandMaterial, 0, this.height / 2 + 0.02, 0)
    this.addMesh(labelGeometry, labelMaterial, 0, 0.06, this.depth / 2 + 0.015)
    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(crateGeometry), this.outlineMaterial)
    outline.scale.setScalar(1.015)
    outline.renderOrder = 2
    this.group.add(outline)
  }

  setInteractionHighlight(state: InteractionHighlight): void {
    this.interactionHighlight = state
    if (state === 'off') this.outlineMaterial.opacity = 0
  }

  updateInteractionHighlight(elapsedSeconds: number): void {
    const pulse = Math.sin(elapsedSeconds * Math.PI * 2 / 1.2) * 0.045
    const opacityByState: Record<InteractionHighlight, number> = {
      off: 0,
      moving: 0,
      waiting: 0.42 + pulse,
      near: 0.62 + pulse,
      valid: 0.86 + pulse,
    }
    this.outlineMaterial.opacity = THREE.MathUtils.clamp(opacityByState[this.interactionHighlight], 0, 1)
  }

  setPickupHighlight(strength: number, pulse = 0): void {
    this.interactionHighlight = 'off'
    this.outlineMaterial.opacity = THREE.MathUtils.clamp(strength + pulse, 0, 1)
  }

  private addMesh(geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number): void {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.group.add(mesh)
  }
}
