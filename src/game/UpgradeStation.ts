import * as THREE from 'three'
import type { StaticCollider } from './Collision'

export type UpgradeStationVisualState = 'locked' | 'affordable' | 'purchased'

export class UpgradeStation {
  readonly group = new THREE.Group()
  readonly interactionAnchor = new THREE.Object3D()
  readonly width = 2.1
  readonly depth = 2.0
  private visualState: UpgradeStationVisualState = 'locked'
  private pulseElapsed = 0
  private readonly padMaterial: THREE.MeshStandardMaterial
  private readonly indicatorMaterial: THREE.MeshStandardMaterial
  private readonly chevrons: THREE.Group

  constructor() {
    this.padMaterial = new THREE.MeshStandardMaterial({ color: 0x52615f, roughness: 0.86, metalness: 0.12 })
    const charcoal = new THREE.MeshStandardMaterial({ color: 0x354247, roughness: 0.67, metalness: 0.42 })
    const blue = new THREE.MeshStandardMaterial({ color: 0x4a8584, roughness: 0.72, metalness: 0.12 })
    const yellow = new THREE.MeshStandardMaterial({ color: 0xe7b63f, roughness: 0.7, metalness: 0.12 })
    const detail = new THREE.MeshStandardMaterial({ color: 0x64736e, roughness: 0.72, metalness: 0.35 })
    this.indicatorMaterial = new THREE.MeshStandardMaterial({ color: 0xf0c84b, roughness: 0.52, metalness: 0.2, emissive: 0x3b2b08, emissiveIntensity: 0.25 })

    this.addBox(this.width, 0.08, this.depth, 0, 0.05, 0, this.padMaterial)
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
    this.addBox(0.18, 0.42, 0.2, -0.72, 0.32, 0.42, detail)
    this.addBox(0.26, 0.05, 0.22, -0.72, 0.56, 0.42, yellow)
    this.chevrons = new THREE.Group()
    for (const z of [-0.2, 0.15]) {
      const chevron = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.38), this.indicatorMaterial)
      chevron.rotation.y = Math.PI / 4
      chevron.position.set(0, 1.62, z)
      this.chevrons.add(chevron)
    }
    this.chevrons.visible = false
    this.group.add(this.chevrons)
    this.interactionAnchor.position.set(0, 0.12, 0)
    this.group.add(this.interactionAnchor)
  }

  setVisualState(state: UpgradeStationVisualState): void {
    if (this.visualState === state) return
    this.visualState = state
    this.chevrons.visible = state === 'affordable'
    this.padMaterial.color.setHex(state === 'purchased' ? 0x3f6f67 : state === 'affordable' ? 0x5b7470 : 0x52615f)
    this.indicatorMaterial.color.setHex(state === 'purchased' ? 0x55c3a4 : 0xf0c84b)
    this.indicatorMaterial.emissiveIntensity = state === 'purchased' ? 0.42 : state === 'affordable' ? 0.7 : 0.25
  }

  update(deltaTime: number): void {
    if (this.visualState !== 'affordable') return
    this.pulseElapsed += deltaTime
    const pulse = 0.72 + Math.sin(this.pulseElapsed * 5.2) * 0.2
    this.indicatorMaterial.emissiveIntensity = pulse
    this.chevrons.position.y = Math.sin(this.pulseElapsed * 4.2) * 0.04
  }

  getInteractionWorldPosition(target: THREE.Vector3): THREE.Vector3 {
    return this.interactionAnchor.getWorldPosition(target)
  }

  getCollider(): StaticCollider {
    return {
      minX: this.group.position.x - 0.31,
      maxX: this.group.position.x + 0.31,
      minZ: this.group.position.z + 0.26,
      maxZ: this.group.position.z + 0.64,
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
