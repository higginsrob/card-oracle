/** Browser SpeechRecognition (STT) helpers for the mic → speech-bubble flow. */

export type SttStatus = 'idle' | 'listening' | 'unsupported' | 'error'

export type SttHandlers = {
  onInterim?: (text: string) => void
  onFinal?: (text: string) => void
  onStatusChange?: (status: SttStatus) => void
  onError?: (message: string) => void
  onEnd?: (finalText: string) => void
}

type SpeechRecognitionLike = {
  continuous: boolean
  interimResults: boolean
  lang: string
  maxAlternatives: number
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
}

type SpeechRecognitionEventLike = {
  resultIndex: number
  results: ArrayLike<{
    isFinal: boolean
    0: { transcript: string }
  }>
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

type SttSession = {
  recognition: SpeechRecognitionLike
  handlers: SttHandlers
  finalParts: string[]
  interim: string
  stopped: boolean
}

let activeSession: SttSession | null = null

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as Window & {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function isSpeechRecognitionAvailable(): boolean {
  return getSpeechRecognitionCtor() != null
}

function combinedText(session: SttSession): string {
  const finals = session.finalParts.join(' ').trim()
  const interim = session.interim.trim()
  if (finals && interim) return `${finals} ${interim}`.trim()
  return finals || interim
}

function setStatus(session: SttSession, status: SttStatus) {
  session.handlers.onStatusChange?.(status)
}

export function stopListening(): void {
  const session = activeSession
  if (!session) return
  session.stopped = true
  try {
    session.recognition.stop()
  } catch {
    try {
      session.recognition.abort()
    } catch {
      /* ignore */
    }
  }
}

export function abortListening(): void {
  const session = activeSession
  if (!session) return
  session.stopped = true
  session.finalParts = []
  session.interim = ''
  try {
    session.recognition.abort()
  } catch {
    /* ignore */
  }
  activeSession = null
  setStatus(session, 'idle')
}

/**
 * Start browser STT. Returns false if unsupported or already listening.
 * Calls onEnd with the best accumulated transcript when recognition ends.
 */
export function startListening(handlers: SttHandlers = {}): boolean {
  const Ctor = getSpeechRecognitionCtor()
  if (!Ctor) {
    handlers.onStatusChange?.('unsupported')
    handlers.onError?.('Speech recognition is not available in this browser.')
    return false
  }

  if (activeSession) {
    stopListening()
  }

  const recognition = new Ctor()
  recognition.continuous = true
  recognition.interimResults = true
  recognition.maxAlternatives = 1
  recognition.lang =
    typeof navigator !== 'undefined' && navigator.language
      ? navigator.language
      : 'en-US'

  const session: SttSession = {
    recognition,
    handlers,
    finalParts: [],
    interim: '',
    stopped: false,
  }
  activeSession = session
  setStatus(session, 'listening')

  recognition.onresult = (event) => {
    if (activeSession !== session) return
    let interim = ''
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i]
      if (!result) continue
      const piece = result[0]?.transcript ?? ''
      if (result.isFinal) {
        const trimmed = piece.trim()
        if (trimmed) session.finalParts.push(trimmed)
        session.interim = ''
        handlers.onFinal?.(combinedText(session))
      } else {
        interim += piece
      }
    }
    if (interim) {
      session.interim = interim
      handlers.onInterim?.(combinedText(session))
    }
  }

  recognition.onerror = (event) => {
    if (activeSession !== session) return
    // "aborted" / "no-speech" are normal end paths — still deliver whatever we have.
    if (event.error === 'aborted' || event.error === 'no-speech') return
    const message =
      event.error === 'not-allowed'
        ? 'Microphone permission denied for speech recognition.'
        : event.error === 'service-not-allowed'
          ? 'Speech recognition is blocked on this page.'
          : `Speech recognition error (${event.error}).`
    handlers.onError?.(message)
    setStatus(session, 'error')
  }

  recognition.onend = () => {
    if (activeSession !== session) return
    const text = combinedText(session)
    activeSession = null
    setStatus(session, 'idle')
    handlers.onEnd?.(text)
  }

  try {
    recognition.start()
    return true
  } catch {
    activeSession = null
    setStatus(session, 'error')
    handlers.onError?.('Could not start speech recognition.')
    return false
  }
}
