import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { APP_NAME } from './config'
import {
  readJoinCodeFromUrl,
  useRtcRoom,
  type GameSnapshot,
} from './camera/useRtcRoom'
import { useWebcam } from './camera/useWebcam'
import { dealHand, HAND_SIZE, pickRandomCard, type OracleCard } from './data/cards'
import { OracleScene } from './scene/OracleScene'
import type { Phase } from './scene/types'
import { CameraControl } from './ui/CameraControl'
import { ReadingPanel } from './ui/ReadingPanel'
import { RandomCardButton } from './ui/RandomCardButton'
import { RoomInvite } from './ui/RoomInvite'
import { playTap, unlockAudio } from './audio/sounds'
import { stopSpeaking } from './audio/speech'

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

export default function App() {
  const [hand, setHand] = useState(() => dealHand())
  const [phase, setPhase] = useState<Phase>('fan')
  const [selected, setSelected] = useState<OracleCard | null>(null)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [focusIndex, setFocusIndex] = useState(() => Math.floor(HAND_SIZE / 2))
  const [showReading, setShowReading] = useState(false)
  const webcam = useWebcam()
  const rtc = useRtcRoom()

  const isGuide = rtc.isGuide
  const canPlay = !isGuide

  const phaseRef = useRef(phase)
  const handRef = useRef(hand)
  const focusIndexRef = useRef(focusIndex)
  const onDrawAgainRef = useRef<() => void>(() => {})
  const canPlayRef = useRef(canPlay)
  const autoJoinAttempted = useRef(false)
  phaseRef.current = phase
  handRef.current = hand
  focusIndexRef.current = focusIndex
  canPlayRef.current = canPlay

  // Host → guest: mirror the chooser’s table over the data channel.
  useEffect(() => {
    if (rtc.role !== 'host') return
    const snapshot: GameSnapshot = {
      v: 1,
      hand,
      phase,
      selectedIndex,
      selectedId: selected?.id ?? null,
      focusIndex,
    }
    rtc.sendGameState(snapshot)
  }, [rtc.role, rtc.sendGameState, hand, phase, selectedIndex, selected, focusIndex])

  // Guest: apply host snapshots (view-only).
  useEffect(() => {
    if (!isGuide) return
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
  }, [isGuide, rtc.remoteGame])

  const hint = useMemo(() => {
    if (phase === 'reveal') return ''
    if (isGuide) {
      if (!rtc.remoteGame) return 'Guide view · waiting for the host’s table…'
      return 'Guide view · you see the backs · drag sky to look · host chooses'
    }
    return 'Hover or ← → to choose · click or Enter to reveal · drag sky to look'
  }, [phase, isGuide, rtc.remoteGame])

  useEffect(() => {
    if (phase !== 'reveal' || !selected) {
      setShowReading(false)
      return
    }
    const id = window.setTimeout(() => setShowReading(true), 480)
    return () => window.clearTimeout(id)
  }, [phase, selected])

  const onSelect = useCallback((card: OracleCard, index: number) => {
    if (!canPlayRef.current) return
    unlockAudio()
    setSelected(card)
    setSelectedIndex(index)
    setFocusIndex(index)
    setPhase('reveal')
  }, [])

  const onDrawAgain = useCallback(() => {
    if (!canPlayRef.current) return
    unlockAudio()
    playTap()
    stopSpeaking()
    setShowReading(false)
    setSelected(null)
    setSelectedIndex(null)
    const next = dealHand()
    setHand(next)
    setFocusIndex(Math.floor(next.length / 2))
    setPhase('fan')
  }, [])

  onDrawAgainRef.current = onDrawAgain

  const onRandomCard = useCallback(() => {
    if (!canPlayRef.current) return
    unlockAudio()
    playTap()
    stopSpeaking()
    setShowReading(false)

    const card = pickRandomCard(undefined, Math.random, selected?.id)
    const len = hand.length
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
  }, [hand.length, selected?.id, selectedIndex])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!canPlayRef.current) return
      if (isTypingTarget(e.target)) return
      if (e.metaKey || e.ctrlKey || e.altKey) return

      if (e.key === 'Escape' && phaseRef.current === 'reveal') {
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
    const stream = await ensureStream()
    if (!stream) return
    await rtc.host(stream)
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

  const onFocusIndexChange = useCallback((index: number) => {
    if (!canPlayRef.current) return
    setFocusIndex(index)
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
  const localVideo = webcam.active ? webcam.video : null
  const remoteVideo = connected ? rtc.remoteVideo : null

  // One wall TV facing this viewer: remote when linked, else local (solo).
  const facingVideo = webcam.active ? (connected ? remoteVideo : localVideo) : null
  const facingMirror = Boolean(facingVideo && facingVideo === localVideo)
  const frontVideo = isGuide ? null : facingVideo
  const oppositeVideo = isGuide ? facingVideo : null
  const frontMirror = facingMirror
  const oppositeMirror = facingMirror

  return (
    <div className={`app${isGuide ? ' app-guide' : ''}`}>
      <h1 className="brand">{APP_NAME}</h1>
      {canPlay ? <RandomCardButton onClick={onRandomCard} /> : null}
      {isGuide ? (
        <p className="guide-badge" aria-live="polite">
          Guide view
        </p>
      ) : null}
      {webcam.available ? (
        <div className="camera-dock">
          <CameraControl
            active={webcam.active}
            video={webcam.video}
            error={webcam.error}
            onOpen={onOpenCamera}
            onClose={onCloseCamera}
          />
          <RoomInvite
            cameraActive={webcam.active}
            role={rtc.role}
            status={rtc.status}
            code={rtc.code}
            error={rtc.error}
            onHost={() => void onHost()}
            onJoin={(code) => void onJoin(code)}
            onLeave={onLeaveRoom}
          />
        </div>
      ) : null}
      <div className="grain-overlay" aria-hidden />
      <div className="canvas-wrap">
        <OracleScene
          deck={hand}
          phase={phase}
          selectedIndex={selectedIndex}
          selectedId={selected?.id ?? null}
          focusIndex={focusIndex}
          onFocusIndexChange={onFocusIndexChange}
          onSelect={onSelect}
          viewSide={isGuide ? 'guide' : 'chooser'}
          interactive={canPlay}
          frontVideo={frontVideo}
          frontMirror={frontMirror}
          oppositeVideo={oppositeVideo}
          oppositeMirror={oppositeMirror}
        />
      </div>
      <p className={`hint${phase === 'reveal' ? ' hidden' : ''}`}>{hint}</p>
      {showReading && selected && (
        <ReadingPanel card={selected} onDrawAgain={onDrawAgain} readOnly={isGuide} />
      )}
    </div>
  )
}
