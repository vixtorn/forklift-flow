import * as THREE from 'three'
import './style.css'
import keyArtUrl from './assets/forklift-flow-key-art.webp'
import { Forklift, type VehicleInput } from './game/Forklift'
import { Warehouse, warehouseBounds } from './game/Warehouse'
import { VirtualJoystick } from './input/VirtualJoystick'
import { StorageRack } from './game/StorageRack'
import { Conveyor } from './game/Conveyor'
import { UpgradeStation } from './game/UpgradeStation'
import { Economy } from './game/Economy'
import { AudioController } from './audio/AudioController'

const app = document.querySelector<HTMLDivElement>('#app')!

const playableShell = document.createElement('div')
playableShell.className = 'playable-shell'

const playableFrame = document.createElement('div')
playableFrame.className = 'playable-frame'

const moneyHud = document.createElement('div')
moneyHud.className = 'money-hud'
moneyHud.innerHTML = '<span class="money-coin">$</span><span class="money-value">0</span>'
const moneyValue = moneyHud.querySelector<HTMLSpanElement>('.money-value')!
const rewardFeedback = document.createElement('div')
rewardFeedback.className = 'reward-feedback'
const upgradeFeedback = document.createElement('div')
upgradeFeedback.className = 'upgrade-feedback'
upgradeFeedback.textContent = 'SPEED UPGRADED'
upgradeFeedback.hidden = true
const joystickHint = document.createElement('div')
joystickHint.className = 'joystick-tutorial'
joystickHint.innerHTML = '<span class="joystick-tutorial-finger"></span>'
const firstCrateCue = document.createElement('div')
firstCrateCue.className = 'tutorial-world-cue crate-cue'
firstCrateCue.hidden = true
const firstRackCue = document.createElement('div')
firstRackCue.className = 'tutorial-world-cue rack-cue'
firstRackCue.hidden = true
const progressHud = document.createElement('div')
progressHud.className = 'progress-hud'
progressHud.innerHTML = '<span class="progress-crate-icon"></span><span class="progress-value">0 / 9</span>'
const progressValue = progressHud.querySelector<HTMLSpanElement>('.progress-value')!
const completionCelebration = document.createElement('div')
completionCelebration.className = 'completion-celebration'
completionCelebration.innerHTML = '<div class="completion-title">WAREHOUSE COMPLETE!</div><div class="completion-subtitle">9 / 9 DELIVERED</div>'
completionCelebration.hidden = true
completionCelebration.setAttribute('role', 'status')
const endCardOverlay = document.createElement('div')
endCardOverlay.className = 'end-card-overlay'
endCardOverlay.hidden = true
const endCard = document.createElement('section')
endCard.className = 'end-card'
endCard.setAttribute('aria-label', 'Forklift Flow complete')
endCard.innerHTML = '<div class="end-card-badge"><span class="end-card-badge-check" aria-hidden="true">✓</span><span>9 / 9 COMPLETE</span></div><img class="end-card-art" alt="Forklift Flow warehouse illustration"><div class="end-card-brand">FORKLIFT FLOW</div><div class="end-card-tagline">SORT <span aria-hidden="true">•</span> STACK <span aria-hidden="true">•</span> DELIVER</div><div class="end-card-actions"><button class="cta-button is-primary" type="button" hidden>VIEW PROJECT</button><button class="replay-button is-primary" type="button">PLAY AGAIN</button></div>'
const endCardArt = endCard.querySelector<HTMLImageElement>('.end-card-art')!
endCardArt.src = keyArtUrl
const replayButton = endCard.querySelector<HTMLButtonElement>('.replay-button')!
const ctaButton = endCard.querySelector<HTMLButtonElement>('.cta-button')!
endCardOverlay.appendChild(endCard)
const runtimeNotice = document.createElement('div')
runtimeNotice.className = 'runtime-notice'
runtimeNotice.textContent = 'GRAPHICS PAUSED — RELOAD TO RETRY'
runtimeNotice.hidden = true
playableFrame.append(moneyHud, progressHud, rewardFeedback, upgradeFeedback, joystickHint, firstCrateCue, firstRackCue, completionCelebration, endCardOverlay, runtimeNotice)

