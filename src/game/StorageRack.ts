import * as THREE from 'three'
import type { StaticCollider } from './Collision'
import { Crate, type CrateType } from './Crate'

export type RackSlotRequirement = 'red' | 'green' | 'blue' | 'brown'

export type RackSlot = {
  row: number
  column: number
  requirement: RackSlotRequirement
  occupied: boolean
  anchor: THREE.Group
  highlight: THREE.LineSegments
  highlightMaterial: THREE.LineBasicMaterial
}

/** A readable 3 × 3 rack with stable anchors for the future crate-placement pass. */
export class StorageRack {
  readonly group = new THREE.Group()
  readonly width = 4.8
  readonly height = 4.1
  readonly depth = 0.82
  readonly slots: RackSlot[] = []
  private wrongFeedbackCooldown = 0
  private wrongFeedbackRemaining = 0
  private wrongFeedbackSlot: RackSlot | null = null
  private placementPulseRemaining = 0
  private placementPulseSlot: RackSlot | null = null

  constructor() {
    const steel = new THREE.MeshStandardMaterial({ color: 0x354247, roughness: 0.55, metalness: 0.72 })
    const shelf = new THREE.MeshStandardMaterial({ color: 0x6b7971, roughness: 0.82, metalness: 0.22 })
    const neutralSlot = new THREE.MeshStandardMaterial({ color: 0x55645f, roughness: 0.9, metalness: 0.16 })
    const accents = [0xb64a43, 0x4d9659, 0x487db6].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.12 }))

    for (const x of [-this.width / 2 + 0.16, -0.78, 0.78, this.width / 2 - 0.16]) {
      this.addBox(0.18, this.height, 0.18, x, this.height / 2, 0, steel)
    }
    for (const y of [0.22, 1.55, 2.88, 4.02]) {
      this.addBox(this.width, 0.16, this.depth, 0, y, 0, shelf)
    }
    this.addBox(0.42, 0.08, 0.5, -2.15, 0.1, -0.02, steel)
    this.addBox(0.42, 0.08, 0.5, 2.15, 0.1, -0.02, steel)
    this.addDiagonalBrace(-1.9, 1.55, -0.43, steel, -1)
    this.addDiagonalBrace(1.9, 1.55, -0.43, steel, 1)

    const slotY = [3.42, 2.09, 0.76]
    const slotX = [-1.56, 0, 1.56]
    for (let row = 0; row < 3; row += 1) {
      for (let column = 0; column < 3; column += 1) {
        const x = slotX[column]
        const y = slotY[row]
        this.addBox(1.26, 1.0, 0.06, x, y, -0.38, neutralSlot)
        if (row === 0) this.addBox(1.06, 0.12, 0.1, x, y + 0.45, 0.43, accents[column])
        const anchor = new THREE.Group()
        anchor.position.set(x, y - 0.17, 0.22)
        const requirement: RackSlotRequirement = row === 0 ? (['red', 'green', 'blue'] as const)[column] : 'brown'
        const highlightMaterial = new THREE.LineBasicMaterial({
          color: requirement === 'brown' ? 0xffd98a : accents[column].color,
          transparent: true,
          opacity: 0,
          depthTest: false,
          depthWrite: false,
        })
        const highlight = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.34, 1.08, 0.1)), highlightMaterial)
        highlight.position.set(0, 0, 0.22)
        highlight.renderOrder = 3
        anchor.add(highlight)
        this.group.add(anchor)
        this.slots.push({ row, column, requirement, occupied: false, anchor, highlight, highlightMaterial })
      }
    }
  }

  getSlotWorldPosition(row: number, column: number): THREE.Vector3 {
    const slot = this.getSlot(row, column)
    return slot.anchor.getWorldPosition(new THREE.Vector3())
  }

  getTargetSlot(crateType: CrateType): RackSlot | null {
    if (crateType === 'brown') return this.getNextAvailableNeutralSlot()
    const slot = this.slots.find((candidate) => candidate.requirement === crateType)
    return slot && !slot.occupied ? slot : null
  }

  getNextAvailableNeutralSlot(): RackSlot | null {
    const neutralOrder = [
      [2, 0], [2, 1], [2, 2],
      [1, 0], [1, 1], [1, 2],
    ] as const
    for (const [row, column] of neutralOrder) {
      const slot = this.getSlot(row, column)
      if (!slot.occupied) return slot
    }
    return null
  }

  canPlace(crateType: CrateType, slot: RackSlot): boolean {
    return !slot.occupied && slot.requirement === crateType
  }

  getSlotApproachPosition(slot: RackSlot, target: THREE.Vector3): THREE.Vector3 {
    slot.anchor.getWorldPosition(target)
    target.z += 1.2
    return target
  }

  getNearestColumn(worldX: number): number {
    let nearestColumn = 0
    let nearestDistance = Number.POSITIVE_INFINITY
    for (let column = 0; column < 3; column += 1) {
      const distance = Math.abs(this.getSlot(0, column).anchor.getWorldPosition(_scratchWorldPosition).x - worldX)
      if (distance < nearestDistance) {
        nearestDistance = distance
        nearestColumn = column
      }
    }
    return nearestColumn
  }

  setSlotHighlight(slot: RackSlot, strength: number, pulse = 0, wrong = false): void {
    slot.highlightMaterial.color.setHex(wrong ? 0xa85a56 : slot.requirement === 'brown' ? 0xffd98a : [0xb64a43, 0x4d9659, 0x487db6][slot.column])
    slot.highlightMaterial.opacity = THREE.MathUtils.clamp(strength + pulse, 0, 1)
  }

  clearHighlights(): void {
    for (const slot of this.slots) slot.highlightMaterial.opacity = 0
  }

  triggerWrongFeedback(slot: RackSlot): boolean {
    if (this.wrongFeedbackCooldown > 0) return false
    this.wrongFeedbackCooldown = 0.65
    this.wrongFeedbackRemaining = 0.24
    this.wrongFeedbackSlot = slot
    return true
  }

  update(deltaTime: number): void {
    this.wrongFeedbackCooldown = Math.max(0, this.wrongFeedbackCooldown - deltaTime)
    this.wrongFeedbackRemaining = Math.max(0, this.wrongFeedbackRemaining - deltaTime)
    if (this.wrongFeedbackRemaining === 0) this.wrongFeedbackSlot = null
    this.placementPulseRemaining = Math.max(0, this.placementPulseRemaining - deltaTime)
    if (this.placementPulseRemaining === 0) this.placementPulseSlot = null
  }

  triggerPlacementSuccess(slot: RackSlot): void {
    this.placementPulseSlot = slot
    this.placementPulseRemaining = 0.36
  }

  applyPlacementSuccessPulse(): void {
    if (!this.placementPulseSlot || this.placementPulseRemaining <= 0) return
    const strength = 0.32 + (this.placementPulseRemaining / 0.36) * 0.58
    this.setSlotHighlight(this.placementPulseSlot, strength)
  }

  isWrongFeedbackActive(slot: RackSlot): boolean {
    return this.wrongFeedbackSlot === slot && this.wrongFeedbackRemaining > 0
  }

  commitPlacement(slot: RackSlot, crate: Crate): boolean {
    if (!this.canPlace(crate.type, slot)) return false
    crate.group.position.set(0, 0, 0)
    crate.group.quaternion.identity()
    slot.occupied = true
    return true
  }

  attachCrateToSlot(slot: RackSlot, crate: Crate): void {
    if (!slot.occupied) slot.anchor.attach(crate.group)
  }

  getStoredCount(): number {
    return this.slots.reduce((count, slot) => count + (slot.occupied ? 1 : 0), 0)
  }

  isFull(): boolean {
    return this.getStoredCount() === this.slots.length
  }

  private getSlot(row: number, column: number): RackSlot {
    const slot = this.slots.find((candidate) => candidate.row === row && candidate.column === column)
    if (!slot) throw new RangeError(`Storage rack slot ${row}, ${column} does not exist.`)
    return slot
  }

  getCollider(): StaticCollider {
    return {
      minX: this.group.position.x - this.width / 2 + 0.05,
      maxX: this.group.position.x + this.width / 2 - 0.05,
      minZ: this.group.position.z - this.depth / 2,
      maxZ: this.group.position.z + this.depth / 2,
    }
  }

  private addBox(width: number, height: number, depth: number, x: number, y: number, z: number, material: THREE.Material): void {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.group.add(mesh)
  }

  private addDiagonalBrace(x: number, y: number, z: number, material: THREE.Material, direction: number): void {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.35, 0.08), material)
    brace.position.set(x, y, z)
    brace.rotation.z = direction * 0.38
    brace.castShadow = true
    brace.receiveShadow = true
    this.group.add(brace)
  }
}

const _scratchWorldPosition = new THREE.Vector3()
