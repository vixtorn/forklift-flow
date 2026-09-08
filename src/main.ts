import * as THREE from 'three'
import './style.css'
import { Forklift } from './game/Forklift'
import { Warehouse } from './game/Warehouse'

const app = document.querySelector<HTMLDivElement>('#app')!
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x77818a)
scene.fog = new THREE.Fog(0x77818a, 22, 38)

const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 60)
// Fixed, isometric-like view. Future gameplay keeps this orientation.
camera.position.set(12, 12.5, 15)
camera.lookAt(0, 0.7, -2)

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
renderer.outputColorSpace = THREE.SRGBColorSpace
app.appendChild(renderer.domElement)

scene.add(new Warehouse().group)
const forklift = new Forklift()
forklift.group.position.set(0, 0, 2.1)
forklift.group.rotation.y = 0.12
scene.add(forklift.group)

scene.add(new THREE.HemisphereLight(0xdbe6ea, 0x4c5659, 1.8))
const keyLight = new THREE.DirectionalLight(0xfff1d4, 3.1)
keyLight.position.set(-7, 13, 8)
keyLight.castShadow = true
keyLight.shadow.mapSize.set(1024, 1024)
keyLight.shadow.camera.left = -12
keyLight.shadow.camera.right = 12
keyLight.shadow.camera.top = 12
keyLight.shadow.camera.bottom = -12
keyLight.shadow.camera.near = 1
keyLight.shadow.camera.far = 30
keyLight.shadow.bias = -0.0005
scene.add(keyLight)

function resize(): void {
  const { clientWidth: width, clientHeight: height } = app
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
}

window.addEventListener('resize', resize)
resize()

function frame(): void {
  requestAnimationFrame(frame)
  renderer.render(scene, camera)
}

frame()
