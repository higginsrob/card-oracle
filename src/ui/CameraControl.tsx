import { useEffect, useRef } from 'react'

type CameraControlProps = {
  active: boolean
  video: HTMLVideoElement | null
  error: string | null
  onOpen: () => void
  onClose: () => void
}

/** Bottom-left camera toggle: closed = icon button; open = square live preview. */
export function CameraControl({
  active,
  video,
  error,
  onOpen,
  onClose,
}: CameraControlProps) {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount || !video || !active) return

    video.className = 'camera-preview-video'
    video.setAttribute('aria-hidden', 'true')
    mount.appendChild(video)

    return () => {
      if (video.parentElement === mount) mount.removeChild(video)
    }
  }, [video, active])

  if (active) {
    return (
      <div className="camera-control camera-control-live" role="region" aria-label="Camera preview">
        <div className="camera-preview-frame">
          <div className="camera-preview-mount" ref={mountRef} />
          <button
            type="button"
            className="camera-close-btn"
            onClick={onClose}
            aria-label="Close camera"
            title="Close camera"
          >
            <span aria-hidden>×</span>
          </button>
        </div>
        {error ? <p className="camera-error">{error}</p> : null}
      </div>
    )
  }

  return (
    <div className="camera-control">
      <button
        type="button"
        className="camera-open-btn"
        onClick={onOpen}
        aria-label="Open camera"
        title="Open camera"
      >
        <span className="camera-open-icon" aria-hidden>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
            <rect
              x="3"
              y="6"
              width="13"
              height="12"
              rx="1.5"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <path
              d="M16 10.2 21 7.5v9l-5-2.7"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle cx="9.5" cy="12" r="2.1" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </span>
        <span className="camera-open-label">Camera</span>
      </button>
      {error ? <p className="camera-error">{error}</p> : null}
    </div>
  )
}
