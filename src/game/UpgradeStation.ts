import * as THREE from 'three'
import type { StaticCollider } from './Collision'

/** Small, non-interactive service/upgrade placeholder for the left side of the stage. */
export class UpgradeStation {
  readonly group = new THREE.Group()
  readonly width = 2.1
  readonly depth = 2.0

  constructor() {
    const pad = new THREE.MeshStandardMaterial({ color: 0x48565c, roughness: 0.86, metalness: 0.12 })
    const charcoal = new THREE.MeshStandardMaterial({ color: 0x2b3539, roughness: 0.67, metalness: 0.42 })
    const blue = new THREE.MeshStandardMaterial({ color: 0x427da2, roughness: 0.72, metalness: 0.12 })
    const yellow = new THREE.MeshStandardMaterial({ color: 0xd0aa3c, roughness: 0.7, metalness: 0.12 })

    this.addBox(this.width, 0.08, this.depth, 0, 0.05, 0, pad)
    this.addBox(1.78, 0.035, 0.08, 0, 0.11, -0.78, yellow)
    this.addBox(1.78, 0.035, 0.08, 0, 0.11, 0.78, yellow)
    this.addBox(0.08, 0.035, 1.56, -0.85, 0.11, 0, yellow)
    this.addBox(0.08, 0.035, 1.56, 0.85, 0.11, 0, yellow)
    this.addBox(0.62, 1.25, 0.38, 0, 0.68, 0.45, charcoal)
    this.addBox(0.74, 0.72, 0.06, 0, 1.13, 0.66, blue)
    this.addBox(0.42, 0.1, 0.07, 0, 1.13, 0.7, yellow)
    this.addBox(0.1, 0.42, 0.07, 0, 1.13, 0.7, yellow)
    this.addBox(0.11, 0.66, 0.11, 0.72, 0.43, -0.54, charcoal)
    this.addBox(0.52, 0.1, 0.11, 0.72, 0.72, -0.54, yellow)
    this.addBox(0.1, 0.42, 0.11, 0.53, 0.88, -0.54, yellow)
  }

  getCollider(): StaticCollider {
    return {
      minX: this.group.position.x - this.width / 2,
      maxX: this.group.position.x + this.width / 2,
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
