/** Subtle full-scene busy indicator — non-blocking, fades in/out. */
export function SceneLoading({ visible }: { visible: boolean }) {
  return (
    <div
      className={`scene-loading${visible ? ' visible' : ''}`}
      role="status"
      aria-live="polite"
      aria-busy={visible}
      aria-hidden={!visible}
    >
      <div className="scene-loading-mark" aria-hidden>
        <span className="scene-loading-ring" />
        <span className="scene-loading-diamond" />
      </div>
      <p className="scene-loading-label">Dealing…</p>
    </div>
  )
}
