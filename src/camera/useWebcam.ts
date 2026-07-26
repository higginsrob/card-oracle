import { useCallback, useEffect, useRef, useState } from 'react'

export type WebcamState = {
  available: boolean
  active: boolean
  error: string | null
  video: HTMLVideoElement | null
  stream: MediaStream | null
  start: () => Promise<MediaStream | null>
  stop: () => void
}

/**
 * Detects a usable camera, then owns getUserMedia + a shared <video>
 * for both the corner preview and the in-scene VideoTexture.
 */
export function useWebcam(): WebcamState {
  const [available, setAvailable] = useState(false)
  const [active, setActive] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [video, setVideo] = useState<HTMLVideoElement | null>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)

  const streamRef = useRef<MediaStream | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const sessionRef = useRef(0)

  useEffect(() => {
    let cancelled = false

    async function detect() {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) setAvailable(false)
        return
      }
      try {
        const devices = await navigator.mediaDevices.enumerateDevices()
        const hasVideo = devices.some((d) => d.kind === 'videoinput')
        // Before permission, some browsers omit devices — still treat API as available.
        if (!cancelled) setAvailable(hasVideo || devices.length === 0)
      } catch {
        if (!cancelled) setAvailable(true)
      }
    }

    void detect()

    const md = navigator.mediaDevices
    md?.addEventListener?.('devicechange', detect)
    return () => {
      cancelled = true
      md?.removeEventListener?.('devicechange', detect)
    }
  }, [])

  const stop = useCallback(() => {
    sessionRef.current += 1
    const current = streamRef.current
    if (current) {
      for (const track of current.getTracks()) track.stop()
      streamRef.current = null
    }
    const el = videoRef.current
    if (el) {
      el.srcObject = null
      videoRef.current = null
    }
    setStream(null)
    setVideo(null)
    setActive(false)
    setError(null)
  }, [])

  const start = useCallback(async (): Promise<MediaStream | null> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera is not supported in this browser.')
      return null
    }
    setError(null)

    // Release any existing capture before requesting a new one.
    stop()
    const session = sessionRef.current

    try {
      const media = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      })

      if (session !== sessionRef.current) {
        for (const track of media.getTracks()) track.stop()
        return null
      }

      const el = document.createElement('video')
      el.playsInline = true
      el.muted = true
      el.autoplay = true
      el.setAttribute('playsinline', '')
      el.srcObject = media

      streamRef.current = media
      videoRef.current = el
      setStream(media)
      setVideo(el)
      setActive(true)
      setAvailable(true)

      try {
        await el.play()
      } catch {
        // Autoplay can fail until a later gesture; stream is still live.
      }
      return media
    } catch (err) {
      if (session !== sessionRef.current) return null
      stop()
      if (err instanceof DOMException && (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError')) {
        setError('No camera was found.')
        return null
      }
      const message =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Camera permission was denied.'
          : err instanceof Error
            ? err.message
            : 'Could not open the camera.'
      setError(message)
      return null
    }
  }, [stop])

  useEffect(() => () => stop(), [stop])

  return { available, active, error, video, stream, start, stop }
}