playableShell.appendChild(playableFrame)
app.appendChild(playableShell)

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x6c7b79)
scene.fog = null

const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60)
const cameraOffset = new THREE.Vector3()
const stageTarget = new THREE.Vector3(0, 0, -0.4)
const stageViewHeight = 34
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

scene.add(new THREE.HemisphereLight(0xf4e4c9, 0x3f504f, 1.8))

const keyLight = new THREE.DirectionalLight(0xffe6c4, 3.1)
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
const economy = new Economy()
const audio = new AudioController()
const upgradeCost = 30
const upgradeInteractionRadius = 1.45
const stationWorldPosition = new THREE.Vector3()
const upgradeFeedbackWorldPosition = new THREE.Vector3()
const tutorialWorldPosition = new THREE.Vector3()
const tutorialProjectedPosition = new THREE.Vector3()
let displayedBalance = 0
let rewardFeedbackTimeout = 0
let upgradeFeedbackStartedAt = 0
let lastProgress = 0
let progressPulseTimeout = 0
const tutorialState = {
  hasMoved: false,
  hasPickedFirstCrate: false,
  hasPlacedFirstCrate: false,
}
type CompletionState = 'playing' | 'completionPending' | 'celebrating' | 'endCard'
let completionState: CompletionState = 'playing'
let completionElapsed = 0
const completionCelebrationDuration = 1.0
const configuredCtaUrl = (window as Window & { __FORKLIFT_FLOW_CTA__?: string }).__FORKLIFT_FLOW_CTA__?.trim() ?? ''

const pressedKeys = new Set<string>()
const input: VehicleInput = { moveX: 0, moveY: 0 }
let pageVisible = !document.hidden
let graphicsContextLost = false
let lastFrameTime = performance.now()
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

function clearActiveInput(): void {
  pressedKeys.clear()
  input.moveX = 0
  input.moveY = 0
  joystick.reset()
}

window.addEventListener('keydown', (event) => {
  if (movementKeys.has(event.code)) {
    event.preventDefault()
  }
  if (!pageVisible || graphicsContextLost) return
  pressedKeys.add(event.code)
  audio.unlock()
})

playableFrame.addEventListener('pointerdown', () => audio.unlock(), { passive: true })

replayButton.addEventListener('click', () => window.location.reload())
if (configuredCtaUrl) {
  try {
    const parsedCtaUrl = new URL(configuredCtaUrl)
    if ((parsedCtaUrl.protocol === 'http:' || parsedCtaUrl.protocol === 'https:') && configuredCtaUrl.startsWith(`${parsedCtaUrl.protocol}//`)) {
      ctaButton.hidden = false
      ctaButton.classList.add('is-primary')
      replayButton.classList.remove('is-primary')
      replayButton.classList.add('is-secondary')
      ctaButton.addEventListener('click', () => window.open(parsedCtaUrl.href, '_blank', 'noopener,noreferrer'))
    }
  } catch {
    // Invalid host configuration leaves the optional CTA hidden.
  }
}

window.addEventListener('keyup', (event) => {
  if (movementKeys.has(event.code)) {
    event.preventDefault()
  }
  pressedKeys.delete(event.code)
})

window.addEventListener('blur', () => {
  clearActiveInput()
  audio.suspend()
})

document.addEventListener('visibilitychange', () => {
  pageVisible = !document.hidden
  clearActiveInput()
  lastFrameTime = performance.now()
  if (!pageVisible) audio.suspend()
})

