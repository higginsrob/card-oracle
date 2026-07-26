import { publicAbsoluteUrl, publicUrl } from './publicUrl'

/** Built-in decks shipped under /public/decks/ */
export type BuiltinDeckMeta = {
  id: string
  name: string
  /** Path under public/ (no leading slash), e.g. decks/oracle.json */
  path: string
  cardCount: number
  blurb: string
}

export const BUILTIN_DECKS: BuiltinDeckMeta[] = [
  {
    id: 'oracle',
    name: 'Card Oracle',
    path: 'decks/oracle.json',
    cardCount: 78,
    blurb: '78 Hero-voiced fate cards · host + guide',
  },
  {
    id: 'eight-ball',
    name: '8 Ball',
    path: 'decks/eight-ball.json',
    cardCount: 20,
    blurb: 'Classic Magic 8-Ball answers · host + guide',
  },
  {
    id: 'sunshine-oracle',
    name: 'Sunshine Oracle',
    path: 'decks/sunshine-oracle.json',
    cardCount: 24,
    blurb: 'Ridiculously positive fortunes · always good news',
  },
  {
    id: 'yes-no-maybe',
    name: 'Yes No Maybe',
    path: 'decks/yes-no-maybe.json',
    cardCount: 3,
    blurb: 'Three-way verdict · shared table',
  },
  {
    id: 'rps',
    name: 'Rock Paper Scissors',
    path: 'decks/rps.json',
    cardCount: 3,
    blurb: 'Classic three-way showdown · multiplayer',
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
