/** Known pose keys used by the HandGesture scene. */
export type HandGesture =
  | 'thumbsUp'
  | 'thumbsDown'
  | 'soSo'
  | 'rock'
  | 'paper'
  | 'scissors'

const HAND_GESTURES: ReadonlySet<string> = new Set([
  'thumbsUp',
  'thumbsDown',
  'soSo',
  'rock',
  'paper',
  'scissors',
])

export function isHandGesture(value: unknown): value is HandGesture {
  return typeof value === 'string' && HAND_GESTURES.has(value)
}

/** Resolve gesture from explicit field or known card id / faceKey. */
export function resolveHandGesture(card: {
  id: string
  faceKey: string
  gesture?: HandGesture
}): HandGesture | null {
  if (card.gesture && isHandGesture(card.gesture)) return card.gesture

  const key = `${card.id} ${card.faceKey}`.toLowerCase()
  if (key.includes('thumbsup') || key.includes('ynm-yes') || /(^|[-_])yes($|[-_])/.test(key)) {
    return 'thumbsUp'
  }
  if (
    key.includes('thumbsdown') ||
    key.includes('ynm-no') ||
    /(^|[-_])no($|[-_])/.test(key)
  ) {
    return 'thumbsDown'
  }
  if (key.includes('soso') || key.includes('maybe') || key.includes('ynm-maybe')) {
    return 'soSo'
  }
  if (key.includes('rock')) return 'rock'
  if (key.includes('paper')) return 'paper'
  if (key.includes('scissors')) return 'scissors'
  return null
}
