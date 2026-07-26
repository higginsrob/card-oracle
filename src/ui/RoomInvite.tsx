import { useEffect, useState, type FormEvent } from 'react'
import QRCode from 'qrcode'
import type { RtcRole, RtcStatus } from '../camera/useRtcRoom'
import { buildJoinUrl } from '../camera/useRtcRoom'
import { peersCanPlay, type PlayMode } from '../data/loadDeck'

type RoomInviteProps = {
  cameraActive: boolean
  role: RtcRole
  status: RtcStatus
  code: string | null
  error: string | null
  playMode: PlayMode
  maxPlayers: number
  peerCount: number
  onHost: () => void
  onJoin: (code: string) => void
  onLeave: () => void
}

function statusLabel(
  status: RtcStatus,
  role: RtcRole,
  playMode: PlayMode,
): string {
  const peerWord = peersCanPlay(playMode) ? 'player' : 'guide'
  switch (status) {
    case 'hosting':
      return 'Starting room…'
    case 'waiting':
      return `Waiting for ${peerWord}…`
    case 'joining':
      return 'Joining…'
    case 'connected':
      return role === 'host'
        ? `${peerWord[0]!.toUpperCase()}${peerWord.slice(1)} connected`
        : peersCanPlay(playMode)
          ? 'Connected as player'
          : 'Connected as guide'
    case 'error':
      return 'Connection issue'
    default:
      return ''
  }
}

function roomHint(role: RtcRole, playMode: PlayMode, maxPlayers: number): string {
  if (role === 'host') {
    if (playMode === 'hostOnly') {
      return `Guests join as guides (view-only). Up to ${maxPlayers} on the call.`
    }
    if (playMode === 'shared') {
      return `Shared table — all players can choose. Up to ${maxPlayers} players.`
    }
    return `Multiplayer — peers play too. Up to ${maxPlayers} players.`
  }
  if (role === 'guest') {
    if (peersCanPlay(playMode)) {
      return 'You’re a player — you can choose cards with the host.'
    }
    return 'You’re a guide — host chooses the cards.'
  }
  return ''
}

/** Invite panel: host short code + QR, or join by typed code. */
export function RoomInvite({
  cameraActive,
  role,
  status,
  code,
  error,
  playMode,
  maxPlayers,
  peerCount,
  onHost,
  onJoin,
  onLeave,
}: RoomInviteProps) {
  const [joinInput, setJoinInput] = useState('')
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [showJoinForm, setShowJoinForm] = useState(false)

  const inRoom = role !== 'idle' && status !== 'idle'
  const joinUrl = code ? buildJoinUrl(code) : null
  const seatsFilled = role === 'host' ? 1 + peerCount : peerCount > 0 ? 1 + peerCount : 1

  useEffect(() => {
    if (!joinUrl || role !== 'host') {
      setQrDataUrl(null)
      return
    }
    let cancelled = false
    void QRCode.toDataURL(joinUrl, {
      margin: 1,
      width: 180,
      color: { dark: '#1f1812', light: '#f7efe0' },
      errorCorrectionLevel: 'M',
    }).then((url) => {
      if (!cancelled) setQrDataUrl(url)
    })
    return () => {
      cancelled = true
    }
  }, [joinUrl, role])

  if (!cameraActive) return null

  const onCopy = async () => {
    if (!joinUrl) return
    try {
      await navigator.clipboard.writeText(joinUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  const submitJoin = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = joinInput.trim()
    if (!trimmed) return
    onJoin(trimmed)
  }

  return (
    <div className="room-invite" role="region" aria-label="WebRTC room">
      {!inRoom ? (
        <div className="room-invite-actions">
          <button type="button" className="room-invite-btn" onClick={onHost}>
            Invite
          </button>
          <button
            type="button"
            className="room-invite-btn room-invite-btn-ghost"
            onClick={() => setShowJoinForm((v) => !v)}
            aria-expanded={showJoinForm}
          >
            Join
          </button>
        </div>
      ) : null}

      {showJoinForm && !inRoom ? (
        <form className="room-join-form" onSubmit={submitJoin}>
          <label className="room-join-label" htmlFor="room-code-input">
            Room code
          </label>
          <div className="room-join-row">
            <input
              id="room-code-input"
              className="room-join-input"
              value={joinInput}
              onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
              maxLength={6}
              autoComplete="off"
              spellCheck={false}
              placeholder="A7KQ"
            />
            <button type="submit" className="room-invite-btn">
              Go
            </button>
          </div>
          <p className="room-invite-hint">Use the host’s LAN URL on phones — not localhost.</p>
        </form>
      ) : null}

      {inRoom ? (
        <div className="room-invite-panel">
          {role === 'host' && code ? (
            <>
              <p className="room-code" aria-label={`Room code ${code}`}>
                {code}
              </p>
              {qrDataUrl ? (
                <img className="room-qr" src={qrDataUrl} alt={`QR code to join room ${code}`} />
              ) : (
                <div className="room-qr room-qr-placeholder" aria-hidden />
              )}
              <div className="room-invite-panel-actions">
                <button type="button" className="room-invite-btn room-invite-btn-ghost" onClick={onCopy}>
                  {copied ? 'Copied' : 'Copy link'}
                </button>
                <button type="button" className="room-invite-btn" onClick={onLeave}>
                  Leave
                </button>
              </div>
            </>
          ) : (
            <div className="room-invite-panel-actions">
              <button type="button" className="room-invite-btn" onClick={onLeave}>
                Leave
              </button>
            </div>
          )}
          <p className="room-status">{statusLabel(status, role, playMode)}</p>
          {role === 'host' ? (
            <p className="room-invite-hint">
              Seats {Math.min(seatsFilled, maxPlayers)}/{maxPlayers}
            </p>
          ) : null}
          <p className="room-invite-hint">{roomHint(role, playMode, maxPlayers)}</p>
        </div>
      ) : null}

      {error ? <p className="camera-error">{error}</p> : null}
    </div>
  )
}
