import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { APP_NAME } from './config'
import { dealHand, pickRandomCard, type OracleCard } from './data/cards'
import {
  builtinDeckAbsoluteUrl,
  DEFAULT_BUILTIN_ID,
  type BuiltinDeckMeta,
} from './data/builtinDecks'
import {
  clampDiceConfig,
  DeckLoadError,
  DEFAULT_DICE_CONFIG,
  loadDeck,
  type CardDeck,
  type DiceConfig,
  type GameKind,
} from './data/loadDeck'
import { OracleScene } from './scene/OracleScene'
import type { Phase } from './scene/types'
import { DeckPackPicker } from './ui/DeckPackPicker'
import { DiceConfigBar } from './ui/DiceConfigBar'
import { ReadingPanel } from './ui/ReadingPanel'
import { RandomCardButton } from './ui/RandomCardButton'
import { SceneLoading } from './ui/SceneLoading'
import { playTap, unlockAudio } from './audio/sounds'
import { stopSpeaking } from './audio/speech'
import {
  clearCardFaceCache,
  pruneCardFaceCache,
} from './textures/cardTextures'

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable ||
    Boolean(target.closest('select, input, textarea, [contenteditable="true"]'))
  )
}

function setDeckQueryParam(absoluteUrl: string | null) {
  const url = new URL(window.location.href)
  if (absoluteUrl) url.searchParams.set('deck', absoluteUrl)
  else url.searchParams.delete('deck')
  window.history.replaceState({}, '', url.pathname + url.search + url.hash)
}

/** `?hideDefaultPacks=1` / `true` / bare flag hides the pack picker. */
function readHideDefaultPacks(): boolean {
  const raw = new URLSearchParams(window.location.search).get('hideDefaultPacks')
  if (raw == null) return false
  const v = raw.trim().toLowerCase()
  return v === '' || v === '1' || v === 'true' || v === 'yes'
}

type DeckStatus = 'loading' | 'ready' | 'error'

const DICE_ROLL_MS = 1400

function initialPhaseForKind(kind: GameKind): Phase {
  if (kind === 'eightBall') return 'idle'
  if (kind === 'dice') return 'ready'
  return 'fan'
}

function rollDiceValues(config: DiceConfig, rng = Math.random): number[] {
  return config.sides.map((sides) => 1 + Math.floor(rng() * sides))
}

