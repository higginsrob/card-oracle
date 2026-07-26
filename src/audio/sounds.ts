import { Howl, Howler } from 'howler'

/** Encode a mono Float32 PCM buffer as a WAV data URI. */
function pcmToWavDataUri(samples: Float32Array, sampleRate: number): string {
  const numChannels = 1
  const bytesPerSample = 2
  const blockAlign = numChannels * bytesPerSample
  const dataSize = samples.length * bytesPerSample
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
  }

  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 16, true)
  writeStr(36, 'data')
  view.setUint32(40, dataSize, true)

  let offset = 44
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]!))
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
    offset += 2
  }

  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!)
  return `data:audio/wav;base64,${btoa(binary)}`
}

function makeTone(
  duration: number,
  sampleRate: number,
  freqFn: (t: number) => number,
  ampFn: (t: number) => number,
): string {
  const n = Math.floor(duration * sampleRate)
  const samples = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate
    samples[i] = Math.sin(2 * Math.PI * freqFn(t) * t) * ampFn(t)
  }
  return pcmToWavDataUri(samples, sampleRate)
}

function makeNoiseBurst(duration: number, sampleRate: number, amp: number): string {
  const n = Math.floor(duration * sampleRate)
  const samples = new Float32Array(n)
  let prev = 0
  for (let i = 0; i < n; i++) {
    const t = i / n
    const env = Math.sin(Math.PI * Math.min(1, t * 3)) * (1 - t)
    const white = Math.random() * 2 - 1
    prev = prev * 0.85 + white * 0.15
    samples[i] = prev * env * amp
  }
  return pcmToWavDataUri(samples, sampleRate)
}

function makeAmbientLoop(sampleRate = 22050): string {
  const duration = 4
  const n = Math.floor(duration * sampleRate)
  const samples = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate
    const a =
      Math.sin(2 * Math.PI * 110 * t) * 0.04 +
      Math.sin(2 * Math.PI * 164.8 * t) * 0.03 +
      Math.sin(2 * Math.PI * 220 * t + Math.sin(t * 0.7) * 0.5) * 0.025
    const fade =
      t < 0.4 ? t / 0.4 : t > duration - 0.4 ? (duration - t) / 0.4 : 1
    samples[i] = a * fade
  }
  return pcmToWavDataUri(samples, sampleRate)
}

const tapUri = makeNoiseBurst(0.08, 22050, 0.35)
const flipUri = makeTone(
  0.28,
  22050,
  (t) => 320 - t * 140,
  (t) => Math.sin(Math.PI * Math.min(1, t / 0.08)) * (1 - t / 0.28) * 0.22,
)
const ambientUri = makeAmbientLoop()

let ambient: Howl | null = null
let tap: Howl | null = null
let flip: Howl | null = null
let unlocked = false

function ensureSounds() {
  if (ambient) return
  Howler.volume(0.55)
  ambient = new Howl({
    src: [ambientUri],
    loop: true,
    volume: 0.22,
    html5: false,
  })
  tap = new Howl({ src: [tapUri], volume: 0.4 })
  flip = new Howl({ src: [flipUri], volume: 0.45 })
}

export function unlockAudio() {
  ensureSounds()
  if (unlocked) return
  unlocked = true
  const ctx = Howler.ctx as AudioContext | undefined
  void ctx?.resume?.()
  if (ambient && !ambient.playing()) ambient.play()
}

export function playTap() {
  ensureSounds()
  unlockAudio()
  tap?.play()
}

export function playFlip() {
  ensureSounds()
  unlockAudio()
  flip?.play()
}
