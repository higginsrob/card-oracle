import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { playTap, unlockAudio } from '../audio/sounds'

type SpeechConfirmProps = {
  open: boolean
  initialText: string
  onCancel: () => void
  onSend: (text: string) => void
}

/** Edit/confirm dialog before a spoken line becomes a TV speech bubble. */
export function SpeechConfirm({
  open,
  initialText,
  onCancel,
  onSend,
}: SpeechConfirmProps) {
  const [text, setText] = useState(initialText)
  const panelId = useId()
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!open) return
    setText(initialText)
  }, [open, initialText])

  useEffect(() => {
    if (!open) return
    const id = window.setTimeout(() => {
      const el = textareaRef.current
      if (!el) return
      el.focus()
      el.setSelectionRange(el.value.length, el.value.length)
    }, 40)
    return () => window.clearTimeout(id)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      onCancel()
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [open, onCancel])

  if (!open) return null

  const trimmed = text.trim()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!trimmed) return
    unlockAudio()
    playTap()
    onSend(trimmed)
  }

  const cancel = () => {
    unlockAudio()
    playTap()
    onCancel()
  }

  return (
    <div className="speech-confirm-backdrop" role="presentation">
      <form
        className="speech-confirm"
        id={panelId}
        role="dialog"
        aria-modal="true"
        aria-label="Confirm speech"
        onSubmit={submit}
      >
        <p className="speech-confirm-title">Your message</p>
        <p className="speech-confirm-hint">
          Edit if needed, then send it as a speech bubble on your TV.
        </p>
        <label className="speech-confirm-label" htmlFor="speech-confirm-text">
          Spoken text
        </label>
        <textarea
          id="speech-confirm-text"
          ref={textareaRef}
          className="speech-confirm-textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder="What you said will appear here…"
        />
        <div className="speech-confirm-actions">
          <button
            type="button"
            className="speech-confirm-cancel"
            onClick={cancel}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="speech-confirm-send"
            disabled={!trimmed}
          >
            Send
          </button>
        </div>
      </form>
    </div>
  )
}
