import type { GameKind } from '../data/loadDeck'

type PackIconProps = {
  kind?: GameKind | 'cards'
  /** Card-stack depth for card packs (ignored for eight-ball / dice / hands). */
  layers?: number
  className?: string
}

function CardStackIcon({ layers = 3 }: { layers?: number }) {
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

function EightBallIcon() {
  return (
    <span className="pack-eight-ball" aria-hidden>
      <span className="pack-eight-ball-shine" />
      <span className="pack-eight-ball-window">
        <span className="pack-eight-ball-num">8</span>
      </span>
    </span>
  )
}

function DiceIcon() {
  return (
    <span className="pack-dice" aria-hidden>
      <span className="pack-dice-face">
        <span className="pack-dice-pip pack-dice-pip-tl" />
        <span className="pack-dice-pip pack-dice-pip-tr" />
        <span className="pack-dice-pip pack-dice-pip-c" />
        <span className="pack-dice-pip pack-dice-pip-bl" />
        <span className="pack-dice-pip pack-dice-pip-br" />
      </span>
    </span>
  )
}

function HandIcon() {
  return (
    <span className="pack-hand" aria-hidden>
      <span className="pack-hand-palm">
        <span className="pack-hand-finger pack-hand-finger-1" />
        <span className="pack-hand-finger pack-hand-finger-2" />
        <span className="pack-hand-finger pack-hand-finger-3" />
        <span className="pack-hand-finger pack-hand-finger-4" />
        <span className="pack-hand-thumb" />
      </span>
    </span>
  )
}

/** Compact pack / mode glyph for picker rows and the Random control. */
export function PackIcon({ kind = 'cards', layers = 3, className }: PackIconProps) {
  const body =
    kind === 'eightBall' ? (
      <EightBallIcon />
    ) : kind === 'dice' ? (
      <DiceIcon />
    ) : kind === 'hands' ? (
      <HandIcon />
    ) : (
      <CardStackIcon layers={layers} />
    )

  return (
    <span className={['pack-icon-slot', className].filter(Boolean).join(' ')}>
      {body}
    </span>
  )
}
