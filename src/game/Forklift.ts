import * as THREE from 'three'
import type { StaticCollider } from './Collision'
import type { Conveyor } from './Conveyor'
import { Crate } from './Crate'
import type { RackSlot, StorageRack } from './StorageRack'

export type PickupState = 'idle' | 'lowering' | 'engaging' | 'raising' | 'carrying' | 'placementRaising' | 'placementEngaging' | 'placementSettling' | 'placementRetracting' | 'placementLowering'

export type VehicleInput = {
  moveX: number
  moveY: number
}

export type VehicleBounds = {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export type CompletedPlacement = {
  crateType: Crate['type']
  slot: RackSlot
}

/** Direct-drive arcade forklift. Input Y maps to world -Z; its local forward remains negative Z. */
export class Forklift {
  readonly group = new THREE.Group()
  readonly forkLiftGroup = new THREE.Group()
  readonly forkCarryAnchor = new THREE.Group()
  readonly baseMoveSpeed = 4.6
  readonly upgradedMoveSpeed = 5.3
  readonly baseAnimationDurationScale = 1
  readonly upgradedAnimationDurationScale = 0.8
  readonly acceleration = 10
  readonly deceleration = 13
  readonly facingSharpness = 11
  readonly collisionRadius = 0.92

  private velocityX = 0
  private velocityZ = 0
  private readonly wheelRollers: THREE.Group[] = []
  private readonly frontWheelPivots: THREE.Group[] = []
  private pickupState: PickupState = 'idle'
  private carriedCrate: Crate | null = null
  private pickupElapsed = 0
  private engagementStartPosition = new THREE.Vector3()
  private engagementStartQuaternion = new THREE.Quaternion()
  private readonly carryPosition = new THREE.Vector3(0, 1.2, -0.66)
  private readonly carryQuaternion = new THREE.Quaternion()
  private activePlacementSlot: RackSlot | null = null
  private placementCrate: Crate | null = null
  private crateTransferred = false
  private readonly placementAnchorWorldPosition = new THREE.Vector3()
  private placementStartPosition = new THREE.Vector3()
  private placementStartQuaternion = new THREE.Quaternion()
  private placementTargetForkY = 0
  private readonly placementTargetPosition = new THREE.Vector3()
  private readonly placementForwardOffset = -0.24
  private readonly forkLoweredY = -0.5
  private readonly forkCarryY = 0
  private upgradeLevel = 1
  private pickupCompleted = false
  private completedPlacement: CompletedPlacement | null = null
  private readonly upgradeAccent: THREE.Object3D

  constructor() {
    const yellow = new THREE.MeshStandardMaterial({ color: 0xe7b63f, roughness: 0.58, metalness: 0.18 })
    const charcoal = new THREE.MeshStandardMaterial({ color: 0x2c383b, roughness: 0.72, metalness: 0.18 })
    const steel = new THREE.MeshStandardMaterial({ color: 0x72817c, roughness: 0.38, metalness: 0.82 })
    const tire = new THREE.MeshStandardMaterial({ color: 0x16191a, roughness: 0.92 })
    const skin = new THREE.MeshStandardMaterial({ color: 0xe9aa7b, roughness: 0.85 })
    const uniform = new THREE.MeshStandardMaterial({ color: 0x3f7180, roughness: 0.8 })
    const helmet = new THREE.MeshStandardMaterial({ color: 0xf5d14e, roughness: 0.65 })
    this.addBox(1.72, 0.38, 2.15, 0, 0.68, 0.12, yellow)
    this.addBox(1.52, 0.62, 1.1, 0, 1.05, 0.48, yellow)
    this.addBox(1.35, 0.15, 0.78, 0, 1.43, 0.53, charcoal)
    this.addBox(0.78, 0.12, 0.76, 0, 1.53, 0.28, charcoal)
    this.addWheel(-0.92, 0.34, -0.55, tire, steel, true)
    this.addWheel(0.92, 0.34, -0.55, tire, steel, true)
    this.addWheel(-0.88, 0.34, 0.9, tire, steel, false)
    this.addWheel(0.88, 0.34, 0.9, tire, steel, false)
    this.addBox(0.16, 2.55, 0.16, -0.62, 1.72, -1.15, charcoal)
    this.addBox(0.16, 2.55, 0.16, 0.62, 1.72, -1.15, charcoal)
    this.addBox(1.38, 0.14, 0.18, 0, 2.75, -1.15, charcoal)
    this.addBox(1.3, 0.18, 0.18, 0, 1.15, -1.2, steel)
    this.forkLiftGroup.position.set(0, 0, -1.18)
    this.addFork(-0.38, steel)
    this.addFork(0.38, steel)
    this.forkLiftGroup.add(this.forkCarryAnchor)
    this.group.add(this.forkLiftGroup)
    for (const [x, z] of [[-0.64, -0.12], [0.64, -0.12], [-0.64, 0.92], [0.64, 0.92]]) this.addBox(0.1, 1.55, 0.1, x, 2.18, z, charcoal)
    this.addBox(1.4, 0.11, 1.12, 0, 2.94, 0.4, charcoal)
    const upgradeAccentMaterial = new THREE.MeshStandardMaterial({ color: 0x4a8584, roughness: 0.48, metalness: 0.28, emissive: 0x163a3b, emissiveIntensity: 0.5 })
    this.upgradeAccent = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.12), upgradeAccentMaterial)
    this.upgradeAccent.position.set(0, 1.28, 1.04)
    this.upgradeAccent.visible = false
    this.upgradeAccent.castShadow = true
    this.group.add(this.upgradeAccent)
    this.addMesh(new THREE.BoxGeometry(0.48, 0.65, 0.32), uniform, 0, 1.94, 0.38)
    this.addMesh(new THREE.SphereGeometry(0.27, 12, 8), skin, 0, 2.43, 0.27)
    this.addMesh(new THREE.SphereGeometry(0.29, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), helmet, 0, 2.5, 0.27)
  }

  update(deltaTime: number, input: VehicleInput, bounds: VehicleBounds, staticColliders: readonly StaticCollider[]): void {
    if (this.pickupState !== 'idle' && this.pickupState !== 'carrying') {
      this.velocityX = THREE.MathUtils.damp(this.velocityX, 0, this.deceleration, deltaTime)
      this.velocityZ = THREE.MathUtils.damp(this.velocityZ, 0, this.deceleration, deltaTime)
      return
    }
    let moveX = THREE.MathUtils.clamp(input.moveX, -1, 1)
    let moveY = THREE.MathUtils.clamp(input.moveY, -1, 1)
    const inputLength = Math.hypot(moveX, moveY)
    if (inputLength > 1) {
      moveX /= inputLength
      moveY /= inputLength
    }

    const hasMovementInput = inputLength > 0.04
    const moveSpeed = this.isUpgraded() ? this.upgradedMoveSpeed : this.baseMoveSpeed
    const targetVelocityX = hasMovementInput ? moveX * moveSpeed : 0
    const targetVelocityZ = hasMovementInput ? -moveY * moveSpeed : 0
    const velocitySharpness = hasMovementInput ? this.acceleration : this.deceleration
    this.velocityX = THREE.MathUtils.damp(this.velocityX, targetVelocityX, velocitySharpness, deltaTime)
    this.velocityZ = THREE.MathUtils.damp(this.velocityZ, targetVelocityZ, velocitySharpness, deltaTime)
    if (!hasMovementInput && Math.hypot(this.velocityX, this.velocityZ) < 0.01) {
      this.velocityX = 0
      this.velocityZ = 0
    }

    let visualSteering = 0
    if (hasMovementInput) {
      const targetYaw = Math.atan2(-moveX, moveY)
      const yawDelta = THREE.MathUtils.euclideanModulo(targetYaw - this.group.rotation.y + Math.PI, Math.PI * 2) - Math.PI
      this.group.rotation.y += yawDelta * (1 - Math.exp(-this.facingSharpness * deltaTime))
      visualSteering = THREE.MathUtils.clamp(yawDelta * 0.45, -THREE.MathUtils.degToRad(15), THREE.MathUtils.degToRad(15))
    }
    for (const pivot of this.frontWheelPivots) pivot.rotation.y = THREE.MathUtils.damp(pivot.rotation.y, visualSteering, 14, deltaTime)

    const startX = this.group.position.x
    const startZ = this.group.position.z
    const attemptedX = startX + this.velocityX * deltaTime
    const nextX = THREE.MathUtils.clamp(attemptedX, bounds.minX, bounds.maxX)
    const xBlocked = this.intersectsStaticCollider(nextX, startZ, staticColliders)
    if (!xBlocked) {
      this.group.position.x = nextX
    }
    if (attemptedX !== nextX || xBlocked) {
      this.velocityX = 0
    }

    const attemptedZ = startZ + this.velocityZ * deltaTime
    const nextZ = THREE.MathUtils.clamp(attemptedZ, bounds.minZ, bounds.maxZ)
    const zBlocked = this.intersectsStaticCollider(this.group.position.x, nextZ, staticColliders)
    if (!zBlocked) {
      this.group.position.z = nextZ
    }
    if (attemptedZ !== nextZ || zBlocked) {
      this.velocityZ = 0
    }

    const movedX = this.group.position.x - startX
    const movedZ = this.group.position.z - startZ

    const traveledDistance = Math.hypot(movedX, movedZ)
    if (traveledDistance > 0) {
      const forwardDistance = movedX * -Math.sin(this.group.rotation.y) + movedZ * -Math.cos(this.group.rotation.y)
      const rollDirection = Math.sign(forwardDistance) || 1
      for (const wheel of this.wheelRollers) wheel.rotation.x -= traveledDistance * rollDirection / 0.34
    }
  }

  get pickupAnimationState(): PickupState {
    return this.pickupState
  }

  getWorldForward(target: THREE.Vector3): THREE.Vector3 {
    target.set(0, 0, -1).applyQuaternion(this.group.quaternion).normalize()
    return target
  }

  isMovementLocked(): boolean {
    return this.pickupState !== 'idle' && this.pickupState !== 'carrying'
  }

  getPickupWorldPosition(target: THREE.Vector3): THREE.Vector3 {
    this.forkCarryAnchor.getWorldPosition(target)
    target.y += this.carryPosition.y
    return target
  }

  startPickup(): boolean {
    if (this.pickupState !== 'idle' || this.carriedCrate) return false
    this.setPickupState('lowering')
    this.pickupElapsed = 0
    return true
  }

  upgrade(): boolean {
    if (this.upgradeLevel >= 2) return false
    this.upgradeLevel = 2
    this.upgradeAccent.visible = true
    return true
  }

  getUpgradeLevel(): number {
    return this.upgradeLevel
  }

  isUpgraded(): boolean {
    return this.upgradeLevel >= 2
  }

  consumeCompletedPlacement(): CompletedPlacement | null {
    const completedPlacement = this.completedPlacement
    this.completedPlacement = null
    return completedPlacement
  }

  consumeCompletedPickup(): boolean {
    const pickupCompleted = this.pickupCompleted
    this.pickupCompleted = false
    return pickupCompleted
  }

  startPlacement(rack: StorageRack, slot: RackSlot): boolean {
    if (this.pickupState !== 'carrying' || !this.carriedCrate || slot.occupied || !rack.canPlace(this.carriedCrate.type, slot)) return false
    this.setPickupState('placementRaising')
    this.pickupElapsed = 0
    this.activePlacementSlot = slot
    this.placementCrate = this.carriedCrate
    this.crateTransferred = false
    slot.anchor.getWorldPosition(this.placementAnchorWorldPosition)
    this.placementTargetForkY = this.placementAnchorWorldPosition.y - this.group.position.y - this.carryPosition.y
    return true
  }

  updatePickup(deltaTime: number, conveyor: Conveyor): void {
    if (this.pickupState !== 'lowering' && this.pickupState !== 'engaging' && this.pickupState !== 'raising') return
    this.pickupElapsed += deltaTime

    if (this.pickupState === 'lowering') {
      conveyor.getWaitingCrate()?.setInteractionHighlight('off')
      const progress = THREE.MathUtils.clamp(this.pickupElapsed / this.duration(0.21), 0, 1)
      this.setForkY(THREE.MathUtils.lerp(0, this.forkLoweredY, this.easeInOutCubic(progress)))
      if (progress >= 1) {
        this.setPickupState('engaging')
        this.pickupElapsed = 0
        const crate = conveyor.takeWaitingCrate()
        if (!crate) {
          conveyor.setPickupBlocked(false)
          this.setPickupState('idle')
          this.setForkY(this.forkCarryY)
          return
        }
        this.carriedCrate = crate
        this.forkCarryAnchor.attach(crate.group)
        this.pickupCompleted = true
        this.engagementStartPosition.copy(crate.group.position)
        this.engagementStartQuaternion.copy(crate.group.quaternion)
      }
      return
    }

    if (this.pickupState === 'engaging') {
      const progress = THREE.MathUtils.clamp(this.pickupElapsed / this.duration(0.18), 0, 1)
      const eased = this.easeOutCubic(progress)
      if (this.carriedCrate) {
        this.carriedCrate.group.position.lerpVectors(this.engagementStartPosition, this.carryPosition, eased)
        this.carriedCrate.group.quaternion.slerpQuaternions(this.engagementStartQuaternion, this.carryQuaternion, eased)
        this.carriedCrate.setPickupHighlight(THREE.MathUtils.lerp(0.82, 0, eased))
      }
      if (progress >= 1) {
        this.setPickupState('raising')
        this.pickupElapsed = 0
      }
      return
    }

    const progress = THREE.MathUtils.clamp(this.pickupElapsed / this.duration(0.28), 0, 1)
    this.setForkY(THREE.MathUtils.lerp(this.forkLoweredY, this.forkCarryY, this.easeOutCubic(progress)))
    if (progress >= 1) {
      this.setPickupState('carrying')
      if (this.carriedCrate) this.carriedCrate.setPickupHighlight(0)
      conveyor.setPickupBlocked(false)
    }
  }

  updatePlacement(deltaTime: number, rack: StorageRack): void {
    if (!this.activePlacementSlot || !this.placementCrate) return
    if (this.pickupState !== 'placementRaising' && this.pickupState !== 'placementEngaging' && this.pickupState !== 'placementSettling' && this.pickupState !== 'placementRetracting' && this.pickupState !== 'placementLowering') return
    this.pickupElapsed += deltaTime
    const crate = this.placementCrate

    if (this.pickupState === 'placementRaising') {
      const progress = THREE.MathUtils.clamp(this.pickupElapsed / this.duration(0.32), 0, 1)
      this.setForkY(THREE.MathUtils.lerp(this.forkCarryY, this.placementTargetForkY, this.easeInOutCubic(progress)))
      if (progress >= 1) {
        this.setPickupState('placementEngaging')
        this.pickupElapsed = 0
      }
      return
    }

    if (this.pickupState === 'placementEngaging') {
      const progress = THREE.MathUtils.clamp(this.pickupElapsed / this.duration(0.18), 0, 1)
      this.forkLiftGroup.position.z = THREE.MathUtils.lerp(-1.18, -1.18 + this.placementForwardOffset, this.easeOutCubic(progress))
      if (progress >= 1) {
        this.setPickupState('placementSettling')
        this.pickupElapsed = 0
        this.placementStartPosition.copy(crate.group.position)
        this.placementStartQuaternion.copy(crate.group.quaternion)
        if (!this.crateTransferred) {
          crate.group.getWorldPosition(this.placementAnchorWorldPosition)
          rack.attachCrateToSlot(this.activePlacementSlot, crate)
          this.crateTransferred = true
        }
        this.placementTargetPosition.set(0, 0, 0)
      }
      return
    }

    if (this.pickupState === 'placementSettling') {
      const progress = THREE.MathUtils.clamp(this.pickupElapsed / this.duration(0.22), 0, 1)
      const eased = this.easeOutCubic(progress)
      crate.group.position.lerpVectors(this.placementStartPosition, this.placementTargetPosition, eased)
      crate.group.quaternion.slerpQuaternions(this.placementStartQuaternion, this.carryQuaternion, eased)
      if (progress >= 1) {
        crate.group.position.copy(this.placementTargetPosition)
        crate.group.quaternion.copy(this.carryQuaternion)
        if (!rack.commitPlacement(this.activePlacementSlot, crate)) {
          this.restorePlacementCrate(crate)
          return
        }
        this.completedPlacement = { crateType: crate.type, slot: this.activePlacementSlot }
        this.carriedCrate = null
        this.setPickupState('placementRetracting')
        this.pickupElapsed = 0
      }
      return
    }

    if (this.pickupState === 'placementRetracting') {
      const progress = THREE.MathUtils.clamp(this.pickupElapsed / this.duration(0.2), 0, 1)
      this.forkLiftGroup.position.z = THREE.MathUtils.lerp(-1.18 + this.placementForwardOffset, -1.18, this.easeOutCubic(progress))
      if (progress >= 1) {
        this.setPickupState('placementLowering')
        this.pickupElapsed = 0
      }
      return
    }

    const progress = THREE.MathUtils.clamp(this.pickupElapsed / this.duration(0.28), 0, 1)
    this.setForkY(THREE.MathUtils.lerp(this.placementTargetForkY, this.forkCarryY, this.easeOutCubic(progress)))
    if (progress >= 1) {
      this.setPickupState('idle')
      this.activePlacementSlot = null
      this.placementCrate = null
      this.crateTransferred = false
    }
  }

  hasCarriedCrate(): boolean {
    return this.carriedCrate !== null
  }

  getCarriedCrate(): Crate | null {
    return this.carriedCrate
  }

  private setPickupState(nextState: PickupState): void {
    if (this.pickupState === nextState) return
    this.pickupState = nextState
  }

  private restorePlacementCrate(crate: Crate): void {
    this.forkCarryAnchor.attach(crate.group)
    crate.group.position.copy(this.carryPosition)
    crate.group.quaternion.copy(this.carryQuaternion)
    crate.setPickupHighlight(0)
    this.carriedCrate = crate
    this.activePlacementSlot = null
    this.placementCrate = null
    this.crateTransferred = false
    this.forkLiftGroup.position.z = -1.18
    this.setForkY(this.forkCarryY)
    this.pickupElapsed = 0
    this.setPickupState('carrying')
  }

  private duration(baseDuration: number): number {
    return baseDuration * (this.isUpgraded() ? this.upgradedAnimationDurationScale : this.baseAnimationDurationScale)
  }

  private setForkY(value: number): void {
    this.forkLiftGroup.position.y = value
  }

  private easeInOutCubic(value: number): number {
    return value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2
  }

  private easeOutCubic(value: number): number {
    return 1 - Math.pow(1 - value, 3)
  }

  private intersectsStaticCollider(circleX: number, circleZ: number, colliders: readonly StaticCollider[]): boolean {
    const radiusSquared = this.collisionRadius * this.collisionRadius
    for (let index = 0; index < colliders.length; index += 1) {
      const collider = colliders[index]
      const closestX = THREE.MathUtils.clamp(circleX, collider.minX, collider.maxX)
      const closestZ = THREE.MathUtils.clamp(circleZ, collider.minZ, collider.maxZ)
      const deltaX = circleX - closestX
      const deltaZ = circleZ - closestZ
      if (deltaX * deltaX + deltaZ * deltaZ < radiusSquared) return true
    }
    return false
  }

  private addFork(x: number, material: THREE.Material): void {
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 1.4), material)
    fork.position.set(x, 0.7, -0.66)
    fork.castShadow = true
    fork.receiveShadow = true
    this.forkLiftGroup.add(fork)
  }

  private addWheel(x: number, y: number, z: number, tire: THREE.Material, hub: THREE.Material, isFront: boolean): void {
    const pivot = new THREE.Group()
    pivot.position.set(x, y, z)
    const roller = new THREE.Group()
    pivot.add(roller)
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 12), tire)
    wheel.rotation.z = Math.PI / 2
    wheel.castShadow = true
    roller.add(wheel)
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.225, 12), hub)
    cap.rotation.z = Math.PI / 2
    roller.add(cap)
    this.group.add(pivot)
    this.wheelRollers.push(roller)
    if (isFront) this.frontWheelPivots.push(pivot)
  }

  private addBox(width: number, height: number, depth: number, x: number, y: number, z: number, material: THREE.Material): void {
    this.addMesh(new THREE.BoxGeometry(width, height, depth), material, x, y, z)
  }

  private addMesh(geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number): void {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.group.add(mesh)
  }
}
