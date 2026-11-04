import * as THREE from 'three'
import { addBollard, addCardboardBox, addElectricalPanel, addHazardStripeGroup, addPallet, addPipeRun, addSafetyCabinet, addSignPanel, createWarehousePropMaterials } from './WarehouseProps'

// A slightly tighter 10.5 × 13.2 m usable arena within a modest visual floor margin.
export const warehouseBounds = { minX: -5.25, maxX: 5.25, minZ: -7, maxZ: 6.2 }

/** Compact 12.4 m × 15.6 m warehouse, preserving the v0.1 industrial composition. */
export class Warehouse {
  readonly group = new THREE.Group()
  private readonly stageHidden: THREE.Object3D[] = []
  private readonly stageOnly: THREE.Object3D[] = []

  constructor() {
    const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x999e94, roughness: 0.94, metalness: 0.02 })
    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xb6baae, roughness: 0.97 })
    const steelMaterial = new THREE.MeshStandardMaterial({ color: 0x354247, roughness: 0.6, metalness: 0.7 })
    const markingMaterial = new THREE.MeshStandardMaterial({ color: 0xd7ad45, roughness: 0.82 })
    const propMaterials = createWarehousePropMaterials()
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 15.6), floorMaterial)
    floor.position.z = -0.3
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    this.group.add(floor)

    const backWall = this.addBox(12.4, 6.6, 0.35, 0, 3.3, -8.1, wallMaterial, true)
    const sideWall = this.addBox(0.35, 4.4, 10.5, -6.2, 2.2, -2.85, wallMaterial, true)
    // The visible dollhouse wall keeps its floor junction at Y=0 while covering the upper props.
    const lowBackWall = this.addBox(12.4, 6.0, 0.36, 0, 3.0, -8.08, wallMaterial, true)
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
    this.addWarehouseDetails(markingMaterial, propMaterials)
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

  private addWarehouseDetails(markingMaterial: THREE.Material, materials: ReturnType<typeof createWarehousePropMaterials>): void {
    this.addMarking(3.05, 1.35, 0.08, 4.7, markingMaterial)
    this.addMarking(5.05, 1.35, 0.08, 4.7, markingMaterial)
    this.addMarking(4.05, -0.82, 1.95, 0.08, markingMaterial)
    this.addMarking(4.05, 3.52, 1.95, 0.08, markingMaterial)
    addHazardStripeGroup(this.group, 0, 0.018, -7.02, 7, 0.34, 0.24, materials)
    addHazardStripeGroup(this.group, -3.85, 0.018, 0.12, 5, 0.24, 0.18, materials)

    addBollard(this.group, -3.1, 0, -5.95, materials)
    addBollard(this.group, 3.18, 0, 3.9, materials)
    addBollard(this.group, 5.0, 0, -0.6, materials)
    addBollard(this.group, -5.0, 0, -0.5, materials)

    addPallet(this.group, -4.7, 0, -7.35, materials)
    addPallet(this.group, 4.55, 0, -7.35, materials)
    addCardboardBox(this.group, -4.7, 0.18, -7.35, 0.9, materials)
    addCardboardBox(this.group, -4.35, 0.18, -7.4, 0.7, materials)
    addCardboardBox(this.group, 4.55, 0.18, -7.35, 0.82, materials)
    addCardboardBox(this.group, 4.25, 0.18, -7.25, 0.62, materials)

    addElectricalPanel(this.group, -4.1, 2.75, -7.83, materials)
    addSafetyCabinet(this.group, 3.35, 1.15, -7.83, materials)
    addPipeRun(this.group, 2.4, 4.55, -7.84, 3.0, materials)
    addPipeRun(this.group, -2.5, 5.1, -7.84, 2.1, materials)
    addSignPanel(this.group, 0.2, 5.0, -7.84, materials)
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
