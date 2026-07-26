import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { APP_NAME } from './config'
import {
  readJoinCodeFromUrl,
  useRtcRoom,
  type GameSnapshot,
} from './camera/useRtcRoom'
import { useWebcam } from './camera/useWebcam'
import { dealHand, pickRandomCard, type OracleCard } from './data/cards'
import {
  builtinDeckAbsoluteUrl,
  DEFAULT_BUILTIN_ID,
  type BuiltinDeckMeta,
} from './data/builtinDecks'
import {
  DeckLoadError,
  loadDeck,
  type CardDeck,
} from './data/loadDeck'
import { OracleScene } from './scene/OracleScene'
import type { Phase } from './scene/types'
import { CameraControl } from './ui/CameraControl'
import { DeckPackPicker } from './ui/DeckPackPicker'
import { MicControl } from './ui/MicControl'
import { ReadingPanel } from './ui/ReadingPanel'
import { RandomCardButton } from './ui/RandomCardButton'
import { RoomInvite } from './ui/RoomInvite'
import { SceneLoading } from './ui/SceneLoading'
import { SpeechConfirm } from './ui/SpeechConfirm'
import { playTap, unlockAudio } from './audio/sounds'
import { stopSpeaking } from './audio/speech'
import {
  abortListening,
  isSpeechRecognitionAvailable,
  startListening,
  stopListening,
} from './audio/stt'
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

type DeckStatus = 'loading' | 'ready' | 'error'

type TvSpeechBubble = {
  id: string
  text: string
  source: 'local' | 'remote'
}

const SPEECH_BUBBLE_MS = 8000

