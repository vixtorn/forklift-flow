import * as THREE from 'three'
import type { StaticCollider } from './Collision'

/** A readable 3 × 3 rack with stable anchors for the future crate-placement pass. */
export class StorageRack {
  readonly group = new THREE.Group()
  readonly width = 4.8
  readonly height = 4.1
  readonly depth = 0.82
  readonly slotAnchors: THREE.Vector3[][] = []

  constructor() {
    const steel = new THREE.MeshStandardMaterial({ color: 0x29353a, roughness: 0.55, metalness: 0.72 })
    const shelf = new THREE.MeshStandardMaterial({ color: 0x647075, roughness: 0.82, metalness: 0.22 })
    const neutralSlot = new THREE.MeshStandardMaterial({ color: 0x4b575c, roughness: 0.9, metalness: 0.16 })
    const accents = [0xb64a43, 0x4d9659, 0x487db6].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.12 }))

    for (const x of [-this.width / 2 + 0.16, -0.78, 0.78, this.width / 2 - 0.16]) {
      this.addBox(0.18, this.height, 0.18, x, this.height / 2, 0, steel)
    }
    for (const y of [0.22, 1.55, 2.88, 4.02]) {
      this.addBox(this.width, 0.16, this.depth, 0, y, 0, shelf)
    }

    const slotY = [3.42, 2.09, 0.76]
    const slotX = [-1.56, 0, 1.56]
    for (let row = 0; row < 3; row += 1) {
      const anchors: THREE.Vector3[] = []
      for (let column = 0; column < 3; column += 1) {
        const x = slotX[column]
        const y = slotY[row]
        this.addBox(1.26, 1.0, 0.06, x, y, -0.38, neutralSlot)
        if (row === 0) this.addBox(1.06, 0.12, 0.1, x, y + 0.45, 0.43, accents[column])
        anchors.push(new THREE.Vector3(x, y - 0.17, 0.22))
      }
      this.slotAnchors.push(anchors)
    }
  }

  getSlotWorldPosition(row: number, column: number): THREE.Vector3 {
    const slot = this.slotAnchors[row]?.[column]
    if (!slot) throw new RangeError(`Storage rack slot ${row}, ${column} does not exist.`)
    return this.group.localToWorld(slot.clone())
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
}
