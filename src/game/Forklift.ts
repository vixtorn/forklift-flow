import * as THREE from 'three'

/** Static placeholder; local forward is negative Z. `forkLiftGroup` is reserved for future lifting. */
export class Forklift {
  readonly group = new THREE.Group()
  readonly forkLiftGroup = new THREE.Group()

  constructor() {
    const yellow = new THREE.MeshStandardMaterial({ color: 0xf3b316, roughness: 0.58, metalness: 0.18 })
    const charcoal = new THREE.MeshStandardMaterial({ color: 0x20272a, roughness: 0.72, metalness: 0.18 })
    const steel = new THREE.MeshStandardMaterial({ color: 0x69767a, roughness: 0.38, metalness: 0.82 })
    const tire = new THREE.MeshStandardMaterial({ color: 0x16191a, roughness: 0.92 })
    const skin = new THREE.MeshStandardMaterial({ color: 0xe9aa7b, roughness: 0.85 })
    const uniform = new THREE.MeshStandardMaterial({ color: 0x3d7794, roughness: 0.8 })
    const helmet = new THREE.MeshStandardMaterial({ color: 0xf5d14e, roughness: 0.65 })
    this.addBox(1.72, 0.38, 2.15, 0, 0.68, 0.12, yellow)
    this.addBox(1.52, 0.62, 1.1, 0, 1.05, 0.48, yellow)
    this.addBox(1.35, 0.15, 0.78, 0, 1.43, 0.53, charcoal)
    this.addBox(0.78, 0.12, 0.76, 0, 1.53, 0.28, charcoal)
    this.addWheel(-0.92, 0.34, -0.55, tire, steel); this.addWheel(0.92, 0.34, -0.55, tire, steel)
    this.addWheel(-0.88, 0.34, 0.9, tire, steel); this.addWheel(0.88, 0.34, 0.9, tire, steel)
    this.addBox(0.16, 2.55, 0.16, -0.62, 1.72, -1.15, charcoal)
    this.addBox(0.16, 2.55, 0.16, 0.62, 1.72, -1.15, charcoal)
    this.addBox(1.38, 0.14, 0.18, 0, 2.75, -1.15, charcoal)
    this.addBox(1.3, 0.18, 0.18, 0, 1.15, -1.2, steel)
    this.forkLiftGroup.position.set(0, 0, -1.18)
    this.addFork(-0.38, steel); this.addFork(0.38, steel)
    this.group.add(this.forkLiftGroup)
    for (const [x, z] of [[-0.64, -0.12], [0.64, -0.12], [-0.64, 0.92], [0.64, 0.92]]) this.addBox(0.1, 1.55, 0.1, x, 2.18, z, charcoal)
    this.addBox(1.4, 0.11, 1.12, 0, 2.94, 0.4, charcoal)
    this.addMesh(new THREE.BoxGeometry(0.48, 0.65, 0.32), uniform, 0, 1.94, 0.38)
    this.addMesh(new THREE.SphereGeometry(0.27, 12, 8), skin, 0, 2.43, 0.27)
    this.addMesh(new THREE.SphereGeometry(0.29, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), helmet, 0, 2.5, 0.27)
  }

  private addFork(x: number, material: THREE.Material): void {
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 1.4), material)
    fork.position.set(x, 0.7, -0.66); fork.castShadow = true; fork.receiveShadow = true
    this.forkLiftGroup.add(fork)
  }

  private addWheel(x: number, y: number, z: number, tire: THREE.Material, hub: THREE.Material): void {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 12), tire)
    wheel.rotation.z = Math.PI / 2; wheel.position.set(x, y, z); wheel.castShadow = true; this.group.add(wheel)
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.225, 12), hub)
    cap.rotation.z = Math.PI / 2; cap.position.set(x, y, z); this.group.add(cap)
  }

  private addBox(width: number, height: number, depth: number, x: number, y: number, z: number, material: THREE.Material): void {
    this.addMesh(new THREE.BoxGeometry(width, height, depth), material, x, y, z)
  }

  private addMesh(geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number): void {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; this.group.add(mesh)
  }
}
