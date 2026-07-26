import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import {
  BUILTIN_DECKS,
  matchBuiltinDeck,
  type BuiltinDeckMeta,
} from '../data/builtinDecks'
import { playTap, unlockAudio } from '../audio/sounds'

type DeckPackPickerProps = {
  deckName: string
  sourceUrl: string | null
  cardCount: number | null
  disabled?: boolean
  onSelectBuiltin: (deck: BuiltinDeckMeta) => void
  onSelectCustomUrl: (url: string) => void
}

function PackStack({ layers = 3 }: { layers?: number }) {
  return (
    <span className="pack-stack" aria-hidden>
      {Array.from({ length: layers }, (_, i) => (
        <span key={i} className={`pack-stack-card pack-stack-card-${i}`} />
      ))}
      <span className="pack-stack-face">
        <span className="pack-stack-ring" />
        <span className="pack-stack-diamond" />
      </span>
    </span>
  )
}

/** Top-right control: current pack + popover of built-ins and custom URL. */
export function DeckPackPicker({
  deckName,
  sourceUrl,
  cardCount,
  disabled,
  onSelectBuiltin,
  onSelectCustomUrl,
}: DeckPackPickerProps) {
  const [open, setOpen] = useState(false)
  const [customUrl, setCustomUrl] = useState('')
  const [customError, setCustomError] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const activeBuiltin = sourceUrl ? matchBuiltinDeck(sourceUrl) : null

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        setOpen(false)
      }
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    if (sourceUrl && !matchBuiltinDeck(sourceUrl)) {
      setCustomUrl(sourceUrl)
    }
  }, [open, sourceUrl])

  const toggle = () => {
    if (disabled) return
    unlockAudio()
    playTap()
    setOpen((v) => !v)
    setCustomError(null)
  }

  const pickBuiltin = (deck: BuiltinDeckMeta) => {
    unlockAudio()
    playTap()
    onSelectBuiltin(deck)
    setOpen(false)
    setCustomError(null)
  }

  const submitCustom = (e: FormEvent) => {
    e.preventDefault()
    const raw = customUrl.trim()
    if (!raw) {
      setCustomError('Enter a full http(s) URL to a deck JSON file.')
      return
    }
    let url: URL
    try {
      url = new URL(raw)
    } catch {
      setCustomError('Invalid URL. Use https://example.com/deck.json')
      return
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      setCustomError('URL must start with http:// or https://')
      return
    }
    unlockAudio()
    playTap()
    setCustomError(null)
    onSelectCustomUrl(url.toString())
    setOpen(false)
  }

  const countLabel =
    cardCount != null ? `${cardCount} card${cardCount === 1 ? '' : 's'}` : '…'

  return (
    <div
      className={`deck-pack-picker${open ? ' open' : ''}`}
      ref={rootRef}
    >
      <button
        type="button"
        className="deck-pack-trigger"
        onClick={toggle}
        disabled={disabled}
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup="dialog"
        title="Choose card pack"
      >
        <PackStack />
        <span className="deck-pack-trigger-text">
          <span className="deck-pack-trigger-label">Pack</span>
          <span className="deck-pack-trigger-name">{deckName}</span>
          <span className="deck-pack-trigger-meta">{countLabel}</span>
        </span>
      </button>

      {open ? (
        <div
          className="deck-pack-panel"
          id={panelId}
          role="dialog"
          aria-label="Choose a card pack"
        >
          <p className="deck-pack-panel-title">Card packs</p>
          <ul className="deck-pack-list">
            {BUILTIN_DECKS.map((deck) => {
              const selected = activeBuiltin?.id === deck.id
              return (
                <li key={deck.id}>
                  <button
                    type="button"
                    className={`deck-pack-option${selected ? ' selected' : ''}`}
                    onClick={() => pickBuiltin(deck)}
                    aria-current={selected ? 'true' : undefined}
                  >
                    <PackStack layers={deck.cardCount >= 20 ? 4 : 3} />
                    <span className="deck-pack-option-text">
                      <span className="deck-pack-option-name">{deck.name}</span>
                      <span className="deck-pack-option-blurb">{deck.blurb}</span>
                      <span className="deck-pack-option-count">
                        {deck.cardCount} cards
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>

          <form className="deck-pack-custom" onSubmit={submitCustom}>
            <label className="deck-pack-custom-label" htmlFor="deck-custom-url">
              Custom deck URL
            </label>
            <div className="deck-pack-custom-row">
              <input
                id="deck-custom-url"
                className="deck-pack-custom-input"
                type="url"
                inputMode="url"
                placeholder="https://example.com/deck.json"
                value={customUrl}
                onChange={(e) => {
                  setCustomUrl(e.target.value)
                  setCustomError(null)
                }}
                autoComplete="off"
                spellCheck={false}
              />
              <button type="submit" className="deck-pack-custom-submit">
                Load
              </button>
            </div>
            {customError ? (
              <p className="deck-pack-custom-error" role="alert">
                {customError}
              </p>
            ) : (
              <p className="deck-pack-custom-hint">
                Host must allow CORS. Absolute http(s) only.
              </p>
            )}
            {sourceUrl && !activeBuiltin ? (
              <p className="deck-pack-custom-active">Using custom pack</p>
            ) : null}
          </form>
        </div>
      ) : null}
    </div>
  )
}
