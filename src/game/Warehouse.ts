import * as THREE from 'three'

// A slightly tighter 10.5 × 13.2 m usable arena within a modest visual floor margin.
export const warehouseBounds = { minX: -5.25, maxX: 5.25, minZ: -7, maxZ: 6.2 }

/** Compact 12.4 m × 15.6 m warehouse, preserving the v0.1 industrial composition. */
export class Warehouse {
  readonly group = new THREE.Group()
  private readonly stageHidden: THREE.Object3D[] = []
  private readonly stageOnly: THREE.Object3D[] = []

  constructor() {
    const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x616b70, roughness: 0.9, metalness: 0.05 })
    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x8c9699, roughness: 0.95 })
    const steelMaterial = new THREE.MeshStandardMaterial({ color: 0x2f3b43, roughness: 0.6, metalness: 0.7 })
    const markingMaterial = new THREE.MeshStandardMaterial({ color: 0xc8b771, roughness: 0.8 })
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 15.6), floorMaterial)
    floor.position.z = -0.3
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    this.group.add(floor)

    const backWall = this.addBox(12.4, 6.6, 0.35, 0, 3.3, -8.1, wallMaterial, true)
    const sideWall = this.addBox(0.35, 4.4, 10.5, -6.2, 2.2, -2.85, wallMaterial, true)
    const lowBackWall = this.addBox(12.4, 2.8, 0.36, 0, 1.4, -8.08, wallMaterial, true)
    lowBackWall.visible = false
    this.stageHidden.push(backWall, sideWall)
    this.stageOnly.push(lowBackWall)
    for (const x of [-5.75, -1.9, 1.9, 5.75]) this.stageHidden.push(this.addBox(0.38, 6.6, 0.38, x, 3.3, -7.82, steelMaterial, true))
    for (const z of [-5.8, -0.8, 4.2]) {
      const leftColumn = this.addBox(0.42, 5.8, 0.42, -5.92, 2.9, z, steelMaterial, true)
      const rightColumn = this.addBox(0.42, 5.8, 0.42, 5.92, 2.9, z, steelMaterial, true)
      if (z === 4.2 || z === -0.8) this.stageHidden.push(leftColumn, rightColumn)
    }
    this.stageHidden.push(this.addBox(12.1, 0.34, 0.34, 0, 6.05, -7.82, steelMaterial, true))
    this.stageHidden.push(this.addBox(12.1, 0.28, 0.28, 0, 5.2, -7.64, steelMaterial, true))
    this.stageHidden.push(this.addBox(0.28, 0.28, 10.5, -5.92, 5.55, -2.55, steelMaterial, true))
    this.stageHidden.push(this.addBox(0.28, 0.28, 10.5, 5.92, 5.55, -2.55, steelMaterial, true))
    this.addMarking(-3.1, -3.1, 0.12, 4.2, markingMaterial)
    this.addMarking(-3.1, 3.1, 0.12, 2.8, markingMaterial)
    this.addMarking(3.8, -4.2, 0.12, 3.7, markingMaterial)
  }

  /** Switches to the open dollhouse shell used by the bounded playable stage. */
  setStagePresentation(enabled: boolean): void {
    for (const piece of this.stageHidden) piece.visible = !enabled
    for (const piece of this.stageOnly) piece.visible = enabled
  }

  private addMarking(x: number, z: number, width: number, depth: number, material: THREE.Material): void {
    const marking = new THREE.Mesh(new THREE.BoxGeometry(width, 0.012, depth), material)
    marking.position.set(x, 0.01, z)
    this.group.add(marking)
  }

  private addBox(width: number, height: number, depth: number, x: number, y: number, z: number, material: THREE.Material, castsShadow: boolean): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material)
    mesh.position.set(x, y, z)
    mesh.castShadow = castsShadow
    mesh.receiveShadow = true
    this.group.add(mesh)
    return mesh
  }
}
