import type { HandGesture } from './gestures'

export type OracleCard = {
  id: string
  name: string
  /** Key used for procedural face art variation */
  faceKey: string
  interpretation: string
  /** Optional pose for gameKind === 'hands'. */
  gesture?: HandGesture
}

export function shuffleDeck<T>(items: T[], rng = Math.random): T[] {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

/**
 * Deal a random hand from the loaded deck.
 * `size` is clamped to the number of available cards.
 */
export function dealHand(
  size: number,
  source: OracleCard[],
  rng = Math.random,
): OracleCard[] {
  return shuffleDeck(source, rng).slice(0, Math.min(size, source.length))
}

/** Pick any card from the deck, ignoring the current hand shuffle. */
export function pickRandomCard(
  source: OracleCard[],
  rng = Math.random,
  excludeId?: string,
): OracleCard {
  const pool =
    excludeId && source.length > 1
      ? source.filter((card) => card.id !== excludeId)
      : source
  return pool[Math.floor(rng() * pool.length)]!
}