function newSpeechId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `speech-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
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
  const [micListening, setMicListening] = useState(false)
  const [micError, setMicError] = useState<string | null>(null)
  const [speechConfirmOpen, setSpeechConfirmOpen] = useState(false)
  const [speechConfirmText, setSpeechConfirmText] = useState('')
  const [tvSpeech, setTvSpeech] = useState<TvSpeechBubble | null>(null)
  const [sceneReady, setSceneReady] = useState(false)
  /** Keep the WebGL canvas alive across pack switches so night.json isn't re-parsed. */
  const [canvasBooted, setCanvasBooted] = useState(false)
  const nightReadyRef = useRef(false)
  const webcam = useWebcam()
  const rtc = useRtcRoom()
  const micAvailable = isSpeechRecognitionAvailable()
  const speechClearTimerRef = useRef<number | null>(null)

  const isGuide = rtc.isGuide
  const isGuest = rtc.role === 'guest'
  const canPlay =
    rtc.canInteract &&
    (deckStatus === 'ready' || (isGuest && Boolean(rtc.remoteGame)))

  const phaseRef = useRef(phase)
  const handRef = useRef(hand)
  const focusIndexRef = useRef(focusIndex)
  const onDrawAgainRef = useRef<() => void>(() => {})
  const canPlayRef = useRef(canPlay)
  const cardDeckRef = useRef<CardDeck | null>(null)
  /** Local table authority: solo (idle) or host. Guests send actions instead. */
  const isLocalAuthorityRef = useRef(true)
  const autoJoinAttempted = useRef(false)
  phaseRef.current = phase
  handRef.current = hand
  focusIndexRef.current = focusIndex
  canPlayRef.current = canPlay
  cardDeckRef.current = cardDeck
  isLocalAuthorityRef.current = rtc.role !== 'guest'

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

    void (async () => {
      try {
        const { deck, sourceUrl } = await loadDeck(ac.signal)
        if (ac.signal.aborted) return
        setCardDeck(deck)
        setDeckSourceUrl(sourceUrl)
        const next = dealHand(deck.handSize, deck.cards)
        setHand(next)
        setFocusIndex(Math.floor(next.length / 2))
        setPhase('fan')
        setSelected(null)
        setSelectedIndex(null)
        setShowReading(false)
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

  // Host → peers: mirror the shared table over the data channel.
  useEffect(() => {
    if (rtc.role !== 'host' || !cardDeck) return
    const snapshot: GameSnapshot = {
      v: 1,
      hand,
      phase,
      selectedIndex,
      selectedId: selected?.id ?? null,
      focusIndex,
      showReading: cardDeck.rules.showReading,
      playMode: cardDeck.rules.playMode,
      maxPlayers: cardDeck.rules.maxPlayers,
    }
    rtc.sendGameState(snapshot)
  }, [
    rtc.role,
    rtc.sendGameState,
    hand,
    phase,
    selectedIndex,
    selected,
    focusIndex,
    cardDeck,
  ])

  // Guest: apply host snapshots (view-only guide or co-player).
  useEffect(() => {
    if (!isGuest) return
    if (!rtc.remoteGame) {
      setHand([])
      setPhase('fan')
      setSelected(null)
      setSelectedIndex(null)
      setFocusIndex(0)
      return
    }
    const snap = rtc.remoteGame
    setHand(snap.hand)
    setPhase(snap.phase)
    setSelectedIndex(snap.selectedIndex)
    setFocusIndex(snap.focusIndex)
    const card =
      snap.selectedIndex != null
        ? (snap.hand[snap.selectedIndex] ??
          snap.hand.find((c) => c.id === snap.selectedId) ??
          null)
        : null
    setSelected(card)
  }, [isGuest, rtc.remoteGame])

  const readingEnabled = isGuest
    ? (rtc.remoteGame?.showReading ?? true)
    : Boolean(cardDeck?.rules.showReading)

  const hint = useMemo(() => {
    if (deckStatus === 'loading' || !sceneReady) return ''
    if (deckStatus === 'error') return ''
    if (phase === 'reveal' || phase === 'reshuffle') return ''
    if (isGuide) {
      if (!rtc.remoteGame) return 'Guide view · waiting for the host’s table…'
      return 'Guide view · drag sky to look · host chooses'
    }
    if (isGuest && canPlay) {
      return 'Player · hover or ← → to choose · click or Enter to reveal'
    }
    return 'Hover or ← → to choose · click or Enter to reveal · drag sky to look'
  }, [deckStatus, sceneReady, phase, isGuide, isGuest, canPlay, rtc.remoteGame])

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
    (deckStatus !== 'error' && (deckStatus === 'ready' || isGuest) && !sceneReady)

  const showCanvas =
    deckStatus !== 'error' &&
    (deckStatus === 'ready' || isGuest || (canvasBooted && deckStatus === 'loading'))

  useEffect(() => {
    if (phase !== 'reveal' || !selected) {
      setShowReading(false)
      return
    }
    if (!readingEnabled) {
      setShowReading(false)
      return
    }
    const id = window.setTimeout(() => setShowReading(true), 480)
    return () => window.clearTimeout(id)
  }, [phase, selected, readingEnabled])

  const showReadingPanel = showReading && selected && readingEnabled && phase === 'reveal'

  const showRevealDrawAgain =
    phase === 'reveal' &&
    selected &&
    !readingEnabled &&
    canPlay

  const applySelect = useCallback((card: OracleCard, index: number) => {
    unlockAudio()
    setSelected(card)
    setSelectedIndex(index)
    setFocusIndex(index)
    setPhase('reveal')
  }, [])

  const applyDealNewHand = useCallback(() => {
    const deck = cardDeckRef.current
    if (!deck) return
    setSelected(null)
    setSelectedIndex(null)
    setShowReading(false)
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
    if (phaseRef.current === 'reshuffle') return
    if (phaseRef.current === 'reveal') {
      // Reverse the reveal, then deal once the cards settle back into the fan.
      setPhase('reshuffle')
      return
    }
    applyDealNewHand()
  }, [applyDealNewHand])

  const onReshuffleComplete = useCallback(() => {
    if (!isLocalAuthorityRef.current) return
    if (phaseRef.current !== 'reshuffle') return
    applyDealNewHand()
  }, [applyDealNewHand])

  const applyRandomCard = useCallback(() => {
    const deck = cardDeckRef.current
    if (!deck) return
    if (phaseRef.current === 'reshuffle') return
    unlockAudio()
    playTap()
    stopSpeaking()
    setShowReading(false)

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
  }, [selected?.id, selectedIndex])

  const onSelect = useCallback(
    (card: OracleCard, index: number) => {
      if (!canPlayRef.current) return
      if (isLocalAuthorityRef.current) {
        applySelect(card, index)
        return
      }
      // Co-player guest: host is authority.
      unlockAudio()
      playTap()
      rtc.sendPlayAction({ kind: 'select', index, cardId: card.id })
    },
    [applySelect, rtc.sendPlayAction],
  )

  const onDrawAgain = useCallback(() => {
    if (!canPlayRef.current) return
    if (isLocalAuthorityRef.current) {
      applyDrawAgain()
      return
    }
    unlockAudio()
    playTap()
    rtc.sendPlayAction({ kind: 'drawAgain' })
  }, [applyDrawAgain, rtc.sendPlayAction])

  onDrawAgainRef.current = onDrawAgain

  const onRandomCard = useCallback(() => {
    if (!canPlayRef.current) return
    if (isLocalAuthorityRef.current) {
      applyRandomCard()
      return
    }
    unlockAudio()
    playTap()
    rtc.sendPlayAction({ kind: 'random' })
  }, [applyRandomCard, rtc.sendPlayAction])

  const onFocusIndexChange = useCallback(
    (index: number) => {
      if (!canPlayRef.current) return
      setFocusIndex(index)
      if (!isLocalAuthorityRef.current) {
        rtc.sendPlayAction({ kind: 'focus', index })
      }
    },
    [rtc.sendPlayAction],
  )

  // Host applies play actions from co-player peers.
  useEffect(() => {
    if (rtc.role !== 'host') {
      rtc.setPlayActionHandler(null)
      return
    }
    rtc.setPlayActionHandler((action) => {
      if (!canPlayRef.current) return
      if (action.kind === 'focus') {
        setFocusIndex(action.index)
        return
      }
      if (action.kind === 'select') {
        const card =
          handRef.current[action.index] ??
          handRef.current.find((c) => c.id === action.cardId)
        if (!card) return
        applySelect(card, action.index)
        return
      }
      if (action.kind === 'drawAgain') {
        applyDrawAgain()
        return
      }
      if (action.kind === 'random') {
        applyRandomCard()
      }
    })
    return () => rtc.setPlayActionHandler(null)
  }, [
    rtc.role,
    rtc.setPlayActionHandler,
    applySelect,
    applyDrawAgain,
    applyRandomCard,
  ])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!canPlayRef.current) return
      if (isTypingTarget(e.target)) return
      if (e.metaKey || e.ctrlKey || e.altKey) return

      if (
        (e.key === 'Escape' || e.key === 'Enter') &&
        phaseRef.current === 'reveal'
      ) {
        if (document.querySelector('.deck-pack-picker.open')) return
        if (document.querySelector('.speech-confirm')) return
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

  const onOpenCamera = useCallback(() => {
    unlockAudio()
    playTap()
    void webcam.start()
  }, [webcam.start])

  const onCloseCamera = useCallback(() => {
    unlockAudio()
    playTap()
    rtc.leave()
    webcam.stop()
  }, [webcam.stop, rtc.leave])

  const ensureStream = useCallback(async () => {
    if (webcam.stream) return webcam.stream
    return webcam.start()
  }, [webcam.stream, webcam.start])

  const onHost = useCallback(async () => {
    unlockAudio()
    playTap()
    const deck = cardDeckRef.current
    if (!deck) return
    const stream = await ensureStream()
    if (!stream) return
    await rtc.host(stream, {
      maxPlayers: deck.rules.maxPlayers,
      playMode: deck.rules.playMode,
    })
  }, [ensureStream, rtc.host])

  const onJoin = useCallback(
    async (code: string) => {
      unlockAudio()
      playTap()
      const stream = await ensureStream()
      if (!stream) return
      await rtc.join(code, stream)
    },
    [ensureStream, rtc.join],
  )

  const onLeaveRoom = useCallback(() => {
    unlockAudio()
    playTap()
    rtc.leave()
  }, [rtc.leave])

  const showTvSpeech = useCallback((bubble: TvSpeechBubble) => {
    if (speechClearTimerRef.current != null) {
      window.clearTimeout(speechClearTimerRef.current)
      speechClearTimerRef.current = null
    }
    setTvSpeech(bubble)
    speechClearTimerRef.current = window.setTimeout(() => {
      setTvSpeech((prev) => (prev?.id === bubble.id ? null : prev))
      speechClearTimerRef.current = null
    }, SPEECH_BUBBLE_MS)
  }, [])

  useEffect(() => {
    return () => {
      abortListening()
      if (speechClearTimerRef.current != null) {
        window.clearTimeout(speechClearTimerRef.current)
      }
    }
  }, [])

  // Mic / speech bubbles only apply during a live peer video call.
  useEffect(() => {
    const live = rtc.status === 'connected' && Boolean(rtc.remoteVideo)
    if (live) return
    abortListening()
    setMicListening(false)
    setMicError(null)
    setSpeechConfirmOpen(false)
    setSpeechConfirmText('')
  }, [rtc.status, rtc.remoteVideo])

  useEffect(() => {
    rtc.setSpeechHandler((speech) => {
      const text = speech.text.trim()
      if (!text) return
      showTvSpeech({ id: speech.id, text, source: 'remote' })
    })
    return () => rtc.setSpeechHandler(null)
  }, [rtc.setSpeechHandler, showTvSpeech])

  const openSpeechConfirm = useCallback((text: string) => {
    setMicListening(false)
    setSpeechConfirmText(text)
    setSpeechConfirmOpen(true)
  }, [])

  const onToggleMic = useCallback(() => {
    unlockAudio()
    playTap()
    setMicError(null)

    if (micListening) {
      stopListening()
      return
    }

    const started = startListening({
      onStatusChange: (status) => {
        setMicListening(status === 'listening')
      },
      onError: (message) => {
        setMicError(message)
        setMicListening(false)
      },
      onEnd: (finalText) => {
        setMicListening(false)
        const trimmed = finalText.trim()
        if (!trimmed) {
          setMicError('Didn’t catch that — try again.')
          return
        }
        openSpeechConfirm(trimmed)
      },
    })

    if (!started) {
      setMicError('Speech recognition is not available in this browser.')
    }
  }, [micListening, openSpeechConfirm])

  const onCancelSpeechConfirm = useCallback(() => {
    setSpeechConfirmOpen(false)
    setSpeechConfirmText('')
  }, [])

  const onSendSpeech = useCallback(
    (text: string) => {
      const trimmed = text.trim()
      if (!trimmed) return
      const id = newSpeechId()
      setSpeechConfirmOpen(false)
      setSpeechConfirmText('')
      // Peer’s facing TV shows our feed — they render the bubble from this message.
      rtc.sendSpeech({ id, text: trimmed })
    },
    [rtc.sendSpeech],
  )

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

  // Auto-join from ?join=CODE (camera permission required).
  useEffect(() => {
    if (autoJoinAttempted.current) return
    const code = readJoinCodeFromUrl()
    if (!code) return
    autoJoinAttempted.current = true

    let cancelled = false
    void (async () => {
      const stream = await webcam.start()
      if (cancelled || !stream) return
      await rtc.join(code, stream)
      const url = new URL(window.location.href)
      url.searchParams.delete('join')
      window.history.replaceState({}, '', url.pathname + url.search + url.hash)
    })()

    return () => {
      cancelled = true
    }
    // Intentionally once on mount for the join deep-link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const connected = rtc.status === 'connected' && Boolean(rtc.remoteVideo)
  const micVisible = micAvailable && connected
  const localVideo = webcam.active ? webcam.video : null
  const remoteVideo = connected ? rtc.remoteVideo : null

  // One wall TV facing this viewer: remote when linked, else local (solo).
  const facingVideo = webcam.active ? (connected ? remoteVideo : localVideo) : null
  const facingMirror = Boolean(facingVideo && facingVideo === localVideo)
  const frontVideo = isGuide ? null : facingVideo
  const oppositeVideo = isGuide ? facingVideo : null
  const frontMirror = facingMirror
  const oppositeMirror = facingMirror

  // During a call the facing TV shows the remote peer — only their bubbles appear here.
  const facingSpeechBubble =
    tvSpeech &&
    tvSpeech.source === 'remote' &&
    facingVideo === remoteVideo
      ? tvSpeech.text
      : null

  const brandName = cardDeck?.name ?? APP_NAME

  return (
    <div className={`app${isGuide ? ' app-guide' : ''}`}>
      <h1 className="brand">{brandName}</h1>
      {deckStatus === 'error' && !isGuide ? (
        <div className="deck-status" role="alert">
          <p className="deck-status-title">Could not load deck</p>
          <p className="deck-status-message">{deckError}</p>
          <button type="button" className="deck-status-retry" onClick={onRetryDeck}>
            Retry
          </button>
        </div>
      ) : null}
      {!isGuest ? (
        <DeckPackPicker
          deckName={cardDeck?.name ?? (deckStatus === 'loading' ? 'Loading…' : 'Pack')}
          sourceUrl={deckSourceUrl}
          cardCount={cardDeck?.cards.length ?? null}
          disabled={deckStatus === 'loading'}
          onSelectBuiltin={onSelectBuiltinPack}
          onSelectCustomUrl={onSelectCustomPackUrl}
        />
      ) : null}
      {canPlay && phase === 'fan' ? <RandomCardButton onClick={onRandomCard} /> : null}
      {isGuide ? (
        <p className="guide-badge" aria-live="polite">
          Guide view
        </p>
      ) : isGuest && canPlay ? (
        <p className="guide-badge" aria-live="polite">
          Player
        </p>
      ) : null}
      {webcam.available ? (
        <div className="camera-dock">
          <div className="camera-dock-row">
            <CameraControl
              active={webcam.active}
              video={webcam.video}
              error={webcam.error}
              onOpen={onOpenCamera}
              onClose={onCloseCamera}
            />
            <MicControl
              available={micVisible}
              listening={micListening}
              error={micError}
              onToggle={onToggleMic}
            />
          </div>
          <RoomInvite
            cameraActive={webcam.active}
            role={rtc.role}
            status={rtc.status}
            code={rtc.code}
            error={rtc.error}
            playMode={
              rtc.roomConfig?.playMode ??
              cardDeck?.rules.playMode ??
              'hostOnly'
            }
            maxPlayers={
              rtc.roomConfig?.maxPlayers ?? cardDeck?.rules.maxPlayers ?? 2
            }
            peerCount={rtc.peerCount}
            onHost={() => void onHost()}
            onJoin={(code) => void onJoin(code)}
            onLeave={onLeaveRoom}
          />
        </div>
      ) : null}
      <SpeechConfirm
        open={speechConfirmOpen}
        initialText={speechConfirmText}
        onCancel={onCancelSpeechConfirm}
        onSend={onSendSpeech}
      />
      <div className="grain-overlay" aria-hidden />
      <SceneLoading visible={showSceneLoading} />
      <div className="canvas-wrap">
        {showCanvas ? (
          <OracleScene
            deck={hand}
            phase={phase}
            selectedIndex={selectedIndex}
            selectedId={selected?.id ?? null}
            focusIndex={focusIndex}
            onFocusIndexChange={onFocusIndexChange}
            onSelect={onSelect}
            viewSide={isGuide ? 'guide' : 'chooser'}
            interactive={canPlay && phase === 'fan'}
            frontVideo={frontVideo}
            frontMirror={frontMirror}
            oppositeVideo={oppositeVideo}
            oppositeMirror={oppositeMirror}
            speechBubble={facingSpeechBubble}
            onReady={onSceneReady}
            onReshuffleComplete={onReshuffleComplete}
          />
        ) : null}
      </div>
      <p
        className={`hint${
          phase === 'reveal' ||
          phase === 'reshuffle' ||
          deckStatus === 'error' ||
          showSceneLoading
            ? ' hidden'
            : ''
        }`}
      >
        {hint}
      </p>
      {showReadingPanel && selected ? (
        <ReadingPanel
          card={selected}
          onDrawAgain={onDrawAgain}
          onRandomCard={canPlay ? onRandomCard : undefined}
          readOnly={isGuide}
        />
      ) : null}
      {showRevealDrawAgain ? (
        <div className="reveal-actions">
          <button type="button" className="draw-again" onClick={onDrawAgain}>
            Draw again
          </button>
          <button type="button" className="random-card-action" onClick={onRandomCard}>
            Random
          </button>
        </div>
      ) : null}
    </div>
  )
}
