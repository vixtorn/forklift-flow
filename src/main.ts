import * as THREE from 'three'
import './style.css'
import { Forklift, type VehicleInput } from './game/Forklift'
import { Warehouse, warehouseBounds } from './game/Warehouse'
import { VirtualJoystick } from './input/VirtualJoystick'

const app = document.querySelector<HTMLDivElement>('#app')!
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x77818a)
scene.fog = new THREE.Fog(0x77818a, 28, 44)

const camera = new THREE.PerspectiveCamera(47, 1, 0.1, 60)
const cameraOffset = new THREE.Vector3()
const lookOffset = new THREE.Vector3()
const cameraFollowPosition = new THREE.Vector3()
const cameraTargetPosition = new THREE.Vector3()
const cameraLookTarget = new THREE.Vector3()

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
renderer.outputColorSpace = THREE.SRGBColorSpace
app.appendChild(renderer.domElement)

const warehouse = new Warehouse()
scene.add(warehouse.group)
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

const joystick = new VirtualJoystick(app)
const pressedKeys = new Set<string>()
const input: VehicleInput = { moveX: 0, moveY: 0 }
const movementKeys = new Set(['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
window.addEventListener('keydown', (event) => {
  if (movementKeys.has(event.code)) event.preventDefault()
  pressedKeys.add(event.code)
})
window.addEventListener('keyup', (event) => {
  if (movementKeys.has(event.code)) event.preventDefault()
  pressedKeys.delete(event.code)
})
window.addEventListener('blur', () => pressedKeys.clear())

function updateInput(): void {
  if (joystick.active) {
    input.moveX = joystick.input.moveX
    input.moveY = joystick.input.moveY
    return
  }
  input.moveX = (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight') ? 1 : 0) - (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft') ? 1 : 0)
  input.moveY = (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp') ? 1 : 0) - (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown') ? 1 : 0)
}

function configureCamera(width: number, height: number): void {
  const portrait = height > width
  camera.fov = portrait ? 45 : 50
  if (portrait) {
    cameraOffset.set(10.5, 12, 11.8)
    lookOffset.set(-0.55, 0.45, -3.5)
  } else {
    cameraOffset.set(13.5, 15.2, 16.5)
    lookOffset.set(-0.7, 0.8, -2.8)
  }
  warehouse.setPortraitCutaway(portrait)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
}

function resize(): void {
  const { clientWidth: width, clientHeight: height } = app
  renderer.setSize(width, height, false)
  configureCamera(width, height)
}

window.addEventListener('resize', resize)
resize()
camera.position.copy(forklift.group.position).add(cameraOffset)
camera.lookAt(forklift.group.position.x + lookOffset.x, lookOffset.y, forklift.group.position.z + lookOffset.z)

let lastFrameTime = performance.now()
function frame(now: number): void {
  requestAnimationFrame(frame)
  const deltaTime = Math.min((now - lastFrameTime) / 1000, 0.05)
  lastFrameTime = now
  updateInput()
  forklift.update(deltaTime, input, warehouseBounds)
  cameraFollowPosition.copy(forklift.group.position)
  cameraFollowPosition.x = THREE.MathUtils.clamp(cameraFollowPosition.x, -3, 3)
  cameraFollowPosition.z = THREE.MathUtils.clamp(cameraFollowPosition.z, -5, 4)
  cameraTargetPosition.copy(cameraFollowPosition).add(cameraOffset)
  camera.position.lerp(cameraTargetPosition, 1 - Math.exp(-5.5 * deltaTime))
  cameraLookTarget.copy(cameraFollowPosition).add(lookOffset)
  camera.lookAt(cameraLookTarget)
  renderer.render(scene, camera)
}

frame(lastFrameTime)
