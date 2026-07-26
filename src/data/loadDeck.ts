import type { OracleCard } from './cards'
import { publicUrl } from './publicUrl'

/**
 * Who may interact with the shared card table over WebRTC.
 * - hostOnly: peers are guides (view-only), classic oracle
 * - shared: all connected players act on one shared table (same team)
 * - multiplayer: up to maxPlayers are active players (1–4)
 */
export type PlayMode = 'hostOnly' | 'shared' | 'multiplayer'

/** Per-deck play behavior — oracle readings vs. pick-only games, etc. */
export type DeckRules = {
  /** How many cards dealt into the fan (clamped to cards.length). */
  handSize: number
  /**
   * When true, show the interpretation / TTS panel after a card is revealed.
   * When false, only the revealed card face is shown (plus a light draw-again control).
   */
  showReading: boolean
  /** Max players on the WebRTC call including the host (1–4). */
  maxPlayers: number
  /** Participation model for connected peers. */
  playMode: PlayMode
}

export type CardDeck = {
  id: string
  name: string
  rules: DeckRules
  cards: OracleCard[]
  /** @deprecated Prefer rules.handSize — kept as a convenience alias. */
  handSize: number
}

export type LoadedDeck = {
  deck: CardDeck
  sourceUrl: string
}

export const DEFAULT_DECK_PATH = 'decks/oracle.json'

export const DEFAULT_DECK_RULES: DeckRules = {
  handSize: 24,
  showReading: true,
  maxPlayers: 2,
  playMode: 'hostOnly',
}

export function peersCanPlay(playMode: PlayMode): boolean {
  return playMode === 'shared' || playMode === 'multiplayer'
}

export class DeckLoadError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DeckLoadError'
  }
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function parseCard(raw: unknown, index: number): OracleCard {
  if (!raw || typeof raw !== 'object') {
    throw new DeckLoadError(`Card at index ${index} is not an object.`)
  }
  const card = raw as Record<string, unknown>
  if (
    !isNonEmptyString(card.id) ||
    !isNonEmptyString(card.name) ||
    !isNonEmptyString(card.faceKey)
  ) {
    throw new DeckLoadError(
      `Card at index ${index} needs non-empty id, name, and faceKey.`,
    )
  }
  const interpretation =
    typeof card.interpretation === 'string' ? card.interpretation : ''
  return {
    id: card.id,
    name: card.name,
    faceKey: card.faceKey,
    interpretation,
  }
}

function parsePositiveInt(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 1) return null
  return Math.floor(value)
}

function parsePlayMode(value: unknown): PlayMode | null {
  if (value === 'hostOnly' || value === 'shared' || value === 'multiplayer') {
    return value
  }
  return null
}

/** Merge `rules` with legacy top-level fields; fill defaults. */
export function parseDeckRules(data: Record<string, unknown>): DeckRules {
  const rulesRaw =
    data.rules && typeof data.rules === 'object'
      ? (data.rules as Record<string, unknown>)
      : {}

  const handFromRules = parsePositiveInt(rulesRaw.handSize)
  const handFromTop = parsePositiveInt(data.handSize)
  const handSize = handFromRules ?? handFromTop ?? DEFAULT_DECK_RULES.handSize

  let showReading = DEFAULT_DECK_RULES.showReading
  if (typeof rulesRaw.showReading === 'boolean') {
    showReading = rulesRaw.showReading
  } else if (typeof data.showReading === 'boolean') {
    showReading = data.showReading
  }

  const maxRaw = parsePositiveInt(rulesRaw.maxPlayers) ?? parsePositiveInt(data.maxPlayers)
  const maxPlayers = Math.min(4, Math.max(1, maxRaw ?? DEFAULT_DECK_RULES.maxPlayers))

  const playMode =
    parsePlayMode(rulesRaw.playMode) ??
    parsePlayMode(data.playMode) ??
    DEFAULT_DECK_RULES.playMode

  return { handSize, showReading, maxPlayers, playMode }
}

export function validateDeck(raw: unknown): CardDeck {
  if (!raw || typeof raw !== 'object') {
    throw new DeckLoadError('Deck JSON must be an object.')
  }
  const data = raw as Record<string, unknown>
  if (!isNonEmptyString(data.id)) {
    throw new DeckLoadError('Deck needs a non-empty "id" string.')
  }
  if (!isNonEmptyString(data.name)) {
    throw new DeckLoadError('Deck needs a non-empty "name" string.')
  }
  if (!Array.isArray(data.cards) || data.cards.length === 0) {
    throw new DeckLoadError('Deck needs a non-empty "cards" array.')
  }
  const cards = data.cards.map(parseCard)
  const rules = parseDeckRules(data)
  if (rules.handSize < 1) {
    throw new DeckLoadError('Deck rules.handSize must be a positive number.')
  }
  return {
    id: data.id,
    name: data.name,
    rules,
    cards,
    handSize: rules.handSize,
  }
}

/** Resolve which URL to fetch. Query `?deck=` must be absolute http(s). */
export function resolveDeckUrl(search = window.location.search): string {
  const raw = new URLSearchParams(search).get('deck')?.trim()
  if (!raw) return publicUrl(DEFAULT_DECK_PATH)

  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new DeckLoadError(
      'Invalid ?deck= value. Use a full http(s) URL, e.g. ?deck=https://example.com/deck.json',
    )
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new DeckLoadError('?deck= must use http or https.')
  }
  return url.toString()
}

/** Current ?deck= absolute URL, if any (for invite link preservation). */
export function readDeckParamFromUrl(search = window.location.search): string | null {
  const raw = new URLSearchParams(search).get('deck')?.trim()
  if (!raw) return null
  try {
    const url = new URL(raw)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return url.toString()
  } catch {
    return null
  }
}

export async function loadDeck(signal?: AbortSignal): Promise<LoadedDeck> {
  let sourceUrl: string
  try {
    sourceUrl = resolveDeckUrl()
  } catch (err) {
    if (err instanceof DeckLoadError) throw err
    throw new DeckLoadError('Could not resolve deck URL.')
  }

  let response: Response
  try {
    response = await fetch(sourceUrl, { signal })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new DeckLoadError(
      `Failed to fetch deck from ${sourceUrl}. If this is an external host, it must allow CORS (Access-Control-Allow-Origin).`,
    )
  }

  if (!response.ok) {
    throw new DeckLoadError(
      `Deck request failed (${response.status} ${response.statusText}) for ${sourceUrl}.`,
    )
  }

  let json: unknown
  try {
    json = await response.json()
  } catch {
    throw new DeckLoadError(`Deck at ${sourceUrl} is not valid JSON.`)
  }

  return { deck: validateDeck(json), sourceUrl }
}
