import { useCallback, useEffect, useRef, useState } from 'react'
import { Peer, type DataConnection, type MediaConnection } from 'peerjs'
import type { OracleCard } from '../data/cards'
import {
  peersCanPlay,
  readDeckParamFromUrl,
  type PlayMode,
} from '../data/loadDeck'
import type { Phase } from '../scene/types'

export type RtcRole = 'idle' | 'host' | 'guest'
export type RtcStatus =
  | 'idle'
  | 'hosting'
  | 'joining'
  | 'waiting'
  | 'connected'
  | 'error'

export type RoomConfig = {
  maxPlayers: number
  playMode: PlayMode
}

/** Host → peers snapshot of the shared card table. */
export type GameSnapshot = {
  v: 1
  hand: OracleCard[]
  phase: Phase
  selectedIndex: number | null
  selectedId: string | null
  focusIndex: number
  /** Deck rule: show interpretation panel after reveal. */
  showReading: boolean
  playMode: PlayMode
  maxPlayers: number
}

/** Guest → host interaction when playMode allows peer play. */
export type PlayAction =
  | { kind: 'select'; index: number; cardId: string }
  | { kind: 'focus'; index: number }
  | { kind: 'drawAgain' }
  | { kind: 'random' }

/** Spoken line shown as a speech bubble on the speaker’s TV feed. */
export type SpeechMessage = {
  id: string
  text: string
}

type WireMessage =
  | { type: 'game'; snapshot: GameSnapshot }
  | { type: 'room'; config: RoomConfig; playerSlot: number }
  | { type: 'play'; action: PlayAction }
  | { type: 'speech'; speech: SpeechMessage }
  | { type: 'reject'; reason: string }
  | { type: 'ping' }

