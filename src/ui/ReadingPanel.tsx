import type { OracleCard } from '../data/cards'

type ReadingPanelProps = {
  card: OracleCard
  onDrawAgain: () => void
}

export function ReadingPanel({ card, onDrawAgain }: ReadingPanelProps) {
  return (
    <aside className="reading-panel" aria-live="polite">
      <h2>{card.name}</h2>
      <div className="accent-rule" />
      <p>{card.interpretation}</p>
      <button type="button" className="draw-again" onClick={onDrawAgain}>
        Draw again
      </button>
    </aside>
  )
}
