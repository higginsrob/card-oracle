type RandomCardButtonProps = {
  onClick: () => void
  disabled?: boolean
}

/** Mini card-back control that draws a random card from the full deck. */
export function RandomCardButton({ onClick, disabled }: RandomCardButtonProps) {
  return (
    <button
      type="button"
      className="random-card-btn"
      onClick={onClick}
      disabled={disabled}
      aria-label="Draw a random card from the full deck"
      title="Random card"
    >
      <span className="random-card-btn-face" aria-hidden>
        <span className="random-card-btn-ring" />
        <span className="random-card-btn-diamond" />
      </span>
      <span className="random-card-btn-label">Random</span>
    </button>
  )
}
