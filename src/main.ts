import * as THREE from 'three'
import './style.css'
import { Forklift, type VehicleInput } from './game/Forklift'
import { Warehouse, warehouseBounds } from './game/Warehouse'
import { VirtualJoystick } from './input/VirtualJoystick'
import { StorageRack } from './game/StorageRack'
import { Conveyor } from './game/Conveyor'
import { UpgradeStation } from './game/UpgradeStation'

const app = document.querySelector<HTMLDivElement>('#app')!

const playableShell = document.createElement('div')
playableShell.className = 'playable-shell'

const playableFrame = document.createElement('div')
playableFrame.className = 'playable-frame'

const debugHud = import.meta.env.DEV ? document.createElement('pre') : null
if (debugHud) {
  debugHud.style.cssText = 'position:absolute;top:8px;left:8px;margin:0;padding:4px;background:rgba(0,0,0,.6);color:#fff;font:10px monospace;z-index:10;pointer-events:none;white-space:pre;'
  playableFrame.style.position = 'relative'
  playableFrame.appendChild(debugHud)
}

playableShell.appendChild(playableFrame)
app.appendChild(playableShell)

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x77818a)
scene.fog = null

const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60)
const cameraOffset = new THREE.Vector3()
const stageTarget = new THREE.Vector3(0, 0, -0.4)
const stageViewHeight = 40
const stageFrustumCenterY = 1.25

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance',
})

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
renderer.outputColorSpace = THREE.SRGBColorSpace
playableFrame.appendChild(renderer.domElement)

const warehouse = new Warehouse()
scene.add(warehouse.group)

const storageRack = new StorageRack()
storageRack.group.position.set(0, 0, -6.55)
scene.add(storageRack.group)

const conveyor = new Conveyor()
conveyor.group.position.set(4.15, 0, 1.35)
scene.add(conveyor.group)

const upgradeStation = new UpgradeStation()
upgradeStation.group.position.set(-3.85, 0, 1.35)
scene.add(upgradeStation.group)

const staticColliders = [storageRack.getCollider(), conveyor.getCollider(), upgradeStation.getCollider()]

const forklift = new Forklift()
forklift.group.position.set(0, 0, 2.1)
forklift.group.rotation.y = 0.12
scene.add(forklift.group)

scene.add(new THREE.HemisphereLight(0xdbe6ea, 0x4c5659, 1.8))

const keyLight = new THREE.DirectionalLight(0xfff1d4, 3.1)
keyLight.position.set(-7, 13, 8)
keyLight.castShadow = true
keyLight.shadow.mapSize.set(1024, 1024)
keyLight.shadow.camera.left = -10
keyLight.shadow.camera.right = 10
keyLight.shadow.camera.top = 10
keyLight.shadow.camera.bottom = -10
keyLight.shadow.camera.near = 1
keyLight.shadow.camera.far = 30
keyLight.shadow.bias = -0.0005
scene.add(keyLight)

const joystick = new VirtualJoystick(playableFrame)

const pressedKeys = new Set<string>()
const input: VehicleInput = { moveX: 0, moveY: 0 }
const pickupWorldPosition = new THREE.Vector3()
const forwardDirection = new THREE.Vector3()
const crateDirection = new THREE.Vector3()
const rackTargetPosition = new THREE.Vector3()
const rackDirection = new THREE.Vector3()
const movementKeys = new Set([
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
])

window.addEventListener('keydown', (event) => {
  if (movementKeys.has(event.code)) {
    event.preventDefault()
  }
  pressedKeys.add(event.code)

})

window.addEventListener('keyup', (event) => {
  if (movementKeys.has(event.code)) {
    event.preventDefault()
  }
  pressedKeys.delete(event.code)
})

window.addEventListener('blur', () => {
  pressedKeys.clear()
})

