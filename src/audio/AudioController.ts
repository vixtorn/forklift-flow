type OscillatorKind = OscillatorType

/** Small, optional session audio layer for synthesized playable feedback. */
export class AudioController {
  private context: AudioContext | null = null
  private masterGain: GainNode | null = null
  private enabled = true

  unlock(): void {
    if (!this.enabled || document.hidden) return
    const AudioContextConstructor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioContextConstructor) return

    if (!this.context) {
      let createdContext: AudioContext | null = null
      try {
        createdContext = new AudioContextConstructor()
        const masterGain = createdContext.createGain()
        masterGain.gain.value = 0.24
        masterGain.connect(createdContext.destination)
        this.context = createdContext
        this.masterGain = masterGain
      } catch {
        this.enabled = false
        this.context = null
        this.masterGain = null
        if (createdContext) void createdContext.close().catch(() => undefined)
        return
      }
    }

    if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined)
  }

  suspend(): void {
    if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined)
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled
  }

  playPickup(): void {
    if (!this.canPlay()) return
    const now = this.context!.currentTime
    this.playTone(now, 0.11, 175, 125, 0.58, 'triangle')
    this.playTone(now + 0.018, 0.15, 480, 300, 0.34, 'sine')
  }

  playDeliveryReward(): void {
    if (!this.canPlay()) return
    const now = this.context!.currentTime
    this.playTone(now, 0.16, 820, 760, 0.48, 'sine')
    this.playTone(now + 0.075, 0.22, 1160, 1080, 0.42, 'triangle')
  }

  playUpgrade(): void {
    if (!this.canPlay()) return
    const now = this.context!.currentTime
    this.playTone(now, 0.08, 160, 110, 0.42, 'triangle')
    this.playTone(now + 0.025, 0.23, 300, 700, 0.44, 'sine')
    this.playTone(now + 0.18, 0.16, 950, 1200, 0.36, 'sine')
  }

  playCompletion(): void {
    if (!this.canPlay()) return
    const now = this.context!.currentTime
    this.playTone(now, 0.16, 560, 650, 0.3, 'sine')
    this.playTone(now + 0.13, 0.18, 760, 900, 0.32, 'triangle')
    this.playTone(now + 0.27, 0.24, 1040, 1320, 0.3, 'sine')
  }

  private canPlay(): boolean {
    return this.enabled && !document.hidden && this.context?.state === 'running' && this.masterGain !== null
  }

  private playTone(startTime: number, duration: number, startFrequency: number, endFrequency: number, peakGain: number, type: OscillatorKind): void {
    const context = this.context
    const masterGain = this.masterGain
    if (!context || !masterGain) return

    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const endTime = startTime + duration
    oscillator.type = type
    oscillator.frequency.setValueAtTime(startFrequency, startTime)
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, endTime)
    gain.gain.setValueAtTime(0.0001, startTime)
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, endTime)
    oscillator.connect(gain)
    gain.connect(masterGain)
    oscillator.addEventListener('ended', () => {
      oscillator.disconnect()
      gain.disconnect()
    }, { once: true })
    oscillator.start(startTime)
    oscillator.stop(endTime + 0.01)
  }
}