function updateInput(): void {
  if (!pageVisible || graphicsContextLost) {
    input.moveX = 0
    input.moveY = 0
    return
  }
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

function positionWorldElement(element: HTMLElement, worldPosition: THREE.Vector3, verticalOffset: number): void {
  tutorialProjectedPosition.copy(worldPosition)
  tutorialProjectedPosition.y += verticalOffset
  tutorialProjectedPosition.project(camera)
  const frameRect = playableFrame.getBoundingClientRect()
  const halfWidth = element.offsetWidth / 2
  const halfHeight = element.offsetHeight / 2
  const projectedX = (tutorialProjectedPosition.x + 1) * 0.5 * frameRect.width
  const projectedY = (1 - tutorialProjectedPosition.y) * 0.5 * frameRect.height
  element.style.left = `${THREE.MathUtils.clamp(projectedX, halfWidth + 6, frameRect.width - halfWidth - 6)}px`
  element.style.top = `${THREE.MathUtils.clamp(projectedY, halfHeight + 6, frameRect.height - halfHeight - 6)}px`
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
  storageRack.applyPlacementSuccessPulse()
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

function updateEconomyHud(deltaTime: number): void {
  const targetBalance = economy.getBalance()
  displayedBalance = THREE.MathUtils.damp(displayedBalance, targetBalance, 11, deltaTime)
  if (Math.abs(displayedBalance - targetBalance) < 0.05) displayedBalance = targetBalance
  moneyValue.textContent = String(Math.round(displayedBalance))
}

function showReward(amount: number): void {
  rewardFeedback.textContent = `+$${amount}`
  rewardFeedback.classList.remove('is-visible')
  void rewardFeedback.offsetWidth
  rewardFeedback.classList.add('is-visible')
  window.clearTimeout(rewardFeedbackTimeout)
  rewardFeedbackTimeout = window.setTimeout(() => rewardFeedback.classList.remove('is-visible'), 850)
}

function showUpgradeFeedback(now: number): void {
  upgradeFeedbackStartedAt = now
  upgradeFeedback.hidden = false
  upgradeFeedback.classList.remove('is-visible')
  void upgradeFeedback.offsetWidth
  upgradeFeedback.classList.add('is-visible')
}

function updateUpgradeFeedback(now: number): void {
  if (upgradeFeedback.hidden) return
  if (now - upgradeFeedbackStartedAt >= 2000) {
    upgradeFeedback.hidden = true
    upgradeFeedback.classList.remove('is-visible')
    return
  }

  forklift.group.getWorldPosition(upgradeFeedbackWorldPosition)
  positionWorldElement(upgradeFeedback, upgradeFeedbackWorldPosition, 2.15)
}

function pulseProgressHud(): void {
  progressHud.classList.remove('is-pulsing')
  void progressHud.offsetWidth
  progressHud.classList.add('is-pulsing')
  window.clearTimeout(progressPulseTimeout)
  progressPulseTimeout = window.setTimeout(() => progressHud.classList.remove('is-pulsing'), 300)
}

function updateProgressHud(): void {
  const storedCount = storageRack.getStoredCount()
  if (storedCount === lastProgress) return

  progressValue.textContent = `${storedCount} / ${storageRack.slots.length}`
  if (storedCount > lastProgress) pulseProgressHud()
  lastProgress = storedCount
}

function updateTutorialFeedback(): void {
  if (completionState !== 'playing') {
    joystickHint.hidden = true
    firstCrateCue.hidden = true
    firstRackCue.hidden = true
    return
  }
  if (!tutorialState.hasMoved && Math.hypot(input.moveX, input.moveY) > 0.18) {
    tutorialState.hasMoved = true
    joystickHint.hidden = true
  }

  const waitingCrate = conveyor.getWaitingCrate()
  const showFirstCrateCue = !tutorialState.hasPickedFirstCrate && waitingCrate !== null && forklift.pickupAnimationState === 'idle'
  firstCrateCue.hidden = !showFirstCrateCue
  if (showFirstCrateCue && waitingCrate) {
    waitingCrate.group.getWorldPosition(tutorialWorldPosition)
    positionWorldElement(firstCrateCue, tutorialWorldPosition, 1.0)
  }

  const carriedCrate = forklift.getCarriedCrate()
  const firstTargetSlot = carriedCrate && !tutorialState.hasPlacedFirstCrate && forklift.pickupAnimationState === 'carrying'
    ? storageRack.getTargetSlot(carriedCrate.type)
    : null
  firstRackCue.hidden = firstTargetSlot === null
  if (firstTargetSlot) {
    firstTargetSlot.anchor.getWorldPosition(tutorialWorldPosition)
    positionWorldElement(firstRackCue, tutorialWorldPosition, 0.42)
  }

}

function startCompletionCelebration(): void {
  completionState = 'celebrating'
  completionElapsed = 0
  completionCelebration.hidden = false
  audio.playCompletion()
}

function showEndCard(): void {
  completionCelebration.hidden = true
  endCardOverlay.hidden = false
  completionState = 'endCard'
}

function updateCompletion(deltaTime: number): void {
  if (completionState === 'completionPending') {
    if (forklift.pickupAnimationState === 'idle') startCompletionCelebration()
    return
  }
  if (completionState !== 'celebrating') return
  completionElapsed += deltaTime
  if (completionElapsed >= completionCelebrationDuration) showEndCard()
}

function updateUpgrade(deltaTime: number): void {
  if (forklift.isUpgraded()) {
    upgradeStation.setVisualState('purchased')
  } else if (economy.canSpend(upgradeCost)) {
    upgradeStation.setVisualState('affordable')
  } else {
    upgradeStation.setVisualState('locked')
  }
  upgradeStation.update(deltaTime)
  if (forklift.isUpgraded() || !economy.canSpend(upgradeCost) || forklift.hasCarriedCrate() || forklift.pickupAnimationState !== 'idle') return
  upgradeStation.getInteractionWorldPosition(stationWorldPosition)
  if (Math.hypot(forklift.group.position.x - stationWorldPosition.x, forklift.group.position.z - stationWorldPosition.z) > upgradeInteractionRadius) return
  if (economy.spend(upgradeCost)) {
    if (!forklift.upgrade()) {
      economy.addReward(upgradeCost)
      return
    }
    upgradeStation.setVisualState('purchased')
    showUpgradeFeedback(performance.now())
    audio.playUpgrade()
  }
}

const resizeObserver = new ResizeObserver(() => {
  resize()
})

resizeObserver.observe(playableFrame)
resize()

renderer.domElement.addEventListener('webglcontextlost', (event) => {
  event.preventDefault()
  graphicsContextLost = true
  clearActiveInput()
  runtimeNotice.hidden = false
  lastFrameTime = performance.now()
})

renderer.domElement.addEventListener('webglcontextrestored', () => {
  graphicsContextLost = false
  runtimeNotice.hidden = true
  lastFrameTime = performance.now()
  resize()
})

function frame(now: number): void {
  requestAnimationFrame(frame)

  const deltaTime = pageVisible && !graphicsContextLost ? Math.min((now - lastFrameTime) / 1000, 0.05) : 0
  lastFrameTime = now

  updateInput()
  if (pageVisible && !graphicsContextLost && (completionState === 'playing' || completionState === 'completionPending')) {
    conveyor.update(deltaTime)
    updatePickupFeedback()
    conveyor.getWaitingCrate()?.updateInteractionHighlight(now / 1000)
    forklift.update(deltaTime, input, warehouseBounds, staticColliders)
    forklift.updatePickup(deltaTime, conveyor)
    if (forklift.consumeCompletedPickup()) {
      audio.playPickup()
      tutorialState.hasPickedFirstCrate = true
    }
    updateRackInteraction(now, deltaTime)
    forklift.updatePlacement(deltaTime, storageRack)
    const completedPlacement = forklift.consumeCompletedPlacement()
    if (completedPlacement) {
      const reward = completedPlacement.crateType === 'brown' ? 10 : 20
      economy.addReward(reward)
      audio.playDeliveryReward()
      showReward(reward)
      if (!tutorialState.hasPlacedFirstCrate) tutorialState.hasPlacedFirstCrate = true
      storageRack.triggerPlacementSuccess(completedPlacement.slot)
      if (completionState === 'playing' && storageRack.isFull()) completionState = 'completionPending'
    }
    updateUpgrade(deltaTime)
  }
  if (pageVisible && !graphicsContextLost) {
    updateCompletion(deltaTime)
    updateProgressHud()
    updateEconomyHud(deltaTime)
    updateUpgradeFeedback(now)
    updateTutorialFeedback()
  }

  if (!graphicsContextLost) renderer.render(scene, camera)
}

frame(lastFrameTime)
