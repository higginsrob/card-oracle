import { useEffect, useId, useState } from 'react'
import type { OracleCard } from '../data/cards'
import {
  findPreferredVoice,
  isSpeechSynthesisAvailable,
  listSpeechVoices,
  speakCardReading,
  stopSpeaking,
  TTS_VOICE_STORAGE_KEY,
} from '../audio/speech'

type ReadingPanelProps = {
  card: OracleCard
  onDrawAgain: () => void
  /** Guide guests can read/listen but cannot draw a new hand. */
  readOnly?: boolean
}

function useBrowserVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])

  useEffect(() => {
    if (!isSpeechSynthesisAvailable()) return

    const sync = () => setVoices(listSpeechVoices())
    sync()
    window.speechSynthesis.addEventListener('voiceschanged', sync)
    // Some browsers populate voices only after a short delay.
    const retry = window.setTimeout(sync, 300)
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', sync)
      window.clearTimeout(retry)
    }
  }, [])

  return voices
}

function pickDefaultVoiceUri(
  voices: SpeechSynthesisVoice[],
  preferredUri: string | null,
): string {
  if (preferredUri && voices.some((v) => v.voiceURI === preferredUri)) {
    return preferredUri
  }
  const preferred = findPreferredVoice(voices)
  if (preferred) return preferred.voiceURI
  const english =
    voices.find((v) => v.lang.toLowerCase().startsWith('en') && v.default) ??
    voices.find((v) => v.lang.toLowerCase().startsWith('en'))
  return (english ?? voices[0])?.voiceURI ?? ''
}

export function ReadingPanel({ card, onDrawAgain, readOnly = false }: ReadingPanelProps) {
  const voices = useBrowserVoices()
  const ttsAvailable = voices.length > 0
  const voiceSelectId = useId()
  const [voiceURI, setVoiceURI] = useState(() => {
    try {
      return localStorage.getItem(TTS_VOICE_STORAGE_KEY) ?? ''
    } catch {
      return ''
    }
  })
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    if (!voices.length) return
    setVoiceURI((current) => {
      const next = pickDefaultVoiceUri(voices, current || null)
      if (next !== current) {
        try {
          localStorage.setItem(TTS_VOICE_STORAGE_KEY, next)
        } catch {
          /* ignore quota / private mode */
        }
      }
      return next
    })
  }, [voices])

  useEffect(() => {
    stopSpeaking()
    setSpeaking(false)
    return () => {
      stopSpeaking()
    }
  }, [card.id])

  const onVoiceChange = (uri: string) => {
    setVoiceURI(uri)
    try {
      localStorage.setItem(TTS_VOICE_STORAGE_KEY, uri)
    } catch {
      /* ignore */
    }
    if (speaking) {
      stopSpeaking()
      setSpeaking(false)
    }
  }

  const onSpeakToggle = () => {
    if (speaking) {
      stopSpeaking()
      setSpeaking(false)
      return
    }
    const voice = voices.find((v) => v.voiceURI === voiceURI) ?? null
    setSpeaking(true)
    speakCardReading(card.name, card.interpretation, voice, {
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    })
  }

  const handleDrawAgain = () => {
    stopSpeaking()
    setSpeaking(false)
    onDrawAgain()
  }

  return (
    <aside className="reading-panel" aria-live="polite">
      <h2>{card.name}</h2>
      <div className="accent-rule" />
      <p>{card.interpretation}</p>
      <div className="reading-actions">
        {!readOnly ? (
          <button type="button" className="draw-again" onClick={handleDrawAgain}>
            Draw again
          </button>
        ) : null}
        {ttsAvailable && (
          <>
            <button
              type="button"
              className="speak-card"
              onClick={onSpeakToggle}
              aria-pressed={speaking}
            >
              {speaking ? 'Stop' : 'Speak'}
            </button>
            <label className="voice-picker" htmlFor={voiceSelectId}>
              <span className="voice-picker-label">Voice</span>
              <select
                id={voiceSelectId}
                value={voiceURI}
                onChange={(e) => onVoiceChange(e.target.value)}
                disabled={speaking}
              >
                {voices.map((voice) => (
                  <option key={voice.voiceURI} value={voice.voiceURI}>
                    {voice.name} ({voice.lang})
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
      </div>
    </aside>
  )
}
