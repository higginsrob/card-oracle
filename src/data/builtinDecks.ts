import type { GameKind } from './loadDeck'
import { publicAbsoluteUrl, publicUrl } from './publicUrl'

/** Built-in decks shipped under /public/decks/ */
export type BuiltinDeckMeta = {
  id: string
  name: string
  /** Path under public/ (no leading slash), e.g. decks/oracle.json */
  path: string
  cardCount: number
  blurb: string
  gameKind: GameKind
}

export const BUILTIN_DECKS: BuiltinDeckMeta[] = [
  {
    id: 'oracle',
    name: 'Hero Oracle',
    path: 'decks/oracle.json',
    cardCount: 78,
    blurb: '78 Hero-voiced fate cards',
    gameKind: 'cards',
  },
  {
    id: 'sunshine-oracle',
    name: 'Sunshine Oracle',
    path: 'decks/sunshine-oracle.json',
    cardCount: 24,
    blurb: 'Ridiculously positive fortunes · always good news',
    gameKind: 'cards',
  },
  {
    id: 'eight-ball',
    name: '8 Ball',
    path: 'decks/eight-ball.json',
    cardCount: 20,
    blurb: 'Shake the orb · classic answers',
    gameKind: 'eightBall',
  },
  {
    id: 'mean-eight-ball',
    name: 'Mean 8 Ball',
    path: 'decks/mean-eight-ball.json',
    cardCount: 20,
    blurb: 'Shake the orb · jealous, bitchy, funny',
    gameKind: 'eightBall',
  },
  {
    id: 'yes-no-maybe',
    name: 'Yes No Maybe',
    path: 'decks/yes-no-maybe.json',
    cardCount: 3,
    blurb: 'Throw a gesture · yes, no, or maybe',
    gameKind: 'hands',
  },
  {
    id: 'rps',
    name: 'Rock Paper Scissors',
    path: 'decks/rps.json',
    cardCount: 3,
    blurb: 'Throw a gesture · rock, paper, or scissors',
    gameKind: 'hands',
  },
  {
    id: 'dice',
    name: 'Dice',
    path: 'decks/dice.json',
    cardCount: 0,
    blurb: 'Roll 1–6 dice · shared sides',
    gameKind: 'dice',
  },
  {
    id: 'lotto-match-5',
    name: 'Lotto Match 5',
    path: 'decks/lotto-match-5.json',
    cardCount: 0,
    blurb: 'Five d50s · pick your lucky five',
    gameKind: 'dice',
  },
]

export const DEFAULT_BUILTIN_ID = 'oracle'

/** Absolute URL for a built-in deck (includes Vite/GitHub Pages base path). */
export function builtinDeckAbsoluteUrl(path: string): string {
  return publicAbsoluteUrl(path)
}

/**
 * Which built-in (if any) matches the loaded source URL.
 * Default oracle with no ?deck= resolves via the site base path.
 */
export function matchBuiltinDeck(sourceUrl: string): BuiltinDeckMeta | null {
  try {
    const resolved = sourceUrl.startsWith('/')
      ? new URL(sourceUrl, window.location.origin)
      : new URL(sourceUrl)
    for (const deck of BUILTIN_DECKS) {
      const builtin = new URL(publicUrl(deck.path), window.location.href)
      if (
        resolved.origin === builtin.origin &&
        resolved.pathname === builtin.pathname
      ) {
        return deck
      }
    }
  } catch {
    return null
  }
  return null
}
