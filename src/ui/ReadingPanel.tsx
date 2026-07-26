import { useEffect, useId, useMemo, useState } from 'react'
import type { OracleCard } from '../data/cards'
import {
  findPreferredVoice,
  isSpeechSynthesisAvailable,
  listSpeechVoices,
  pauseSpeaking,
  resumeSpeaking,
  speakCardReading,
  speakNext,
  speakPrevious,
  splitSentences,
  stopSpeaking,
  TTS_VOICE_STORAGE_KEY,
  type TtsStatus,
} from '../audio/speech'

type ReadingPanelProps = {
  card: OracleCard
  onDrawAgain: () => void
  onRandomCard?: () => void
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

export function ReadingPanel({
  card,
  onDrawAgain,
  onRandomCard,
  readOnly = false,
}: ReadingPanelProps) {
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
  const [ttsStatus, setTtsStatus] = useState<TtsStatus>('idle')
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const sentences = useMemo(
    () => splitSentences(card.interpretation),
    [card.interpretation],
  )

  const active = ttsStatus !== 'idle'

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
    setTtsStatus('idle')
    setActiveIndex(null)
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
    if (active) {
      stopSpeaking()
      setTtsStatus('idle')
      setActiveIndex(null)
    }
  }

  const startSpeaking = () => {
    const voice = voices.find((v) => v.voiceURI === voiceURI) ?? null
    speakCardReading(card.name, card.interpretation, voice, {
      onIndexChange: setActiveIndex,
      onStatusChange: setTtsStatus,
      onEnd: () => {
        setTtsStatus('idle')
        setActiveIndex(null)
      },
      onError: () => {
        setTtsStatus('idle')
        setActiveIndex(null)
      },
    })
  }

  const onSpeak = () => {
    startSpeaking()
  }

  const onPauseToggle = () => {
    if (ttsStatus === 'paused') resumeSpeaking()
    else if (ttsStatus === 'playing') pauseSpeaking()
  }

  const onStop = () => {
    stopSpeaking()
    setTtsStatus('idle')
    setActiveIndex(null)
  }

  const onPrev = () => {
    speakPrevious()
  }

  const onNext = () => {
    speakNext()
  }

  const handleDrawAgain = () => {
    stopSpeaking()
    setTtsStatus('idle')
    setActiveIndex(null)
    onDrawAgain()
  }

  const handleRandomCard = () => {
    stopSpeaking()
    setTtsStatus('idle')
    setActiveIndex(null)
    onRandomCard?.()
  }

  return (
    <aside className="reading-panel" aria-live="polite">
      <h2 className={activeIndex === 0 ? 'tts-active' : undefined}>{card.name}</h2>
      <div className="accent-rule" />
      <p className="reading-body">
        {sentences.map((sentence, i) => {
          const chunkIndex = i + 1
          return (
            <span
              key={`${card.id}-${i}`}
              className={`tts-sentence${activeIndex === chunkIndex ? ' tts-active' : ''}`}
            >
              {sentence}
              {i < sentences.length - 1 ? ' ' : ''}
            </span>
          )
        })}
      </p>
      <div className="reading-actions">
        {!readOnly ? (
          <>
            <button type="button" className="draw-again" onClick={handleDrawAgain}>
              Draw again
            </button>
            {onRandomCard ? (
              <button type="button" className="random-card-action" onClick={handleRandomCard}>
                Random
              </button>
            ) : null}
          </>
        ) : null}
        {ttsAvailable && (
          <>
            {!active ? (
              <button type="button" className="speak-card" onClick={onSpeak}>
                Speak
              </button>
            ) : (
              <div className="tts-transport" role="group" aria-label="Speech controls">
                <button
                  type="button"
                  className="tts-transport-btn"
                  onClick={onPrev}
                  aria-label="Previous sentence"
                  title="Previous"
                >
                  Prev
                </button>
                <button
                  type="button"
                  className="tts-transport-btn"
                  onClick={onPauseToggle}
                  aria-label={ttsStatus === 'paused' ? 'Resume speech' : 'Pause speech'}
                  aria-pressed={ttsStatus === 'paused'}
                  title={ttsStatus === 'paused' ? 'Resume' : 'Pause'}
                >
                  {ttsStatus === 'paused' ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  className="tts-transport-btn"
                  onClick={onStop}
                  aria-label="Stop speech"
                  title="Stop"
                >
                  Stop
                </button>
                <button
                  type="button"
                  className="tts-transport-btn"
                  onClick={onNext}
                  aria-label="Next sentence"
                  title="Next"
                >
                  Next
                </button>
              </div>
            )}
            <label className="voice-picker" htmlFor={voiceSelectId}>
              <span className="voice-picker-label">Voice</span>
              <select
                id={voiceSelectId}
                value={voiceURI}
                onChange={(e) => onVoiceChange(e.target.value)}
                disabled={active}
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
