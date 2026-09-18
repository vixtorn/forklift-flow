import * as THREE from 'three'
import type { StaticCollider } from './Collision'
import { Crate, type CrateType } from './Crate'

type ConveyorState = 'idle' | 'moving' | 'waiting'

const shipmentSequence: readonly CrateType[] = ['brown', 'brown', 'brown', 'red', 'brown', 'green', 'brown', 'blue', 'brown']

/** Static right-hand intake conveyor. Its far end feeds toward the central pickup end. */
export class Conveyor {
  readonly group = new THREE.Group()
  readonly length = 4.2
  readonly width = 1.4
  readonly pickupPoint = new THREE.Vector3()
  readonly spawnAnchor = new THREE.Object3D()
  readonly pickupAnchor = new THREE.Object3D()
  readonly crateTravelSpeed = 1.6

  private readonly rollers: THREE.Mesh[] = []
  private state: ConveyorState = 'idle'
  private activeCrate: Crate | null = null
  private nextSequenceIndex = 0
  private pickupBlocked = false

  constructor() {
    const charcoal = new THREE.MeshStandardMaterial({ color: 0x252e32, roughness: 0.72, metalness: 0.35 })
    const belt = new THREE.MeshStandardMaterial({ color: 0x3f4a4e, roughness: 0.92, metalness: 0.06 })
    const steel = new THREE.MeshStandardMaterial({ color: 0x718087, roughness: 0.44, metalness: 0.7 })
    const marker = new THREE.MeshStandardMaterial({ color: 0xb9983a, roughness: 0.7, metalness: 0.12 })
    const housing = new THREE.MeshStandardMaterial({ color: 0x344247, roughness: 0.68, metalness: 0.48 })
    const warning = new THREE.MeshStandardMaterial({ color: 0xb28e35, roughness: 0.74, metalness: 0.15 })

    this.addBox(this.width, 0.18, this.length, 0, 0.84, 0, belt)
    for (const x of [-this.width / 2, this.width / 2]) this.addBox(0.1, 0.38, this.length + 0.2, x, 1.02, 0, steel)
    for (const z of [-this.length / 2, this.length / 2]) this.addRoller(z, charcoal, steel)
    for (const [x, z] of [[-0.48, -1.45], [0.48, -1.45], [-0.48, 1.45], [0.48, 1.45]]) this.addBox(0.14, 0.78, 0.14, x, 0.39, z, charcoal)
    this.addBox(this.width + 0.26, 0.12, 0.3, 0, 0.93, -this.length / 2 - 0.1, steel)
    this.addBox(0.44, 0.04, 0.58, 0, 0.96, -this.length / 2 - 0.34, marker)
    this.addBox(0.42, 0.56, 0.6, 0.96, 0.55, 0.72, housing)
    this.addBox(0.16, 0.38, 0.04, 1.18, 0.82, 0.72, warning)
    this.addBox(0.34, 0.08, 0.44, -0.92, 0.96, 0.5, housing)
    const crateCenterY = 1.38
    this.spawnAnchor.position.set(0, crateCenterY, this.length / 2 - 0.24)
    this.pickupAnchor.position.set(0, crateCenterY, -this.length / 2 - 0.42)
    this.pickupPoint.copy(this.pickupAnchor.position)
    this.group.add(this.spawnAnchor, this.pickupAnchor)
  }

  getPickupWorldPosition(): THREE.Vector3 {
    return this.pickupAnchor.getWorldPosition(new THREE.Vector3())
  }

  getSpawnWorldPosition(): THREE.Vector3 {
    return this.spawnAnchor.getWorldPosition(new THREE.Vector3())
  }

  getWaitingCrate(): Crate | null {
    return this.state === 'waiting' ? this.activeCrate : null
  }

  hasWaitingCrate(): boolean {
    return this.state === 'waiting' && this.activeCrate !== null
  }

  /** Transfers ownership of the waiting crate without disposing its render objects. */
  takeWaitingCrate(): Crate | null {
    if (!this.hasWaitingCrate() || !this.activeCrate) return null
    const crate = this.activeCrate
    this.group.remove(crate.group)
    this.activeCrate = null
    this.state = 'idle'
    return crate
  }

  setPickupBlocked(blocked: boolean): void {
    this.pickupBlocked = blocked
  }

  update(deltaTime: number): void {
    for (let index = 0; index < this.rollers.length; index += 1) this.rollers[index].rotation.x += deltaTime * 5
    if (this.state === 'idle' && !this.pickupBlocked) this.spawnNextCrate()
    if (this.state !== 'moving' || !this.activeCrate) return

    const targetZ = this.pickupAnchor.position.z
    const nextZ = this.activeCrate.group.position.z - this.crateTravelSpeed * deltaTime
    if (nextZ <= targetZ) {
      this.activeCrate.group.position.z = targetZ
      this.state = 'waiting'
      this.activeCrate.setInteractionHighlight('waiting')
      return
    }
    this.activeCrate.group.position.z = nextZ
  }

  getCollider(): StaticCollider {
    return {
      minX: this.group.position.x - this.width / 2 - 0.06,
      maxX: this.group.position.x + this.width / 2 + 0.06,
      minZ: this.group.position.z - this.length / 2,
      maxZ: this.group.position.z + this.length / 2,
    }
  }

  private addRoller(z: number, tire: THREE.Material, cap: THREE.Material): void {
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, this.width + 0.12, 12), tire)
    roller.rotation.z = Math.PI / 2
    roller.position.set(0, 0.84, z)
    roller.castShadow = true
    roller.receiveShadow = true
    this.group.add(roller)
    this.rollers.push(roller)
    for (const x of [-this.width / 2 - 0.08, this.width / 2 + 0.08]) {
      const capMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 10), cap)
      capMesh.rotation.z = Math.PI / 2
      capMesh.position.set(x, 0.84, z)
      this.group.add(capMesh)
    }
  }

  private addBox(width: number, height: number, depth: number, x: number, y: number, z: number, material: THREE.Material): void {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.group.add(mesh)
  }

  private spawnNextCrate(): void {
    const type = shipmentSequence[this.nextSequenceIndex]
    if (!type) return
    this.nextSequenceIndex += 1
    this.activeCrate = new Crate(type)
    this.activeCrate.setInteractionHighlight('moving')
    this.activeCrate.group.position.copy(this.spawnAnchor.position)
    this.group.add(this.activeCrate.group)
    this.state = 'moving'
  }
}
