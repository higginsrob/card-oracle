import type { GameKind } from '../data/loadDeck'
import { PackIcon } from './PackIcon'

type RandomVariant = Extract<GameKind, 'cards' | 'eightBall' | 'dice' | 'hands'>

type RandomCardButtonProps = {
  onClick: () => void
  disabled?: boolean
  variant?: RandomVariant
}

const LABELS: Record<RandomVariant, { label: string; aria: string; title: string }> = {
  cards: {
    label: 'Random',
    aria: 'Draw a random card from the full deck (R)',
    title: 'Random card (R)',
  },
  hands: {
    label: 'Random',
    aria: 'Pick a random gesture (R)',
    title: 'Random (R)',
  },
  eightBall: {
    label: 'Random',
    aria: 'Shake for a random answer (R)',
    title: 'Random shake (R)',
  },
  dice: {
    label: 'Random',
    aria: 'Roll the dice (R)',
    title: 'Random roll (R)',
  },
}

/** Top-right control that runs the same action as the Random command / R key. */
export function RandomCardButton({
  onClick,
  disabled,
  variant = 'cards',
}: RandomCardButtonProps) {
  const copy = LABELS[variant]

  return (
    <button
      type="button"
      className={`random-card-btn random-card-btn-${variant}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={copy.aria}
      title={copy.title}
    >
      <span className="random-card-btn-glyph" aria-hidden>
        <PackIcon kind={variant} />
      </span>
      <span className="random-card-btn-label">{copy.label}</span>
    </button>
  )
}
