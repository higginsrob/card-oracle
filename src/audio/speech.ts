/** Browser speechSynthesis helpers for the reading panel. */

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

type SpeakSession = {
  cancelled: boolean
  timers: number[]
}

let activeSession: SpeakSession | null = null

export function stopSpeaking(): void {
  if (activeSession) {
    activeSession.cancelled = true
    for (const id of activeSession.timers) window.clearTimeout(id)
    activeSession.timers = []
    activeSession = null
  }
  if (!isSpeechSynthesisAvailable()) return
  window.speechSynthesis.cancel()
}

/** Split interpretation into spoken sentences, keeping ending punctuation. */
export function splitSentences(text: string): string[] {
  const trimmed = text.trim()
  if (!trimmed) return []
  const parts = trimmed.match(/[^.!?]+[.!?]+(?:["'\u201d\u2019)\]]+)?|[^.!?]+$/g)
  if (!parts) return [trimmed]
  return parts.map((p) => p.trim()).filter(Boolean)
}

function wait(ms: number, session: SpeakSession): Promise<void> {
  return new Promise((resolve) => {
    if (session.cancelled) {
      resolve()
      return
    }
    const id = window.setTimeout(() => {
      session.timers = session.timers.filter((t) => t !== id)
      resolve()
    }, ms)
    session.timers.push(id)
  })
}

function speakUtterance(
  text: string,
  voice: SpeechSynthesisVoice | null,
  session: SpeakSession,
): Promise<'ended' | 'stopped'> {
  return new Promise((resolve) => {
    if (session.cancelled || !isSpeechSynthesisAvailable()) {
      resolve('stopped')
      return
    }

    const utterance = new SpeechSynthesisUtterance(text)
    if (voice) utterance.voice = voice
    utterance.rate = 1
    utterance.pitch = 1

    const finish = (result: 'ended' | 'stopped') => {
      utterance.onend = null
      utterance.onerror = null
      resolve(session.cancelled ? 'stopped' : result)
    }

    utterance.onend = () => finish('ended')
    utterance.onerror = () => finish('stopped')
    window.speechSynthesis.speak(utterance)
  })
}

const TITLE_PAUSE_MS = 2000
const SENTENCE_PAUSE_MS = 1000

/**
 * Speak card title, pause 2s, then each interpretation sentence with 1s between.
 */
export function speakCardReading(
  title: string,
  interpretation: string,
  voice: SpeechSynthesisVoice | null,
  handlers?: {
    onEnd?: () => void
    onError?: () => void
  },
): void {
  if (!isSpeechSynthesisAvailable()) {
    handlers?.onError?.()
    return
  }

  stopSpeaking()

  const session: SpeakSession = { cancelled: false, timers: [] }
  activeSession = session

  const chunks = [title.trim(), ...splitSentences(interpretation)].filter(Boolean)

  void (async () => {
    try {
      for (let i = 0; i < chunks.length; i++) {
        if (session.cancelled) return

        const result = await speakUtterance(chunks[i]!, voice, session)
        if (result !== 'ended' || session.cancelled) return

        if (i < chunks.length - 1) {
          const pauseMs = i === 0 ? TITLE_PAUSE_MS : SENTENCE_PAUSE_MS
          await wait(pauseMs, session)
          if (session.cancelled) return
        }
      }

      if (!session.cancelled && activeSession === session) {
        activeSession = null
        handlers?.onEnd?.()
      }
    } catch {
      if (!session.cancelled && activeSession === session) {
        activeSession = null
        handlers?.onError?.()
      }
    }
  })()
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