export type RtcRoomState = {
  role: RtcRole
  status: RtcStatus
  code: string | null
  remoteVideo: HTMLVideoElement | null
  error: string | null
  /** Connected peer count excluding this client (host: guests; guest: 0 or 1). */
  peerCount: number
  /** True while this client is a view-only guide (hostOnly guests). */
  isGuide: boolean
  /** True when this client may interact with cards. */
  canInteract: boolean
  /** Room rules from host (guests) or local deck (host). */
  roomConfig: RoomConfig | null
  /** Latest game snapshot received from the host (guest only). */
  remoteGame: GameSnapshot | null
  host: (localStream: MediaStream, config: RoomConfig) => Promise<void>
  join: (code: string, localStream: MediaStream) => Promise<void>
  leave: () => void
  /** Host: push current table state to all peers. */
  sendGameState: (snapshot: GameSnapshot) => void
  /** Guest: send a play action to the host. */
  sendPlayAction: (action: PlayAction) => void
  /** Host: handle inbound play actions from peers. */
  setPlayActionHandler: (handler: ((action: PlayAction) => void) | null) => void
  /** Send a speech bubble to the linked peer(s). */
  sendSpeech: (speech: SpeechMessage) => void
  /** Handle inbound speech from the remote peer. */
  setSpeechHandler: (handler: ((speech: SpeechMessage) => void) | null) => void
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
 * PeerJS room: host hub for media + data.
 * Guests are guides (hostOnly) or co-players (shared / multiplayer).
 */
export function useRtcRoom(): RtcRoomState {
  const [role, setRole] = useState<RtcRole>('idle')
  const [status, setStatus] = useState<RtcStatus>('idle')
  const [code, setCode] = useState<string | null>(null)
  const [remoteVideo, setRemoteVideo] = useState<HTMLVideoElement | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [remoteGame, setRemoteGame] = useState<GameSnapshot | null>(null)
  const [roomConfig, setRoomConfig] = useState<RoomConfig | null>(null)
  const [peerCount, setPeerCount] = useState(0)

  const peerRef = useRef<Peer | null>(null)
  const callRef = useRef<MediaConnection | null>(null)
  const dataConnsRef = useRef<Map<string, DataConnection>>(new Map())
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const sessionRef = useRef(0)
  const joinTimerRef = useRef<number | null>(null)
  const latestGameRef = useRef<GameSnapshot | null>(null)
  const roomConfigRef = useRef<RoomConfig | null>(null)
  const playActionHandlerRef = useRef<((action: PlayAction) => void) | null>(null)
  const speechHandlerRef = useRef<((speech: SpeechMessage) => void) | null>(null)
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

  const syncPeerCount = useCallback(() => {
    setPeerCount(dataConnsRef.current.size)
  }, [])

  const closeAllData = useCallback(() => {
    for (const conn of dataConnsRef.current.values()) {
      conn.close()
    }
    dataConnsRef.current.clear()
    setRemoteGame(null)
    setPeerCount(0)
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
    closeAllData()
    const peer = peerRef.current
    if (peer) {
      peer.destroy()
      peerRef.current = null
    }
    localStreamRef.current = null
    latestGameRef.current = null
    roomConfigRef.current = null
    clearRemote()
    setRole('idle')
    setStatus('idle')
    setCode(null)
    setError(null)
    setRoomConfig(null)
  }, [clearJoinTimer, clearRemote, closeAllData])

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

  const broadcast = useCallback((msg: WireMessage) => {
    for (const conn of dataConnsRef.current.values()) {
      if (conn.open) conn.send(msg)
    }
  }, [])

  const wireData = useCallback(
    (conn: DataConnection, session: number) => {
      const peerId = conn.peer

      conn.on('open', () => {
        if (session !== sessionRef.current) return

        if (roleRef.current === 'host') {
          const config = roomConfigRef.current
          if (!config) {
            conn.send({
              type: 'reject',
              reason: 'Host room is not ready.',
            } satisfies WireMessage)
            conn.close()
            return
          }
          // Host + existing peers; this connection not yet counted.
          const wouldBe = 1 + dataConnsRef.current.size + 1
          if (wouldBe > config.maxPlayers) {
            conn.send({
              type: 'reject',
              reason: `Room is full (${config.maxPlayers} players max).`,
            } satisfies WireMessage)
            conn.close()
            return
          }

          dataConnsRef.current.set(peerId, conn)
          syncPeerCount()
          const playerSlot = 1 + dataConnsRef.current.size
          conn.send({
            type: 'room',
            config,
            playerSlot,
          } satisfies WireMessage)
          if (latestGameRef.current) {
            conn.send({
              type: 'game',
              snapshot: latestGameRef.current,
            } satisfies WireMessage)
          }
          if (remoteVideoRef.current) markConnected()
          else setStatus('waiting')
          return
        }

        // Guest: single connection to host.
        dataConnsRef.current.clear()
        dataConnsRef.current.set(peerId, conn)
        syncPeerCount()
        if (remoteVideoRef.current) markConnected()
      })

      conn.on('data', (raw) => {
        if (session !== sessionRef.current) return
        if (!raw || typeof raw !== 'object') return
        const msg = raw as WireMessage

        if (msg.type === 'reject') {
          setError(msg.reason)
          setStatus('error')
          return
        }

        if (msg.type === 'room') {
          roomConfigRef.current = msg.config
          setRoomConfig(msg.config)
          return
        }

        if (msg.type === 'game' && msg.snapshot?.v === 1) {
          setRemoteGame(msg.snapshot)
          if (msg.snapshot.playMode) {
            const cfg = {
              playMode: msg.snapshot.playMode,
              maxPlayers: msg.snapshot.maxPlayers,
            }
            roomConfigRef.current = cfg
            setRoomConfig(cfg)
          }
          return
        }

        if (msg.type === 'play' && roleRef.current === 'host') {
          playActionHandlerRef.current?.(msg.action)
          return
        }

        if (msg.type === 'speech' && msg.speech?.text) {
          speechHandlerRef.current?.(msg.speech)
          // Host relays so all guests see each other's lines.
          if (roleRef.current === 'host') {
            for (const [id, other] of dataConnsRef.current) {
              if (id === peerId || !other.open) continue
              other.send({ type: 'speech', speech: msg.speech } satisfies WireMessage)
            }
          }
        }
      })

      conn.on('close', () => {
        if (session !== sessionRef.current) return
        dataConnsRef.current.delete(peerId)
        syncPeerCount()
        if (roleRef.current === 'guest') {
          setRemoteGame(null)
        }
      })

      conn.on('error', (err) => {
        if (session !== sessionRef.current) return
        setError(err.message || 'Data channel error.')
      })
    },
    [markConnected, syncPeerCount],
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
          setStatus((prev) =>
            prev === 'connected' || prev === 'waiting' ? 'waiting' : prev,
          )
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
          const config = roomConfigRef.current
          // One media slot for now (first peer’s camera on the TV).
          if (callRef.current && callRef.current.open && callRef.current !== incoming) {
            if (config && config.maxPlayers <= 2) {
              incoming.close()
              return
            }
            // Extra players: answer without replacing primary TV stream.
            const stream = localStreamRef.current
            if (!stream) {
              incoming.close()
              return
            }
            incoming.answer(stream)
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
    async (localStream: MediaStream, config: RoomConfig) => {
      leave()
      const session = sessionRef.current
      localStreamRef.current = localStream
      const clamped: RoomConfig = {
        playMode: config.playMode,
        maxPlayers: Math.min(4, Math.max(1, config.maxPlayers)),
      }
      roomConfigRef.current = clamped
      setRoomConfig(clamped)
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

  const sendGameState = useCallback(
    (snapshot: GameSnapshot) => {
      latestGameRef.current = snapshot
      broadcast({ type: 'game', snapshot })
    },
    [broadcast],
  )

  const sendPlayAction = useCallback((action: PlayAction) => {
    if (roleRef.current !== 'guest') return
    for (const conn of dataConnsRef.current.values()) {
      if (conn.open) conn.send({ type: 'play', action } satisfies WireMessage)
    }
  }, [])

  const setPlayActionHandler = useCallback(
    (handler: ((action: PlayAction) => void) | null) => {
      playActionHandlerRef.current = handler
    },
    [],
  )

  const sendSpeech = useCallback((speech: SpeechMessage) => {
    const text = speech.text.trim()
    if (!text) return
    const payload: SpeechMessage = { id: speech.id, text }
    broadcast({ type: 'speech', speech: payload })
  }, [broadcast])

  const setSpeechHandler = useCallback(
    (handler: ((speech: SpeechMessage) => void) | null) => {
      speechHandlerRef.current = handler
    },
    [],
  )

  useEffect(() => () => leave(), [leave])

  const effectiveMode: PlayMode =
    roomConfig?.playMode ?? remoteGame?.playMode ?? 'hostOnly'
  const isGuide = role === 'guest' && !peersCanPlay(effectiveMode)
  // Solo (idle) and host always play; guests only when the room mode allows it.
  const canInteract = role !== 'guest' || peersCanPlay(effectiveMode)

  return {
    role,
    status,
    code,
    remoteVideo,
    error,
    peerCount,
    isGuide,
    canInteract,
    roomConfig,
    remoteGame,
    host,
    join,
    leave,
    sendGameState,
    sendPlayAction,
    setPlayActionHandler,
    sendSpeech,
    setSpeechHandler,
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
  const deck = readDeckParamFromUrl()
  if (deck) url.searchParams.set('deck', deck)
  return url.toString()
}
