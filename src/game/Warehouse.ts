import * as THREE from 'three'

// Floor edges are ±8 × ±11; these values leave a forklift-width safety margin.
export const warehouseBounds = { minX: -6.8, maxX: 6.8, minZ: -9.4, maxZ: 8.4 }

/** Compact 16 m × 22 m warehouse: one world unit is approximately one metre. */
export class Warehouse {
  readonly group = new THREE.Group()

  constructor() {
    const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x616b70, roughness: 0.9, metalness: 0.05 })
    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x8c9699, roughness: 0.95 })
    const steelMaterial = new THREE.MeshStandardMaterial({ color: 0x2f3b43, roughness: 0.6, metalness: 0.7 })
    const markingMaterial = new THREE.MeshStandardMaterial({ color: 0xc8b771, roughness: 0.8 })
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 22), floorMaterial)
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    this.group.add(floor)

    // Open-front composition preserves a clean view into the playable arena.
    this.addBox(16, 6.6, 0.35, 0, 3.3, -11, wallMaterial, true)
    this.addBox(0.35, 4.4, 15, -8, 2.2, -3.5, wallMaterial, true)
    for (const x of [-7.55, -2.6, 2.6, 7.55]) this.addBox(0.38, 6.6, 0.38, x, 3.3, -10.72, steelMaterial, true)
    for (const z of [-8.2, -2.2, 3.8]) {
      this.addBox(0.42, 5.8, 0.42, -7.72, 2.9, z, steelMaterial, true)
      this.addBox(0.42, 5.8, 0.42, 7.72, 2.9, z, steelMaterial, true)
    }
    this.addBox(15.7, 0.34, 0.34, 0, 6.05, -10.72, steelMaterial, true)
    this.addBox(15.7, 0.28, 0.28, 0, 5.2, -10.54, steelMaterial, true)
    this.addBox(0.28, 0.28, 15, -7.72, 5.55, -3.5, steelMaterial, true)
    this.addBox(0.28, 0.28, 15, 7.72, 5.55, -3.5, steelMaterial, true)
    this.addMarking(-3.9, -4.5, 0.12, 5.2, markingMaterial)
    this.addMarking(-3.9, 3.3, 0.12, 3.8, markingMaterial)
    this.addMarking(4.8, -5.8, 0.12, 4.5, markingMaterial)
  }

  private addMarking(x: number, z: number, width: number, depth: number, material: THREE.Material): void {
    const marking = new THREE.Mesh(new THREE.BoxGeometry(width, 0.012, depth), material)
    marking.position.set(x, 0.01, z)
    this.group.add(marking)
  }

  private addBox(width: number, height: number, depth: number, x: number, y: number, z: number, material: THREE.Material, castsShadow: boolean): void {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material)
    mesh.position.set(x, y, z)
    mesh.castShadow = castsShadow
    mesh.receiveShadow = true
    this.group.add(mesh)
  }
}
