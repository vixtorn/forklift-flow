export type JoystickInput = {
  moveX: number
  moveY: number
}

/** Floating direct-drive joystick. Its DOM transforms change only for pointer events. */
export class VirtualJoystick {
  readonly input: JoystickInput = { moveX: 0, moveY: 0 }

  private readonly zone: HTMLDivElement
  private readonly base: HTMLDivElement
  private readonly thumb: HTMLDivElement
  private activePointerId: number | null = null
  private centerX = 0
  private centerY = 0
  private readonly radius = 50
  private readonly baseDiameter = 144
  private readonly deadZone = 0.1

  constructor(parent: HTMLElement) {
    this.zone = document.createElement('div')
    this.zone.className = 'joystick-zone'
    this.zone.setAttribute('aria-hidden', 'true')
    this.base = document.createElement('div')
    this.base.className = 'joystick-base'
    this.thumb = document.createElement('div')
    this.thumb.className = 'joystick-thumb'
    this.base.appendChild(this.thumb)
    this.zone.appendChild(this.base)
    parent.appendChild(this.zone)

    this.zone.addEventListener('pointerdown', this.onPointerDown)
    this.zone.addEventListener('pointermove', this.onPointerMove)
    this.zone.addEventListener('pointerup', this.release)
    this.zone.addEventListener('pointercancel', this.release)
    this.zone.addEventListener('lostpointercapture', this.release)
    window.addEventListener('resize', this.reset)
    window.addEventListener('blur', this.reset)
    document.addEventListener('visibilitychange', this.reset)
  }

  get active(): boolean {
    return this.activePointerId !== null
  }

  private onPointerDown = (event: PointerEvent): void => {
    if (document.hidden || this.activePointerId !== null) return
    event.preventDefault()
    const bounds = this.zone.getBoundingClientRect()
    const localX = event.clientX - bounds.left
    const localY = event.clientY - bounds.top
    this.activePointerId = event.pointerId
    this.centerX = this.clamp(localX, this.baseDiameter / 2 + 16, bounds.width * 0.56 - 14)
    this.centerY = this.clamp(localY, this.baseDiameter / 2 + 16, bounds.height - this.baseDiameter / 2 - 22)
    this.base.style.transform = `translate3d(${this.centerX - this.baseDiameter / 2}px, ${this.centerY - this.baseDiameter / 2}px, 0)`
    this.base.classList.add('is-active')
    this.zone.setPointerCapture(event.pointerId)
    this.updateFromPointer(event)
  }

  private onPointerMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.activePointerId) return
    event.preventDefault()
    this.updateFromPointer(event)
  }

  private release = (event: PointerEvent): void => {
    if (event.pointerId === this.activePointerId) this.reset()
  }

  private updateFromPointer(event: PointerEvent): void {
    const bounds = this.zone.getBoundingClientRect()
    const deltaX = event.clientX - bounds.left - this.centerX
    const deltaY = event.clientY - bounds.top - this.centerY
    const distance = Math.hypot(deltaX, deltaY)
    const clampedDistance = Math.min(distance, this.radius)
    const directionX = distance === 0 ? 0 : deltaX / distance
    const directionY = distance === 0 ? 0 : deltaY / distance
    this.thumb.style.transform = `translate3d(${directionX * clampedDistance}px, ${directionY * clampedDistance}px, 0)`

    const magnitude = clampedDistance / this.radius
    const adjustedMagnitude = magnitude <= this.deadZone ? 0 : (magnitude - this.deadZone) / (1 - this.deadZone)
    this.input.moveX = directionX * adjustedMagnitude
    this.input.moveY = -directionY * adjustedMagnitude
  }

  reset = (): void => {
    const activePointerId = this.activePointerId
    this.activePointerId = null
    this.input.moveX = 0
    this.input.moveY = 0
    this.thumb.style.transform = 'translate3d(0, 0, 0)'
    this.base.classList.remove('is-active')
    if (activePointerId !== null && this.zone.hasPointerCapture(activePointerId)) {
      this.zone.releasePointerCapture(activePointerId)
    }
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max)
  }
}