function updateInput(): void {
  if (joystick.active) {
    input.moveX = joystick.input.moveX
    input.moveY = joystick.input.moveY
    return
  }

  input.moveX =
    (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight') ? 1 : 0) -
    (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft') ? 1 : 0)

  input.moveY =
    (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp') ? 1 : 0) -
    (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown') ? 1 : 0)
}

function configureCamera(width: number, height: number): void {
  if (width <= 0 || height <= 0) {
    return
  }

  const aspect = width / height
  const halfHeight = stageViewHeight / 2
  const halfWidth = halfHeight * aspect

  camera.left = -halfWidth
  camera.right = halfWidth
  camera.top = stageFrustumCenterY + halfHeight
  camera.bottom = stageFrustumCenterY - halfHeight

  cameraOffset.set(8, 18, 17)
  warehouse.setStagePresentation(true)

  camera.updateProjectionMatrix()
  camera.position.copy(stageTarget).add(cameraOffset)
  camera.lookAt(stageTarget)
}

function resize(): void {
  const width = playableFrame.clientWidth
  const height = playableFrame.clientHeight

  if (width <= 0 || height <= 0) {
    return
  }

  renderer.setSize(width, height, false)
  configureCamera(width, height)
}

function updatePickupFeedback(): void {
  const waitingCrate = conveyor.getWaitingCrate()
  if (!waitingCrate || forklift.hasCarriedCrate() || forklift.pickupAnimationState !== 'idle') return

  forklift.getPickupWorldPosition(pickupWorldPosition)
  const cratePosition = waitingCrate.group.getWorldPosition(crateDirection)
  const distance = pickupWorldPosition.distanceTo(cratePosition)
  const highlightRange = 2.2
  const pickupRange = 1.3
  const aligned = forklift.getWorldForward(forwardDirection).dot(crateDirection.sub(pickupWorldPosition).normalize()) >= 0.76
  if (distance > highlightRange) {
    waitingCrate.setInteractionHighlight('waiting')
    return
  }
  const valid = distance <= pickupRange && aligned
  waitingCrate.setInteractionHighlight(valid ? 'valid' : 'near')
  if (valid && forklift.startPickup()) {
    waitingCrate.setInteractionHighlight('off')
    conveyor.setPickupBlocked(true)
  }
}

function updateRackInteraction(now: number, deltaTime: number): void {
  storageRack.update(deltaTime)
  storageRack.clearHighlights()
  const carriedCrate = forklift.getCarriedCrate()
  if (!carriedCrate || forklift.pickupAnimationState !== 'carrying') return

  const targetSlot = storageRack.getTargetSlot(carriedCrate.type)
  if (!targetSlot) return

  forklift.getPickupWorldPosition(pickupWorldPosition)
  targetSlot.anchor.getWorldPosition(rackTargetPosition)
  const horizontalDistance = Math.hypot(rackTargetPosition.x - pickupWorldPosition.x, rackTargetPosition.z - pickupWorldPosition.z)
  rackDirection.set(rackTargetPosition.x - pickupWorldPosition.x, 0, rackTargetPosition.z - pickupWorldPosition.z).normalize()
  const facingRack = forklift.getWorldForward(forwardDirection).dot(rackDirection) >= 0.7
  const correctColumn = carriedCrate.type === 'brown' || Math.abs(pickupWorldPosition.x - rackTargetPosition.x) <= 0.72
  const nearRack = horizontalDistance <= 2.2
  const validApproach = horizontalDistance <= 1.6 && facingRack && correctColumn
  const highlightStrength = validApproach ? 0.9 : nearRack ? 0.48 : 0.2
  const pulse = validApproach ? Math.sin(now * 0.004) * 0.06 : 0
  storageRack.setSlotHighlight(targetSlot, highlightStrength, pulse)

  if (carriedCrate.type !== 'brown' && nearRack && facingRack && !correctColumn) {
    const wrongSlot = storageRack.slots.find((slot) => slot.row === 0 && slot.column === storageRack.getNearestColumn(pickupWorldPosition.x))
    if (wrongSlot) {
      if (storageRack.triggerWrongFeedback(wrongSlot) || storageRack.isWrongFeedbackActive(wrongSlot)) {
        storageRack.setSlotHighlight(wrongSlot, 0.78, 0, true)
      }
    }
  }

  if (validApproach) forklift.startPlacement(storageRack, targetSlot)
}

const resizeObserver = new ResizeObserver(() => {
  resize()
})

resizeObserver.observe(playableFrame)
resize()

let lastFrameTime = performance.now()

function frame(now: number): void {
  requestAnimationFrame(frame)

  const deltaTime = Math.min((now - lastFrameTime) / 1000, 0.05)
  lastFrameTime = now

  updateInput()
  conveyor.update(deltaTime)
  updatePickupFeedback()
  conveyor.getWaitingCrate()?.updateInteractionHighlight(now / 1000)
  forklift.update(deltaTime, input, warehouseBounds, staticColliders)
  forklift.updatePickup(deltaTime, conveyor)
  updateRackInteraction(now, deltaTime)
  forklift.updatePlacement(deltaTime, storageRack)

  if (debugHud) {
    const debug = forklift.getDebugSnapshot()
    debugHud.textContent = [
      `pickup: ${debug.pickupState}`,
      `placement: ${debug.activeSlot === 'none' ? 'idle' : debug.pickupState}`,
      `forkY: ${debug.forkY.toFixed(2)} targetY: ${debug.targetForkY.toFixed(2)}`,
      `forkZ: ${debug.forkZ.toFixed(2)} targetZ: ${debug.targetForkZ.toFixed(2)}`,
      `phase: ${debug.phaseElapsed.toFixed(2)}`,
      `slot: ${debug.activeSlot}`,
      `carried: ${debug.carriedCrate ? 'yes' : 'no'}`,
      `transferred: ${debug.crateTransferred ? 'yes' : 'no'}`,
      `locked: ${debug.movementLocked ? 'yes' : 'no'}`,
    ].join('\n')
  }

  renderer.render(scene, camera)
}

frame(lastFrameTime)
