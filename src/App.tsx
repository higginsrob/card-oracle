import { useCallback, useEffect, useMemo, useState } from 'react'
import { APP_NAME } from './config'
import { dealHand, type OracleCard } from './data/cards'
import { OracleScene } from './scene/OracleScene'
import type { Phase } from './scene/types'
import { ReadingPanel } from './ui/ReadingPanel'
import { playTap, unlockAudio } from './audio/sounds'

export default function App() {
  const [hand, setHand] = useState(() => dealHand())
  const [phase, setPhase] = useState<Phase>('fan')
  const [selected, setSelected] = useState<OracleCard | null>(null)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [scrubbing, setScrubbing] = useState(false)
  const [showReading, setShowReading] = useState(false)

  useEffect(() => {
    if (phase !== 'reveal' || !selected) {
      setShowReading(false)
      return
    }
    const id = window.setTimeout(() => setShowReading(true), 480)
    return () => window.clearTimeout(id)
  }, [phase, selected])

  const onSelect = useCallback((card: OracleCard, index: number) => {
    unlockAudio()
    setSelected(card)
    setSelectedIndex(index)
    setPhase('reveal')
  }, [])

  const onDrawAgain = useCallback(() => {
    unlockAudio()
    playTap()
    setShowReading(false)
    setSelected(null)
    setSelectedIndex(null)
    setPhase('fan')
    // New random hand dealt from the full 78-card deck
    setHand(dealHand())
  }, [])

  const hint = useMemo(() => {
    if (phase === 'reveal') return ''
    return 'Drag sky to look around · swipe cards · tap to reveal'
  }, [phase])

  return (
    <div className="app">
      <h1 className="brand">{APP_NAME}</h1>
      <div className="grain-overlay" aria-hidden />
      <div className="canvas-wrap">
        <OracleScene
          deck={hand}
          phase={phase}
          selectedIndex={selectedIndex}
          scrubbing={scrubbing}
          onScrubbingChange={setScrubbing}
          onSelect={onSelect}
        />
      </div>
      <p className={`hint${phase === 'reveal' ? ' hidden' : ''}`}>{hint}</p>
      {showReading && selected && (
        <ReadingPanel card={selected} onDrawAgain={onDrawAgain} />
      )}
    </div>
  )
}
