import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import type { OracleCard } from '../data/cards'
import { playFlip, playTap, unlockAudio } from '../audio/sounds'
import { createCardBackTexture } from '../textures/cardTextures'
import { CardMesh } from './CardMesh'
import type { Phase } from './types'

export type { Phase }

const REVEAL_SPEED = 1.4

type CardFanProps = {
  deck: OracleCard[]
  phase: Phase
  selectedIndex: number | null
  selectedId?: string | null
  /** Centered / highlighted card in the fan (hover + keyboard). */
  focusIndex: number
  onFocusIndexChange: (index: number) => void
  onSelect: (card: OracleCard, index: number) => void
  /** When false, cards ignore hover/click (guide / guest view). */
  interactive?: boolean
  /**
   * When true (guide camera), the revealed card rotates so its face
   * points at this viewer instead of the chooser.
   */
  faceTowardViewer?: boolean
  /** Fired once the reverse-reveal (reshuffle) animation finishes. */
  onReshuffleComplete?: () => void
}

export function CardFan({
  deck,
  phase,
  selectedIndex,
  selectedId = null,
  focusIndex,
  onFocusIndexChange,
  onSelect,
  interactive = true,
  faceTowardViewer = false,
  onReshuffleComplete,
}: CardFanProps) {
  const backMap = useMemo(() => createCardBackTexture(), [])

  useEffect(() => {
    return () => {
      backMap.dispose()
      const image = backMap.image
      if (image instanceof HTMLCanvasElement) {
        image.width = 0
        image.height = 0
      }
    }
  }, [backMap])

  const scroll = useRef(focusIndex)
  const targetScroll = useRef(focusIndex)
  const phaseRef = useRef<Phase>(phase)
  const selectedIndexRef = useRef(selectedIndex)
  const focusIndexRef = useRef(focusIndex)
  const onFocusIndexChangeRef = useRef(onFocusIndexChange)
  const onReshuffleCompleteRef = useRef(onReshuffleComplete)
  const interactiveRef = useRef(interactive)
  const faceTowardViewerRef = useRef(faceTowardViewer)
  const revealRef = useRef(0)
  const reshuffleDoneRef = useRef(false)

  phaseRef.current = phase
  selectedIndexRef.current = selectedIndex
  focusIndexRef.current = focusIndex
  onFocusIndexChangeRef.current = onFocusIndexChange
  onReshuffleCompleteRef.current = onReshuffleComplete
  interactiveRef.current = interactive
  faceTowardViewerRef.current = faceTowardViewer

  const clampScroll = (v: number) => Math.max(0, Math.min(Math.max(deck.length - 1, 0), v))

  // New hand: snap scroll to the provided focus.
  useEffect(() => {
    const idx = clampScroll(focusIndex)
    scroll.current = idx
    targetScroll.current = idx
    if (phaseRef.current === 'fan') {
      revealRef.current = 0
    }
  }, [deck])

  // External focus (hover / keyboard): ease toward the new index.
  useEffect(() => {
    targetScroll.current = clampScroll(focusIndex)
  }, [focusIndex, deck.length])

  useEffect(() => {
    if (phase === 'reveal') {
      revealRef.current = 0
      reshuffleDoneRef.current = false
      playFlip()
      return
    }
    if (phase === 'reshuffle') {
      // Reverse from the current reveal pose (or fully open if already settled).
      if (revealRef.current < 0.2) revealRef.current = 1
      reshuffleDoneRef.current = false
      playFlip()
    }
  }, [phase, selectedIndex, selectedId])

  useFrame((_, dt) => {
    scroll.current += (targetScroll.current - scroll.current) * Math.min(1, dt * 12)
    const current = phaseRef.current
    if (current === 'reveal') {
      revealRef.current = Math.min(1, revealRef.current + dt * REVEAL_SPEED)
      return
    }
    if (current === 'reshuffle') {
      revealRef.current = Math.max(0, revealRef.current - dt * REVEAL_SPEED)
      if (revealRef.current <= 0.001 && !reshuffleDoneRef.current) {
        reshuffleDoneRef.current = true
        revealRef.current = 0
        onReshuffleCompleteRef.current?.()
      }
    }
  })

  const onCardPointerDown = (e: ThreeEvent<PointerEvent>) => {
    // Keep card clicks from starting a sky-drag orbit.
    e.stopPropagation()
    unlockAudio()
  }

  const onCardPointerOver = (e: ThreeEvent<PointerEvent>, index: number) => {
    if (!interactiveRef.current) return
    if (phaseRef.current !== 'fan') return
    if (index === focusIndexRef.current) return
    e.stopPropagation()
    onFocusIndexChangeRef.current(index)
  }

  const onCardClick = (
    e: ThreeEvent<MouseEvent>,
    card: OracleCard,
    index: number,
  ) => {
    e.stopPropagation()
    if (!interactiveRef.current) return
    if (phaseRef.current !== 'fan') return
    playTap()
    onFocusIndexChange(index)
    onSelect(card, index)
  }

  return (
    <group>
      {deck.map((card, index) => (
        <CardMesh
          key={`slot-${index}`}
          card={card}
          index={index}
          backMap={backMap}
          scrollRef={scroll}
          phaseRef={phaseRef}
          selectedIndexRef={selectedIndexRef}
          revealRef={revealRef}
          faceTowardViewerRef={faceTowardViewerRef}
          deckLen={deck.length}
          onPointerDown={onCardPointerDown}
          onPointerOver={onCardPointerOver}
          onClick={onCardClick}
        />
      ))}
    </group>
  )
}