export default function App() {
  const [deckStatus, setDeckStatus] = useState<DeckStatus>('loading')
  const [deckError, setDeckError] = useState<string | null>(null)
  const [deckReloadKey, setDeckReloadKey] = useState(0)
  const [cardDeck, setCardDeck] = useState<CardDeck | null>(null)
  const [deckSourceUrl, setDeckSourceUrl] = useState<string | null>(null)

  const [hand, setHand] = useState<OracleCard[]>([])
  const [phase, setPhase] = useState<Phase>('fan')
  const [selected, setSelected] = useState<OracleCard | null>(null)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [focusIndex, setFocusIndex] = useState(0)
  const [showReading, setShowReading] = useState(false)
  const [diceConfig, setDiceConfig] = useState<DiceConfig>(DEFAULT_DICE_CONFIG)
  const [diceValues, setDiceValues] = useState<number[] | null>(null)
  const [diceRollKey, setDiceRollKey] = useState(0)
  const [eightBallShakeKey, setEightBallShakeKey] = useState(0)
  const [eightBallAutoAnswer, setEightBallAutoAnswer] = useState<OracleCard | null>(
    null,
  )
  const diceRollTimerRef = useRef<number | null>(null)
  const [sceneReady, setSceneReady] = useState(false)
  /** Keep the WebGL canvas alive across pack switches so night.json isn't re-parsed. */
  const [canvasBooted, setCanvasBooted] = useState(false)
  const nightReadyRef = useRef(false)
  const hideDefaultPacks = useMemo(() => readHideDefaultPacks(), [])

  const canPlay = deckStatus === 'ready'

  const phaseRef = useRef(phase)
  const handRef = useRef(hand)
  const focusIndexRef = useRef(focusIndex)
  const onDrawAgainRef = useRef<() => void>(() => {})
  const onRandomCardRef = useRef<() => void>(() => {})
  const onDiceRollRef = useRef<() => void>(() => {})
  const canPlayRef = useRef(canPlay)
  const cardDeckRef = useRef<CardDeck | null>(null)
  const diceConfigRef = useRef(diceConfig)
  const gameKindRef = useRef<GameKind>('cards')
  phaseRef.current = phase
  handRef.current = hand
  focusIndexRef.current = focusIndex
  canPlayRef.current = canPlay
  cardDeckRef.current = cardDeck
  diceConfigRef.current = diceConfig

  const gameKind: GameKind = cardDeck?.rules.gameKind ?? 'cards'
  gameKindRef.current = gameKind

  useEffect(() => {
    const ac = new AbortController()
    setDeckStatus('loading')
    setDeckError(null)
    setSceneReady(false)
    setHand([])
    setSelected(null)
    setSelectedIndex(null)
    setShowReading(false)
    setPhase('fan')
    setDiceValues(null)
    setDiceRollKey(0)
    setEightBallShakeKey(0)
    setEightBallAutoAnswer(null)
    if (diceRollTimerRef.current != null) {
      window.clearTimeout(diceRollTimerRef.current)
      diceRollTimerRef.current = null
    }

    void (async () => {
      try {
        const { deck, sourceUrl } = await loadDeck(ac.signal)
        if (ac.signal.aborted) return
        setCardDeck(deck)
        setDeckSourceUrl(sourceUrl)
        const kind = deck.rules.gameKind
        const next =
          kind === 'eightBall' || kind === 'dice'
            ? []
            : dealHand(deck.handSize, deck.cards)
        setHand(next)
        setFocusIndex(Math.floor(Math.max(next.length - 1, 0) / 2))
        setPhase(initialPhaseForKind(kind))
        setSelected(null)
        setSelectedIndex(null)
        setShowReading(false)
        setDiceConfig(
          clampDiceConfig(deck.rules.dice ?? DEFAULT_DICE_CONFIG),
        )
        setDiceValues(null)
        setDiceRollKey(0)
        setEightBallShakeKey(0)
        setEightBallAutoAnswer(null)
        setDeckStatus('ready')
        document.title = deck.name
      } catch (err) {
        if (ac.signal.aborted) return
        if (err instanceof DOMException && err.name === 'AbortError') return
        const message =
          err instanceof DeckLoadError
            ? err.message
            : err instanceof Error
              ? err.message
              : 'Failed to load deck.'
        setDeckError(message)
        setDeckStatus('error')
        setCardDeck(null)
        setDeckSourceUrl(null)
        setHand([])
        setSceneReady(false)
        document.title = APP_NAME
      }
    })()

    return () => ac.abort()
  }, [deckReloadKey])

  // After the previous hand unmounts, free cached face canvases/GPU textures.
  useEffect(() => {
    if (deckStatus !== 'loading') return
    clearCardFaceCache()
  }, [deckStatus])

  // Drop faces that are no longer in the fan (draw-again / random / new deal).
  useEffect(() => {
    if (deckStatus === 'loading') return
    pruneCardFaceCache(hand.map((card) => card.id))
  }, [hand, deckStatus])

  const readingEnabled = Boolean(cardDeck?.rules.showReading)

  const hint = useMemo(() => {
    if (deckStatus === 'loading' || !sceneReady) return ''
    if (deckStatus === 'error') return ''
    if (
      phase === 'reveal' ||
      phase === 'reshuffle' ||
      phase === 'rolling' ||
      phase === 'result' ||
      phase === 'shaking'
    ) {
      return ''
    }
    if (gameKind === 'eightBall') {
      return 'Hold or pull to shake · release to reveal · drag sky to look'
    }
    if (gameKind === 'dice') {
      return 'Click or Enter to roll · drag sky to look'
    }
    if (gameKind === 'hands') {
      return '← → to choose · click or Enter to throw · drag sky to look'
    }
    return 'Hover or ← → to choose · click or Enter to reveal · drag sky to look'
  }, [deckStatus, sceneReady, phase, gameKind])

  const onSceneReady = useCallback(() => {
    nightReadyRef.current = true
    setCanvasBooted(true)
    setSceneReady(true)
  }, [])

  // Pack switches keep the canvas mounted (night already loaded) — clear the
  // overlay once the new hand's textures have had a couple frames to upload.
  useEffect(() => {
    if (deckStatus !== 'ready' || sceneReady) return
    if (!nightReadyRef.current) return
    let frames = 0
    let raf = 0
    const tick = () => {
      frames += 1
      if (frames >= 12) {
        setSceneReady(true)
        return
      }
      raf = window.requestAnimationFrame(tick)
    }
    raf = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(raf)
  }, [deckStatus, hand, sceneReady])

  const showSceneLoading =
    deckStatus === 'loading' ||
    (deckStatus !== 'error' && deckStatus === 'ready' && !sceneReady)

  const showCanvas =
    deckStatus !== 'error' &&
    (deckStatus === 'ready' || (canvasBooted && deckStatus === 'loading'))

  useEffect(() => {
    if (phase !== 'reveal' || !selected) {
      setShowReading(false)
      return
    }
    // Hands use a short on-screen name banner instead of the reading panel.
    if (gameKind === 'hands' || !readingEnabled) {
      setShowReading(false)
      return
    }
    // Give 8-ball triangle + letters time to finish before the reading panel rises.
    const delay = gameKind === 'eightBall' ? 2200 : 480
    const id = window.setTimeout(() => setShowReading(true), delay)
    return () => window.clearTimeout(id)
  }, [phase, selected, readingEnabled, gameKind])

  // Hands: hold the thrown pose + name, then ease back to rest.
  useEffect(() => {
    if (gameKind !== 'hands' || phase !== 'reveal' || !selected) return
    const id = window.setTimeout(() => {
      if (phaseRef.current !== 'reveal') return
      if (cardDeckRef.current?.rules.gameKind !== 'hands') return
      setSelected(null)
      setSelectedIndex(null)
      setShowReading(false)
      setPhase('fan')
    }, 2000)
    return () => window.clearTimeout(id)
  }, [gameKind, phase, selected?.id])

  const showReadingPanel =
    showReading &&
    selected &&
    readingEnabled &&
    phase === 'reveal' &&
    (gameKind === 'cards' || gameKind === 'eightBall')

  const showRevealDrawAgain =
    phase === 'reveal' &&
    selected &&
    !readingEnabled &&
    canPlay &&
    (gameKind === 'cards' || gameKind === 'eightBall')

  const showHandRevealBanner =
    gameKind === 'hands' && phase === 'reveal' && Boolean(selected)

  const applySelect = useCallback((card: OracleCard, index: number) => {
    unlockAudio()
    setSelected(card)
    setSelectedIndex(index)
    setFocusIndex(index)
    setPhase('reveal')
  }, [])

  const applyShakeSettle = useCallback((card: OracleCard) => {
    unlockAudio()
    setHand([card])
    setSelected(card)
    setSelectedIndex(0)
    setPhase('reveal')
  }, [])

  const applyDealNewHand = useCallback(() => {
    const deck = cardDeckRef.current
    if (!deck) return
    setSelected(null)
    setSelectedIndex(null)
    setShowReading(false)
    const kind = deck.rules.gameKind
    if (kind === 'eightBall') {
      setHand([])
      setPhase('idle')
      return
    }
    if (kind === 'dice') {
      setHand([])
      setDiceValues(null)
      setPhase('ready')
      return
    }
    const next = dealHand(deck.handSize, deck.cards)
    setHand(next)
    setFocusIndex(Math.floor(next.length / 2))
    setPhase('fan')
  }, [])

  const applyDrawAgain = useCallback(() => {
    unlockAudio()
    playTap()
    stopSpeaking()
    setShowReading(false)
    const kind = cardDeckRef.current?.rules.gameKind ?? 'cards'
    if (phaseRef.current === 'reshuffle') return
    if (kind === 'eightBall') {
      setSelected(null)
      setSelectedIndex(null)
      setEightBallAutoAnswer(null)
      setPhase('idle')
      return
    }
    if (kind === 'dice') {
      setDiceValues(null)
      setPhase('ready')
      return
    }
    if (kind === 'hands') {
      setSelected(null)
      setSelectedIndex(null)
      setShowReading(false)
      setPhase('fan')
      return
    }
    if (phaseRef.current === 'reveal') {
      setPhase('reshuffle')
      return
    }
    applyDealNewHand()
  }, [applyDealNewHand])

  const applyDiceConfig = useCallback((config: DiceConfig) => {
    setDiceConfig(clampDiceConfig(config))
    if (phaseRef.current === 'result') {
      setDiceValues(null)
      setPhase('ready')
    }
  }, [])

  const applyDiceRoll = useCallback((values?: number[]) => {
    const config = diceConfigRef.current
    const next = values ?? rollDiceValues(config)
    if (diceRollTimerRef.current != null) {
      window.clearTimeout(diceRollTimerRef.current)
      diceRollTimerRef.current = null
    }
    unlockAudio()
    playTap()
    setDiceValues(next)
    setDiceRollKey((k) => k + 1)
    setPhase('rolling')
    diceRollTimerRef.current = window.setTimeout(() => {
      diceRollTimerRef.current = null
      if (phaseRef.current === 'rolling') setPhase('result')
    }, DICE_ROLL_MS)
  }, [])

  const onReshuffleComplete = useCallback(() => {
    if (phaseRef.current !== 'reshuffle') return
    applyDealNewHand()
  }, [applyDealNewHand])

  const applyRandomCard = useCallback(() => {
    const deck = cardDeckRef.current
    if (!deck) return
    if (
      phaseRef.current === 'reshuffle' ||
      phaseRef.current === 'rolling' ||
      phaseRef.current === 'shaking'
    ) {
      return
    }
    unlockAudio()
    playTap()
    stopSpeaking()
    setShowReading(false)

    const kind = deck.rules.gameKind
    if (kind === 'eightBall') {
      const card = pickRandomCard(deck.cards, Math.random, selected?.id)
      setSelected(null)
      setSelectedIndex(null)
      setShowReading(false)
      setPhase('shaking')
      setEightBallAutoAnswer(card)
      setEightBallShakeKey((k) => k + 1)
      return
    }
    if (kind === 'dice') {
      applyDiceRoll()
      return
    }

    if (kind === 'hands') {
      const cards = handRef.current
      if (cards.length === 0) return
      const len = cards.length
      const idx =
        selectedIndex != null && selectedIndex >= 0 && selectedIndex < len && len > 1
          ? (selectedIndex + 1 + Math.floor(Math.random() * (len - 1))) % len
          : Math.floor(Math.random() * len)
      const card = cards[idx]
      if (!card) return
      setSelected(card)
      setSelectedIndex(idx)
      setFocusIndex(idx)
      setPhase('reveal')
      return
    }

    const card = pickRandomCard(deck.cards, Math.random, selected?.id)
    const len = handRef.current.length
    const idx =
      len === 0
        ? 0
        : selectedIndex != null && selectedIndex >= 0 && selectedIndex < len
          ? (selectedIndex + 1 + Math.floor(Math.random() * Math.max(1, len - 1))) % len
          : Math.floor(Math.random() * len)

    setHand((prev) => {
      if (prev.length === 0) return [card]
      const next = [...prev]
      next[Math.min(idx, next.length - 1)] = card
      return next
    })
    setSelected(card)
    setSelectedIndex(idx)
    setFocusIndex(idx)
    setPhase('reveal')
  }, [selected?.id, selectedIndex, applyDiceRoll])

  const onSelect = useCallback(
    (card: OracleCard, index: number) => {
      if (!canPlayRef.current) return
      applySelect(card, index)
    },
    [applySelect],
  )

  const onShakeSettle = useCallback(
    (card: OracleCard) => {
      if (!canPlayRef.current) return
      applyShakeSettle(card)
    },
    [applyShakeSettle],
  )

  const onDiceConfigChange = useCallback(
    (config: DiceConfig) => {
      if (!canPlayRef.current) return
      applyDiceConfig(config)
    },
    [applyDiceConfig],
  )

  const onDiceRoll = useCallback(() => {
    if (!canPlayRef.current) return
    if (phaseRef.current === 'rolling') return
    applyDiceRoll()
  }, [applyDiceRoll])

  onDiceRollRef.current = onDiceRoll

  const onDrawAgain = useCallback(() => {
    if (!canPlayRef.current) return
    applyDrawAgain()
  }, [applyDrawAgain])

  onDrawAgainRef.current = onDrawAgain

  const onRandomCard = useCallback(() => {
    if (!canPlayRef.current) return
    applyRandomCard()
  }, [applyRandomCard])

  onRandomCardRef.current = onRandomCard

  const onFocusIndexChange = useCallback((index: number) => {
    if (!canPlayRef.current) return
    setFocusIndex(index)
  }, [])

  useEffect(() => {
    const canRunRandom = (kind: GameKind, currentPhase: Phase) => {
      if (kind === 'eightBall') {
        return currentPhase === 'idle' || currentPhase === 'reveal'
      }
      if (kind === 'dice') {
        return currentPhase !== 'rolling' && currentPhase !== 'shaking'
      }
      return currentPhase === 'fan' || currentPhase === 'reveal'
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (!canPlayRef.current) return
      if (isTypingTarget(e.target)) return
      if (e.metaKey || e.ctrlKey || e.altKey) return

      if (e.key === 'r' || e.key === 'R') {
        if (document.querySelector('.deck-pack-picker.open')) return
        if (!canRunRandom(gameKindRef.current, phaseRef.current)) return
        e.preventDefault()
        e.stopPropagation()
        onRandomCardRef.current()
        return
      }

      if (gameKindRef.current === 'dice' && e.key === 'Enter') {
        if (document.querySelector('.deck-pack-picker.open')) return
        if (
          e.target instanceof HTMLElement &&
          e.target.closest('button, a, [role="button"], select, input, textarea')
        ) {
          return
        }
        const dicePhase = phaseRef.current
        if (dicePhase !== 'ready' && dicePhase !== 'result') return
        e.preventDefault()
        e.stopPropagation()
        onDiceRollRef.current()
        return
      }

      if (
        (e.key === 'Escape' || e.key === 'Enter') &&
        (phaseRef.current === 'reveal' || phaseRef.current === 'result')
      ) {
        if (document.querySelector('.deck-pack-picker.open')) return
        if (
          e.key === 'Enter' &&
          e.target instanceof HTMLElement &&
          e.target.closest('button, a, [role="button"], select, input, textarea')
        ) {
          return
        }
        e.preventDefault()
        e.stopPropagation()
        onDrawAgainRef.current()
        return
      }

      if (phaseRef.current !== 'fan') return

      const cards = handRef.current
      if (cards.length === 0) return

      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        e.stopPropagation()
        unlockAudio()
        const delta = e.key === 'ArrowLeft' ? -1 : 1
        const current = focusIndexRef.current
        const next = Math.max(0, Math.min(cards.length - 1, current + delta))
        if (next === current) return
        setFocusIndex(next)
        playTap()
        return
      }

      if (e.key === 'Enter') {
        if (
          e.target instanceof HTMLElement &&
          e.target.closest('button, a, [role="button"]')
        ) {
          return
        }
        e.preventDefault()
        e.stopPropagation()
        const index = Math.max(0, Math.min(cards.length - 1, focusIndexRef.current))
        const card = cards[index]
        if (!card) return
        unlockAudio()
        playTap()
        onSelect(card, index)
      }
    }

    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [onSelect])

  useEffect(() => {
    return () => {
      if (diceRollTimerRef.current != null) {
        window.clearTimeout(diceRollTimerRef.current)
      }
    }
  }, [])

  const onRetryDeck = useCallback(() => {
    setDeckReloadKey((k) => k + 1)
  }, [])

  const onSelectBuiltinPack = useCallback((deck: BuiltinDeckMeta) => {
    stopSpeaking()
    if (deck.id === DEFAULT_BUILTIN_ID) {
      setDeckQueryParam(null)
    } else {
      setDeckQueryParam(builtinDeckAbsoluteUrl(deck.path))
    }
    setDeckReloadKey((k) => k + 1)
  }, [])

  const onSelectCustomPackUrl = useCallback((url: string) => {
    stopSpeaking()
    setDeckQueryParam(url)
    setDeckReloadKey((k) => k + 1)
  }, [])

  const brandName = cardDeck?.name ?? APP_NAME

  return (
    <div className="app">
      <h1 className="brand">{brandName}</h1>
      {deckStatus === 'error' ? (
        <div className="deck-status" role="alert">
          <p className="deck-status-title">Could not load deck</p>
          <p className="deck-status-message">{deckError}</p>
          <button type="button" className="deck-status-retry" onClick={onRetryDeck}>
            Retry
          </button>
        </div>
      ) : null}
      {!hideDefaultPacks ? (
        <DeckPackPicker
          deckName={cardDeck?.name ?? (deckStatus === 'loading' ? 'Loading…' : 'Pack')}
          sourceUrl={deckSourceUrl}
          cardCount={cardDeck?.cards.length ?? null}
          gameKind={gameKind}
          disabled={deckStatus === 'loading'}
          onSelectBuiltin={onSelectBuiltinPack}
          onSelectCustomUrl={onSelectCustomPackUrl}
        />
      ) : null}
      {canPlay &&
      ((gameKind === 'cards' || gameKind === 'hands')
        ? phase === 'fan' || phase === 'reveal'
        : gameKind === 'eightBall'
          ? phase === 'idle' || phase === 'reveal'
          : gameKind === 'dice' && phase !== 'rolling') ? (
        <RandomCardButton
          variant={
            gameKind === 'eightBall' || gameKind === 'dice' || gameKind === 'hands'
              ? gameKind
              : 'cards'
          }
          onClick={onRandomCard}
        />
      ) : null}
      {canPlay && gameKind === 'dice' ? (
        <DiceConfigBar
          config={diceConfig}
          phase={phase}
          values={diceValues}
          disabled={!canPlay || phase === 'rolling'}
          onChange={onDiceConfigChange}
          onRoll={onDiceRoll}
        />
      ) : null}
      <div className="grain-overlay" aria-hidden />
      <SceneLoading visible={showSceneLoading} />
      <div className="canvas-wrap">
        {showCanvas ? (
          <OracleScene
            gameKind={gameKind}
            deck={hand}
            eightBallAnswers={cardDeck?.cards ?? hand}
            phase={phase}
            selectedIndex={selectedIndex}
            selectedId={selected?.id ?? null}
            selected={selected}
            focusIndex={focusIndex}
            onFocusIndexChange={onFocusIndexChange}
            onSelect={onSelect}
            onShakeSettle={onShakeSettle}
            diceConfig={diceConfig}
            diceValues={diceValues}
            diceRollKey={diceRollKey}
            onDiceRoll={onDiceRoll}
            eightBallShakeKey={eightBallShakeKey}
            eightBallAutoAnswer={eightBallAutoAnswer}
            interactive={
              canPlay &&
              (gameKind === 'eightBall'
                ? phase === 'idle'
                : gameKind === 'dice'
                  ? phase === 'ready' || phase === 'result'
                  : phase === 'fan')
            }
            onReady={onSceneReady}
            onReshuffleComplete={onReshuffleComplete}
          />
        ) : null}
      </div>
      <p
        className={`hint${
          phase === 'reveal' ||
          phase === 'reshuffle' ||
          phase === 'rolling' ||
          phase === 'result' ||
          phase === 'shaking' ||
          deckStatus === 'error' ||
          showSceneLoading
            ? ' hidden'
            : ''
        }`}
      >
        {hint}
      </p>
      {showHandRevealBanner && selected ? (
        <div className="hand-reveal-banner" key={selected.id} aria-live="polite">
          <span className="hand-reveal-banner-text">{selected.name}</span>
        </div>
      ) : null}
      {showReadingPanel && selected ? (
        <ReadingPanel
          card={selected}
          onDrawAgain={onDrawAgain}
          onRandomCard={canPlay ? onRandomCard : undefined}
        />
      ) : null}
      {showRevealDrawAgain ? (
        <div className="reveal-actions">
          <button type="button" className="draw-again" onClick={onDrawAgain}>
            {gameKind === 'eightBall' ? 'Ask again' : 'Draw again'}
          </button>
          <button type="button" className="random-card-action" onClick={onRandomCard}>
            Random
          </button>
        </div>
      ) : null}
    </div>
  )
}
