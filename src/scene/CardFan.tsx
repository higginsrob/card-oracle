import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import type { OracleCard } from '../data/cards'
import { playFlip, playTap, unlockAudio } from '../audio/sounds'
import { createCardBackTexture } from '../textures/cardTextures'
import { CardMesh } from './CardMesh'
import type { Phase } from './types'

export type { Phase }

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
}: CardFanProps) {
  const backMap = useMemo(() => createCardBackTexture(), [])
  const scroll = useRef(focusIndex)
  const targetScroll = useRef(focusIndex)
  const phaseRef = useRef<Phase>(phase)
  const selectedIndexRef = useRef(selectedIndex)
  const focusIndexRef = useRef(focusIndex)
  const onFocusIndexChangeRef = useRef(onFocusIndexChange)
  const interactiveRef = useRef(interactive)
  const faceTowardViewerRef = useRef(faceTowardViewer)
  const revealRef = useRef(0)

  phaseRef.current = phase
  selectedIndexRef.current = selectedIndex
  focusIndexRef.current = focusIndex
  onFocusIndexChangeRef.current = onFocusIndexChange
  interactiveRef.current = interactive
  faceTowardViewerRef.current = faceTowardViewer

  const clampScroll = (v: number) => Math.max(0, Math.min(Math.max(deck.length - 1, 0), v))

  // New hand: snap scroll to the provided focus.
  useEffect(() => {
    const idx = clampScroll(focusIndex)
    scroll.current = idx
    targetScroll.current = idx
    revealRef.current = 0
  }, [deck])

  // External focus (hover / keyboard): ease toward the new index.
  useEffect(() => {
    targetScroll.current = clampScroll(focusIndex)
  }, [focusIndex, deck.length])

  useEffect(() => {
    if (phase === 'reveal') {
      revealRef.current = 0
      playFlip()
    } else {
      revealRef.current = 0
    }
  }, [phase, selectedIndex, selectedId])

  useFrame((_, dt) => {
    scroll.current += (targetScroll.current - scroll.current) * Math.min(1, dt * 12)
    if (phaseRef.current === 'reveal') {
      revealRef.current = Math.min(1, revealRef.current + dt * 1.4)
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
