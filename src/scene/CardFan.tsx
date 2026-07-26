import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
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
  onSelect: (card: OracleCard, index: number) => void
  onScrubbingChange: (scrubbing: boolean) => void
}

export function CardFan({
  deck,
  phase,
  selectedIndex,
  onSelect,
  onScrubbingChange,
}: CardFanProps) {
  const backMap = useMemo(() => createCardBackTexture(), [])
  const scroll = useRef(deck.length / 2)
  const targetScroll = useRef(deck.length / 2)
  const phaseRef = useRef<Phase>(phase)
  const selectedIndexRef = useRef(selectedIndex)
  const revealRef = useRef(0)
  const drag = useRef({
    active: false,
    moved: false,
    startX: 0,
    startScroll: 0,
  })
  const { size, gl } = useThree()

  phaseRef.current = phase
  selectedIndexRef.current = selectedIndex

  useEffect(() => {
    scroll.current = Math.max(0, deck.length / 2 - 3)
    targetScroll.current = deck.length / 2
    revealRef.current = 0
  }, [deck])

  useEffect(() => {
    if (phase === 'reveal') {
      revealRef.current = 0
      playFlip()
    } else {
      revealRef.current = 0
    }
  }, [phase, selectedIndex])

  useFrame((_, dt) => {
    scroll.current += (targetScroll.current - scroll.current) * Math.min(1, dt * 12)
    if (phaseRef.current === 'reveal') {
      revealRef.current = Math.min(1, revealRef.current + dt * 1.4)
    }
  })

  const clampScroll = (v: number) => Math.max(0, Math.min(deck.length - 1, v))

  const beginScrub = (clientX: number) => {
    if (phaseRef.current !== 'fan') return
    unlockAudio()
    drag.current = {
      active: true,
      moved: false,
      startX: clientX,
      startScroll: targetScroll.current,
    }
    onScrubbingChange(true)
  }

  const moveScrub = (clientX: number) => {
    if (!drag.current.active || phaseRef.current !== 'fan') return
    const dx = clientX - drag.current.startX
    if (Math.abs(dx) > 6) drag.current.moved = true
    const cardsPerPixel = 18 / Math.max(size.width * 0.75, 1)
    targetScroll.current = clampScroll(drag.current.startScroll - dx * cardsPerPixel)
  }

  const endScrub = () => {
    if (!drag.current.active) return
    drag.current.active = false
    onScrubbingChange(false)
    targetScroll.current = clampScroll(Math.round(targetScroll.current))
  }

  useEffect(() => {
    const el = gl.domElement
    const onPointerMove = (e: PointerEvent) => moveScrub(e.clientX)
    const onPointerUp = () => endScrub()
    el.addEventListener('pointermove', onPointerMove)
    el.addEventListener('pointerup', onPointerUp)
    el.addEventListener('pointercancel', onPointerUp)
    return () => {
      el.removeEventListener('pointermove', onPointerMove)
      el.removeEventListener('pointerup', onPointerUp)
      el.removeEventListener('pointercancel', onPointerUp)
    }
  })

  const onCardPointerDown = (e: ThreeEvent<PointerEvent>, _index: number) => {
    e.stopPropagation()
    beginScrub(e.clientX)
  }

  const onCardClick = (
    e: ThreeEvent<MouseEvent>,
    card: OracleCard,
    index: number,
  ) => {
    e.stopPropagation()
    if (phaseRef.current !== 'fan') return
    if (drag.current.moved) return

    const dist = Math.abs(index - scroll.current)
    if (dist > 0.7) {
      targetScroll.current = clampScroll(index)
      playTap()
      return
    }
    playTap()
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
          deckLen={deck.length}
          onPointerDown={onCardPointerDown}
          onClick={onCardClick}
        />
      ))}
    </group>
  )
}
