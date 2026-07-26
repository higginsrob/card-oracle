import { useCallback, useEffect, useRef, useState } from 'react'
import { Peer, type DataConnection, type MediaConnection } from 'peerjs'
import type { OracleCard } from '../data/cards'
import type { Phase } from '../scene/types'

export type RtcRole = 'idle' | 'host' | 'guest'
export type RtcStatus =
  | 'idle'
  | 'hosting'
  | 'joining'
  | 'waiting'
  | 'connected'
  | 'error'

/** Host → guest snapshot of the chooser’s table. */
export type GameSnapshot = {
  v: 1
  hand: OracleCard[]
  phase: Phase
  selectedIndex: number | null
  selectedId: string | null
  focusIndex: number
}

type WireMessage =
  | { type: 'game'; snapshot: GameSnapshot }
  | { type: 'ping' }

export type RtcRoomState = {
  role: RtcRole
  status: RtcStatus
  code: string | null
  remoteVideo: HTMLVideoElement | null
  error: string | null
  /** True while this client is a connected guest (view-only guide). */
  isGuide: boolean
  /** Latest game snapshot received from the host (guest only). */
  remoteGame: GameSnapshot | null
  host: (localStream: MediaStream) => Promise<void>
  join: (code: string, localStream: MediaStream) => Promise<void>
  leave: () => void
  /** Host: push current table state to the guest. */
  sendGameState: (snapshot: GameSnapshot) => void
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function randomCode(length = 4): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  let out = ''
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[bytes[i]! % CODE_ALPHABET.length]
  }
  return out
}

function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
}

function createRemoteVideo(stream: MediaStream): HTMLVideoElement {
  const el = document.createElement('video')
  el.playsInline = true
  el.muted = true
  el.autoplay = true
  el.setAttribute('playsinline', '')
  el.srcObject = stream
  void el.play().catch(() => {})
  return el
}

/**
 * PeerJS room: media for the TVs + a reliable data channel so the host’s
 * card table mirrors to guide guests (view-only, opposite camera).
 */
