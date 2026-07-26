type MicControlProps = {
  available: boolean
  listening: boolean
  error: string | null
  onToggle: () => void
}

/** Bottom-left mic toggle beside the camera control. */
export function MicControl({
  available,
  listening,
  error,
  onToggle,
}: MicControlProps) {
  if (!available) return null

  return (
    <div className={`mic-control${listening ? ' mic-control-live' : ''}`}>
      <button
        type="button"
        className={`mic-open-btn${listening ? ' listening' : ''}`}
        onClick={onToggle}
        aria-label={listening ? 'Stop microphone' : 'Speak with microphone'}
        aria-pressed={listening}
        title={listening ? 'Stop' : 'Mic'}
      >
        <span className="mic-open-icon" aria-hidden>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
            <rect
              x="9"
              y="3.5"
              width="6"
              height="11"
              rx="3"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <path
              d="M6.5 11.5a5.5 5.5 0 0 0 11 0"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M12 17v3.2M9.2 20.2h5.6"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <span className="mic-open-label">{listening ? 'Stop' : 'Mic'}</span>
      </button>
      {error ? <p className="mic-error">{error}</p> : null}
    </div>
  )
}
