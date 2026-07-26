/** Browser speechSynthesis helpers for the reading panel. */

export type TtsStatus = 'idle' | 'playing' | 'paused'

export type SpeakHandlers = {
  onIndexChange?: (index: number | null) => void
  onStatusChange?: (status: TtsStatus) => void
  onEnd?: () => void
  onError?: () => void
}

export function isSpeechSynthesisAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  )
}

export function listSpeechVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisAvailable()) return []
  return window.speechSynthesis.getVoices()
}

/** Split interpretation into spoken sentences, keeping ending punctuation. */
export function splitSentences(text: string): string[] {
  const trimmed = text.trim()
  if (!trimmed) return []
  const parts = trimmed.match(/[^.!?]+[.!?]+(?:["'\u201d\u2019)\]]+)?|[^.!?]+$/g)
  if (!parts) return [trimmed]
  return parts.map((p) => p.trim()).filter(Boolean)
}

/** Title first, then interpretation sentences — indices match UI highlights. */
export function buildSpeakChunks(title: string, interpretation: string): string[] {
  return [title.trim(), ...splitSentences(interpretation)].filter(Boolean)
}

type WaitResult = 'done' | 'cancelled' | 'seeked'
type SpeakResult = 'ended' | 'stopped' | 'seeked'

type SpeakSession = {
  cancelled: boolean
  paused: boolean
  seekPending: boolean
  voice: SpeechSynthesisVoice | null
  chunks: string[]
  index: number
  handlers: SpeakHandlers
  /** Resolves the current inter-chunk wait, if any. */
  waitResolve: ((result: WaitResult) => void) | null
  waitTimer: number | null
  waitRemainingMs: number
  waitStartedAt: number | null
  /** Polling timer while paused between chunks or awaiting resume mid-utterance. */
  pollTimer: number | null
}

let activeSession: SpeakSession | null = null

function setStatus(session: SpeakSession, status: TtsStatus) {
  session.handlers.onStatusChange?.(status)
}

function clearWaitTimer(session: SpeakSession) {
  if (session.waitTimer != null) {
    window.clearTimeout(session.waitTimer)
    session.waitTimer = null
  }
}

function clearPollTimer(session: SpeakSession) {
  if (session.pollTimer != null) {
    window.clearTimeout(session.pollTimer)
    session.pollTimer = null
  }
}

function finishWait(session: SpeakSession, result: WaitResult) {
  const resolve = session.waitResolve
  session.waitResolve = null
  clearWaitTimer(session)
  session.waitStartedAt = null
  resolve?.(result)
}

function synthCancelAndUnstick() {
  if (!isSpeechSynthesisAvailable()) return
  window.speechSynthesis.cancel()
  try {
    window.speechSynthesis.resume()
  } catch {
    /* ignore */
  }
}

export function stopSpeaking(): void {
  const session = activeSession
  if (session) {
    session.cancelled = true
    session.paused = false
    session.seekPending = false
    finishWait(session, 'cancelled')
    clearPollTimer(session)
    session.handlers.onIndexChange?.(null)
    setStatus(session, 'idle')
    activeSession = null
  }
  synthCancelAndUnstick()
}

function armWaitTimer(session: SpeakSession, ms: number) {
  clearWaitTimer(session)
  session.waitRemainingMs = ms
  session.waitStartedAt = performance.now()
  session.waitTimer = window.setTimeout(() => {
    session.waitTimer = null
    session.waitStartedAt = null
    if (session.cancelled) {
      finishWait(session, 'cancelled')
      return
    }
    if (session.seekPending) {
      session.seekPending = false
      finishWait(session, 'seeked')
      return
    }
    if (session.paused) return
    finishWait(session, 'done')
  }, ms)
}

function wait(ms: number, session: SpeakSession): Promise<WaitResult> {
  return new Promise((resolve) => {
    if (session.cancelled) {
      resolve('cancelled')
      return
    }
    if (session.seekPending) {
      session.seekPending = false
      resolve('seeked')
      return
    }

    session.waitResolve = resolve
    armWaitTimer(session, ms)
  })
}

/** Spin until unpaused, cancelled, or seek requested. */
function waitWhilePaused(session: SpeakSession): Promise<WaitResult> {
  return new Promise((resolve) => {
    const tick = () => {
      clearPollTimer(session)
      if (session.cancelled) {
        resolve('cancelled')
        return
      }
      if (session.seekPending) {
        session.seekPending = false
        resolve('seeked')
        return
      }
      if (!session.paused) {
        resolve('done')
        return
      }
      session.pollTimer = window.setTimeout(tick, 60)
    }
    tick()
  })
}

function speakUtterance(text: string, session: SpeakSession): Promise<SpeakResult> {
  return new Promise((resolve) => {
    if (session.cancelled || !isSpeechSynthesisAvailable()) {
      resolve('stopped')
      return
    }

    const utterance = new SpeechSynthesisUtterance(text)
    if (session.voice) utterance.voice = session.voice
    utterance.rate = 1
    utterance.pitch = 1

    let settled = false
    const finish = (result: SpeakResult) => {
      if (settled) return
      settled = true
      utterance.onend = null
      utterance.onerror = null
      if (session.cancelled) {
        resolve('stopped')
        return
      }
      if (session.seekPending) {
        session.seekPending = false
        resolve('seeked')
        return
      }
      resolve(result)
    }

    utterance.onend = () => finish('ended')
    // cancel() typically fires error; treat seek/cancel as seeked/stopped above via flags
    utterance.onerror = () => finish('stopped')
    window.speechSynthesis.speak(utterance)
  })
}

const TITLE_PAUSE_MS = 2000
const SENTENCE_PAUSE_MS = 1000

/**
 * Speak card title, pause 2s, then each interpretation sentence with 1s between.
 * Supports pause / resume / next / previous via the exported transport helpers.
 */
export function speakCardReading(
  title: string,
  interpretation: string,
  voice: SpeechSynthesisVoice | null,
  handlers: SpeakHandlers = {},
): void {
  if (!isSpeechSynthesisAvailable()) {
    handlers.onError?.()
    return
  }

  stopSpeaking()

  const chunks = buildSpeakChunks(title, interpretation)
  if (chunks.length === 0) {
    handlers.onEnd?.()
    return
  }

  const session: SpeakSession = {
    cancelled: false,
    paused: false,
    seekPending: false,
    voice,
    chunks,
    index: 0,
    handlers,
    waitResolve: null,
    waitTimer: null,
    waitRemainingMs: 0,
    waitStartedAt: null,
    pollTimer: null,
  }
  activeSession = session
  setStatus(session, 'playing')

  void (async () => {
    try {
      while (!session.cancelled && session.index < session.chunks.length) {
        if (session.paused) {
          const pauseResult = await waitWhilePaused(session)
          if (pauseResult === 'cancelled') break
          if (pauseResult === 'seeked') continue
        }
        if (session.cancelled) break

        session.handlers.onIndexChange?.(session.index)
        const result = await speakUtterance(session.chunks[session.index]!, session)

        if (session.cancelled) break
        if (result === 'seeked') continue
        if (result === 'stopped') {
          // Paused mid-utterance: synthesis pause does not error; stop only if cancelled/seek.
          // If we got 'stopped' from onerror without cancel/seek, end the session.
          if (!session.paused) break
          const pauseResult = await waitWhilePaused(session)
          if (pauseResult === 'cancelled') break
          if (pauseResult === 'seeked') continue
          // Resumed after pause mid-utterance: re-speak current chunk from the start.
          continue
        }

        const isLast = session.index >= session.chunks.length - 1
        if (isLast) break

        if (session.paused) {
          const pauseResult = await waitWhilePaused(session)
          if (pauseResult === 'cancelled') break
          if (pauseResult === 'seeked') continue
        }

        const pauseMs = session.index === 0 ? TITLE_PAUSE_MS : SENTENCE_PAUSE_MS
        const waitResult = await wait(pauseMs, session)
        if (waitResult === 'cancelled') break
        if (waitResult === 'seeked') continue

        session.index += 1
      }

      if (!session.cancelled && activeSession === session) {
        session.handlers.onIndexChange?.(null)
        setStatus(session, 'idle')
        activeSession = null
        handlers.onEnd?.()
      }
    } catch {
      if (!session.cancelled && activeSession === session) {
        session.handlers.onIndexChange?.(null)
        setStatus(session, 'idle')
        activeSession = null
        handlers.onError?.()
      }
    }
  })()
}

export function pauseSpeaking(): void {
  const session = activeSession
  if (!session || session.cancelled || session.paused) return
  session.paused = true
  setStatus(session, 'paused')

  if (session.waitResolve && session.waitStartedAt != null) {
    const elapsed = performance.now() - session.waitStartedAt
    session.waitRemainingMs = Math.max(0, session.waitRemainingMs - elapsed)
    clearWaitTimer(session)
    session.waitStartedAt = null
  }

  if (isSpeechSynthesisAvailable()) window.speechSynthesis.pause()
}

export function resumeSpeaking(): void {
  const session = activeSession
  if (!session || session.cancelled || !session.paused) return
  session.paused = false
  setStatus(session, 'playing')

  if (isSpeechSynthesisAvailable()) window.speechSynthesis.resume()

  if (session.waitResolve) {
    armWaitTimer(session, session.waitRemainingMs)
  }
}

function seekTo(index: number): void {
  const session = activeSession
  if (!session || session.cancelled) return
  session.index = Math.max(0, Math.min(session.chunks.length - 1, index))
  session.paused = false
  setStatus(session, 'playing')

  if (session.waitResolve) {
    // Between chunks — advance without canceling a live utterance.
    finishWait(session, 'seeked')
    return
  }

  session.seekPending = true
  synthCancelAndUnstick()
}

export function speakNext(): void {
  const session = activeSession
  if (!session || session.cancelled) return
  if (session.index >= session.chunks.length - 1) {
    const onEnd = session.handlers.onEnd
    stopSpeaking()
    onEnd?.()
    return
  }
  seekTo(session.index + 1)
}

export function speakPrevious(): void {
  const session = activeSession
  if (!session || session.cancelled) return
  seekTo(Math.max(0, session.index - 1))
}

export const TTS_VOICE_STORAGE_KEY = 'folk-oracle-tts-voice'

/** Preferred defaults, first match wins (name + language). */
export const PREFERRED_TTS_VOICES: ReadonlyArray<{ name: string; lang: string }> = [
  { name: 'Rishi', lang: 'en-IN' },
  { name: 'Karen', lang: 'en-AU' },
]

function voiceMatchesPreference(
  voice: SpeechSynthesisVoice,
  preference: { name: string; lang: string },
): boolean {
  const name = voice.name.toLowerCase()
  const lang = voice.lang.toLowerCase().replace('_', '-')
  const wantName = preference.name.toLowerCase()
  const wantLang = preference.lang.toLowerCase()
  const nameHit = name === wantName || name.includes(wantName)
  const langHit = lang === wantLang || lang.startsWith(wantLang)
  return nameHit && langHit
}

export function findPreferredVoice(
  voices: SpeechSynthesisVoice[],
): SpeechSynthesisVoice | undefined {
  for (const preference of PREFERRED_TTS_VOICES) {
    const match = voices.find((v) => voiceMatchesPreference(v, preference))
    if (match) return match
  }
  return undefined
}
