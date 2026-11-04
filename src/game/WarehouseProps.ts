import * as THREE from 'three'

export type WarehousePropMaterials = {
  steel: THREE.MeshStandardMaterial
  darkSteel: THREE.MeshStandardMaterial
  hazardYellow: THREE.MeshStandardMaterial
  hazardBlack: THREE.MeshStandardMaterial
  wood: THREE.MeshStandardMaterial
  cardboard: THREE.MeshStandardMaterial
  safetyRed: THREE.MeshStandardMaterial
  panelGray: THREE.MeshStandardMaterial
  panelDark: THREE.MeshStandardMaterial
  indicatorGreen: THREE.MeshStandardMaterial
  indicatorRed: THREE.MeshStandardMaterial
  pipe: THREE.MeshStandardMaterial
}

export function createWarehousePropMaterials(): WarehousePropMaterials {
  return {
    steel: new THREE.MeshStandardMaterial({ color: 0x596967, roughness: 0.72, metalness: 0.55 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: 0x354247, roughness: 0.66, metalness: 0.62 }),
    hazardYellow: new THREE.MeshStandardMaterial({ color: 0xe7b63f, roughness: 0.75, metalness: 0.18 }),
    hazardBlack: new THREE.MeshStandardMaterial({ color: 0x2d3739, roughness: 0.86, metalness: 0.08 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x956b45, roughness: 0.96, metalness: 0 }),
    cardboard: new THREE.MeshStandardMaterial({ color: 0x9a7756, roughness: 0.98, metalness: 0 }),
    safetyRed: new THREE.MeshStandardMaterial({ color: 0xa15b4c, roughness: 0.8, metalness: 0.08 }),
    panelGray: new THREE.MeshStandardMaterial({ color: 0x75817d, roughness: 0.76, metalness: 0.42 }),
    panelDark: new THREE.MeshStandardMaterial({ color: 0x303d40, roughness: 0.84, metalness: 0.22 }),
    indicatorGreen: new THREE.MeshStandardMaterial({ color: 0x5a9870, roughness: 0.6, metalness: 0.1, emissive: 0x152719, emissiveIntensity: 0.35 }),
    indicatorRed: new THREE.MeshStandardMaterial({ color: 0xb45a4c, roughness: 0.6, metalness: 0.1, emissive: 0x2b1110, emissiveIntensity: 0.3 }),
    pipe: new THREE.MeshStandardMaterial({ color: 0x526662, roughness: 0.62, metalness: 0.62 }),
  }
}

export function addPallet(parent: THREE.Group, x: number, y: number, z: number, materials: WarehousePropMaterials): void {
  const pallet = new THREE.Group()
  pallet.position.set(x, y, z)
  for (const offset of [-0.52, 0, 0.52]) addBox(pallet, 0.95, 0.1, 0.18, offset, 0.08, 0, materials.wood, true)
  for (const offset of [-0.42, 0.42]) addBox(pallet, 0.16, 0.22, 0.72, offset, -0.08, 0, materials.wood, true)
  parent.add(pallet)
}

export function addCardboardBox(parent: THREE.Group, x: number, y: number, z: number, scale: number, materials: WarehousePropMaterials): void {
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.62 * scale, 0.5 * scale, 0.55 * scale), materials.cardboard)
  box.position.set(x, y + 0.25 * scale, z)
  box.rotation.y = (x + z) * 0.07
  box.castShadow = true
  box.receiveShadow = true
  parent.add(box)
}

export function addBollard(parent: THREE.Group, x: number, y: number, z: number, materials: WarehousePropMaterials): void {
  const bollard = new THREE.Group()
  bollard.position.set(x, y, z)
  addCylinder(bollard, 0.14, 0.52, 10, 0, 0.26, 0, materials.hazardYellow, true)
  addCylinder(bollard, 0.17, 0.08, 10, 0, 0.04, 0, materials.darkSteel, true)
  addCylinder(bollard, 0.15, 0.06, 10, 0, 0.55, 0, materials.hazardBlack, false)
  parent.add(bollard)
}

export function addHazardStripeGroup(parent: THREE.Group, x: number, y: number, z: number, count: number, width: number, depth: number, materials: WarehousePropMaterials): void {
  const group = new THREE.Group()
  group.position.set(x, y, z)
  for (let index = 0; index < count; index += 1) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(width, 0.018, depth), index % 2 === 0 ? materials.hazardYellow : materials.hazardBlack)
    stripe.position.x = (index - (count - 1) / 2) * width * 1.15
    stripe.rotation.y = -0.45
    stripe.receiveShadow = true
    group.add(stripe)
  }
  parent.add(group)
}

export function addElectricalPanel(parent: THREE.Group, x: number, y: number, z: number, materials: WarehousePropMaterials): void {
  const panel = new THREE.Group()
  panel.position.set(x, y, z)
  addBox(panel, 1.0, 1.3, 0.14, 0, 0, 0, materials.panelGray, true)
  addBox(panel, 0.72, 0.76, 0.03, 0, 0.05, 0.085, materials.panelDark, false)
  addCylinder(panel, 0.045, 0.03, 8, -0.25, 0.38, 0.11, materials.indicatorRed, false)
  addCylinder(panel, 0.045, 0.03, 8, -0.1, 0.38, 0.11, materials.indicatorGreen, false)
  addBox(panel, 0.08, 0.25, 0.04, 0.26, -0.22, 0.11, materials.darkSteel, false)
  parent.add(panel)
}

export function addSafetyCabinet(parent: THREE.Group, x: number, y: number, z: number, materials: WarehousePropMaterials): void {
  const cabinet = new THREE.Group()
  cabinet.position.set(x, y, z)
  addBox(cabinet, 0.48, 0.92, 0.14, 0, 0, 0, materials.safetyRed, true)
  addBox(cabinet, 0.25, 0.05, 0.03, 0, 0.18, 0.085, materials.panelGray, false)
  addBox(cabinet, 0.25, 0.05, 0.03, 0, -0.18, 0.085, materials.panelGray, false)
  parent.add(cabinet)
}

export function addPipeRun(parent: THREE.Group, x: number, y: number, z: number, length: number, materials: WarehousePropMaterials): void {
  const pipe = new THREE.Group()
  pipe.position.set(x, y, z)
  const horizontal = addCylinder(pipe, 0.07, length, 8, 0, 0, 0, materials.pipe, false)
  horizontal.rotation.z = Math.PI / 2
  const vertical = addCylinder(pipe, 0.07, 1.15, 8, length / 2 - 0.1, -0.28, 0, materials.pipe, false)
  vertical.rotation.z = 0
  parent.add(pipe)
}

export function addSignPanel(parent: THREE.Group, x: number, y: number, z: number, materials: WarehousePropMaterials): void {
  const sign = new THREE.Group()
  sign.position.set(x, y, z)
  addBox(sign, 1.5, 0.62, 0.08, 0, 0, 0, materials.panelDark, false)
  addBox(sign, 0.95, 0.07, 0.02, 0, 0.14, 0.055, materials.hazardYellow, false)
  addBox(sign, 0.62, 0.07, 0.02, 0, -0.14, 0.055, materials.steel, false)
  parent.add(sign)
}

function addBox(parent: THREE.Group, width: number, height: number, depth: number, x: number, y: number, z: number, material: THREE.Material, castsShadow: boolean): void {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = castsShadow
  mesh.receiveShadow = true
  parent.add(mesh)
}

function addCylinder(parent: THREE.Group, radius: number, height: number, segments: number, x: number, y: number, z: number, material: THREE.Material, castsShadow: boolean): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, segments), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = castsShadow
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