export function useRtcRoom(): RtcRoomState {
  const [role, setRole] = useState<RtcRole>('idle')
  const [status, setStatus] = useState<RtcStatus>('idle')
  const [code, setCode] = useState<string | null>(null)
  const [remoteVideo, setRemoteVideo] = useState<HTMLVideoElement | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [remoteGame, setRemoteGame] = useState<GameSnapshot | null>(null)

  const peerRef = useRef<Peer | null>(null)
  const callRef = useRef<MediaConnection | null>(null)
  const dataRef = useRef<DataConnection | null>(null)
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const sessionRef = useRef(0)
  const joinTimerRef = useRef<number | null>(null)
  const latestGameRef = useRef<GameSnapshot | null>(null)
  const roleRef = useRef<RtcRole>('idle')
  roleRef.current = role

  const clearJoinTimer = useCallback(() => {
    if (joinTimerRef.current != null) {
      window.clearTimeout(joinTimerRef.current)
      joinTimerRef.current = null
    }
  }, [])

  const clearRemote = useCallback(() => {
    const el = remoteVideoRef.current
    if (el) {
      el.srcObject = null
      remoteVideoRef.current = null
    }
    setRemoteVideo(null)
  }, [])

  const closeData = useCallback(() => {
    const conn = dataRef.current
    if (conn) {
      conn.close()
      dataRef.current = null
    }
    setRemoteGame(null)
  }, [])

  const markConnected = useCallback(() => {
    setStatus('connected')
    setError(null)
  }, [])

  const leave = useCallback(() => {
    sessionRef.current += 1
    clearJoinTimer()
    const call = callRef.current
    if (call) {
      call.close()
      callRef.current = null
    }
    closeData()
    const peer = peerRef.current
    if (peer) {
      peer.destroy()
      peerRef.current = null
    }
    localStreamRef.current = null
    latestGameRef.current = null
    clearRemote()
    setRole('idle')
    setStatus('idle')
    setCode(null)
    setError(null)
  }, [clearJoinTimer, clearRemote, closeData])

  const attachRemoteStream = useCallback(
    (stream: MediaStream) => {
      clearJoinTimer()
      clearRemote()
      const el = createRemoteVideo(stream)
      remoteVideoRef.current = el
      setRemoteVideo(el)
      markConnected()
    },
    [clearJoinTimer, clearRemote, markConnected],
  )

  const wireData = useCallback(
    (conn: DataConnection, session: number) => {
      if (dataRef.current && dataRef.current !== conn) {
        dataRef.current.close()
      }
      dataRef.current = conn

      conn.on('open', () => {
        if (session !== sessionRef.current) return
        // Host pushes current table as soon as the guide links in.
        if (roleRef.current === 'host' && latestGameRef.current) {
          conn.send({ type: 'game', snapshot: latestGameRef.current } satisfies WireMessage)
        }
        if (remoteVideoRef.current) markConnected()
      })

      conn.on('data', (raw) => {
        if (session !== sessionRef.current) return
        if (!raw || typeof raw !== 'object') return
        const msg = raw as WireMessage
        if (msg.type === 'game' && msg.snapshot?.v === 1) {
          setRemoteGame(msg.snapshot)
        }
      })

      conn.on('close', () => {
        if (session !== sessionRef.current) return
        if (dataRef.current === conn) dataRef.current = null
        setRemoteGame(null)
      })

      conn.on('error', (err) => {
        if (session !== sessionRef.current) return
        setError(err.message || 'Data channel error.')
      })
    },
    [markConnected],
  )

  const wireCall = useCallback(
    (call: MediaConnection, session: number) => {
      callRef.current = call

      call.on('stream', (remote) => {
        if (session !== sessionRef.current) return
        attachRemoteStream(remote)
      })

      call.on('close', () => {
        if (session !== sessionRef.current) return
        clearRemote()
        if (peerRef.current && !peerRef.current.destroyed) {
          setStatus((prev) => (prev === 'connected' || prev === 'waiting' ? 'waiting' : prev))
        }
      })

      call.on('error', (err) => {
        if (session !== sessionRef.current) return
        setError(err.message || 'Call failed. NAT/firewall may be blocking WebRTC.')
        setStatus('error')
      })
    },
    [attachRemoteStream, clearRemote],
  )

  const openHostPeer = useCallback(
    (session: number, attempt: number): Promise<string> =>
      new Promise((resolve, reject) => {
        if (session !== sessionRef.current) {
          reject(new Error('cancelled'))
          return
        }

        const roomCode = randomCode(4)
        const peer = new Peer(roomCode, { debug: 0 })
        peerRef.current = peer
        let settled = false

        const settleReject = (message: string) => {
          if (settled) return
          settled = true
          peer.destroy()
          if (peerRef.current === peer) peerRef.current = null
          reject(new Error(message))
        }

        peer.on('open', (id) => {
          if (session !== sessionRef.current) {
            peer.destroy()
            return
          }
          if (settled) return
          settled = true
          resolve(id)
        })

        peer.on('connection', (conn) => {
          if (session !== sessionRef.current) {
            conn.close()
            return
          }
          wireData(conn, session)
        })

        peer.on('call', (incoming) => {
          if (session !== sessionRef.current) {
            incoming.close()
            return
          }
          if (callRef.current && callRef.current !== incoming) {
            callRef.current.close()
          }
          const stream = localStreamRef.current
          if (!stream) {
            incoming.close()
            return
          }
          incoming.answer(stream)
          wireCall(incoming, session)
        })

        peer.on('error', (err) => {
          if (session !== sessionRef.current) return
          const taken =
            err.type === 'unavailable-id' ||
            /is taken|unavailable/i.test(err.message ?? '')
          if (taken && attempt < 6) {
            peer.destroy()
            if (peerRef.current === peer) peerRef.current = null
            void openHostPeer(session, attempt + 1).then(resolve).catch(reject)
            return
          }
          settleReject(err.message || 'Could not host room.')
        })

        peer.on('disconnected', () => {
          if (session !== sessionRef.current) return
          if (!peer.destroyed) peer.reconnect()
        })
      }),
    [wireCall, wireData],
  )

  const host = useCallback(
    async (localStream: MediaStream) => {
      leave()
      const session = sessionRef.current
      localStreamRef.current = localStream
      setRole('host')
      setStatus('hosting')
      setError(null)

      try {
        const id = await openHostPeer(session, 0)
        if (session !== sessionRef.current) return
        setCode(id)
        setStatus('waiting')
      } catch (err) {
        if (session !== sessionRef.current) return
        if (err instanceof Error && err.message === 'cancelled') return
        leave()
        setStatus('error')
        setError(err instanceof Error ? err.message : 'Could not host room.')
      }
    },
    [leave, openHostPeer],
  )

  const join = useCallback(
    async (rawCode: string, localStream: MediaStream) => {
      const roomCode = normalizeCode(rawCode)
      if (roomCode.length < 4) {
        setError('Enter a valid 4-character room code.')
        setStatus('error')
        return
      }

      leave()
      const session = sessionRef.current
      localStreamRef.current = localStream
      setRole('guest')
      setStatus('joining')
      setCode(roomCode)
      setError(null)

      try {
        await new Promise<void>((resolve, reject) => {
          const peer = new Peer({ debug: 0 })
          peerRef.current = peer
          let settled = false

          peer.on('open', () => {
            if (session !== sessionRef.current) {
              peer.destroy()
              return
            }

            const conn = peer.connect(roomCode, { reliable: true })
            wireData(conn, session)

            const call = peer.call(roomCode, localStream)
            if (!call) {
              if (!settled) {
                settled = true
                reject(new Error('Could not start the call. Check the room code.'))
              }
              return
            }
            wireCall(call, session)
            clearJoinTimer()
            joinTimerRef.current = window.setTimeout(() => {
              if (session !== sessionRef.current) return
              if (remoteVideoRef.current) return
              setError('Connection timed out. Check the code and network.')
              setStatus('error')
            }, 20000)
            if (!settled) {
              settled = true
              resolve()
            }
          })

          peer.on('error', (err) => {
            if (session !== sessionRef.current) return
            const message =
              err.type === 'peer-unavailable'
                ? 'No host found for that code.'
                : err.message || 'Could not join room.'
            if (!settled) {
              settled = true
              reject(new Error(message))
            } else {
              setError(message)
              setStatus('error')
            }
          })
        })
      } catch (err) {
        if (session !== sessionRef.current) return
        leave()
        setStatus('error')
        setError(err instanceof Error ? err.message : 'Could not join room.')
      }
    },
    [clearJoinTimer, leave, wireCall, wireData],
  )

  const sendGameState = useCallback((snapshot: GameSnapshot) => {
    latestGameRef.current = snapshot
    const conn = dataRef.current
    if (!conn || !conn.open) return
    conn.send({ type: 'game', snapshot } satisfies WireMessage)
  }, [])

  useEffect(() => () => leave(), [leave])

  const isGuide = role === 'guest'

  return {
    role,
    status,
    code,
    remoteVideo,
    error,
    isGuide,
    remoteGame,
    host,
    join,
    leave,
    sendGameState,
  }
}

export function readJoinCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null
  const params = new URLSearchParams(window.location.search)
  const raw = params.get('join')
  if (!raw) return null
  const code = normalizeCode(raw)
  return code.length >= 4 ? code : null
}

export function buildJoinUrl(code: string): string {
  const url = new URL(window.location.href)
  url.searchParams.set('join', code)
  return url.toString()
}
