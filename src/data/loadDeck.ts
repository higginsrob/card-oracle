import type { OracleCard } from './cards'
import { isHandGesture, resolveHandGesture, type HandGesture } from './gestures'
import { publicUrl } from './publicUrl'

/**
 * Legacy pack field (ignored for play). Kept so older deck JSON still loads.
 * - hostOnly / shared / multiplayer
 */
export type PlayMode = 'hostOnly' | 'shared' | 'multiplayer'

/** How the pack is presented in the scene. */
export type GameKind = 'cards' | 'eightBall' | 'dice' | 'hands'

export type DiceConfig = {
  /** 1–5 entries; each value is that die’s side count (≥2). */
  sides: number[]
}

/** Per-deck play behavior — oracle readings vs. pick-only games, etc. */
export type DeckRules = {
  /** How many cards dealt into the fan (clamped to cards.length). */
  handSize: number
  /**
   * When true, show the interpretation / TTS panel after a card is revealed.
   * When false, only the revealed card face is shown (plus a light draw-again control).
   */
  showReading: boolean
  /** Legacy max-players hint (ignored for play). */
  maxPlayers: number
  /** Legacy participation model (ignored for play). */
  playMode: PlayMode
  /** Presentation mode for the pack. */
  gameKind: GameKind
  /** Required when gameKind === 'dice'. */
  dice?: DiceConfig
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

export const DEFAULT_DICE_CONFIG: DiceConfig = {
  sides: [6],
}

export const DEFAULT_DECK_RULES: DeckRules = {
  handSize: 24,
  showReading: true,
  maxPlayers: 2,
  playMode: 'hostOnly',
  gameKind: 'cards',
}

/** Dice count range for the table. */
export const MIN_DICE = 1
export const MAX_DICE = 6
export const MIN_DIE_SIDES = 2
export const MAX_DIE_SIDES = 100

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
  const gesture: HandGesture | undefined = isHandGesture(card.gesture)
    ? card.gesture
    : undefined
  return {
    id: card.id,
    name: card.name,
    faceKey: card.faceKey,
    interpretation,
    ...(gesture ? { gesture } : {}),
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

function parseGameKind(value: unknown): GameKind | null {
  if (
    value === 'cards' ||
    value === 'eightBall' ||
    value === 'dice' ||
    value === 'hands'
  ) {
    return value
  }
  return null
}

export function clampDiceConfig(config: DiceConfig): DiceConfig {
  const raw = config.sides
    .slice(0, MAX_DICE)
    .map((n) => {
      const v = Math.floor(Number(n))
      if (!Number.isFinite(v)) return 6
      return Math.min(MAX_DIE_SIDES, Math.max(MIN_DIE_SIDES, v))
    })
  if (raw.length === 0) return { sides: [...DEFAULT_DICE_CONFIG.sides] }
  const count = Math.min(MAX_DICE, Math.max(MIN_DICE, raw.length))
  // All dice share one face count — take the first entry as the template.
  const sidesEach = raw[0] ?? 6
  return { sides: Array.from({ length: count }, () => sidesEach) }
}

function parseDiceConfig(raw: unknown): DiceConfig | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  if (!Array.isArray(data.sides) || data.sides.length === 0) return null
  const sides: number[] = []
  for (const entry of data.sides) {
    const n = parsePositiveInt(entry)
    if (n == null) return null
    sides.push(n)
  }
  return clampDiceConfig({ sides })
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

  const gameKind =
    parseGameKind(rulesRaw.gameKind) ??
    parseGameKind(data.gameKind) ??
    DEFAULT_DECK_RULES.gameKind

  const dice =
    parseDiceConfig(rulesRaw.dice) ??
    parseDiceConfig(data.dice) ??
    (gameKind === 'dice' ? DEFAULT_DICE_CONFIG : undefined)

  return {
    handSize,
    showReading,
    maxPlayers,
    playMode,
    gameKind,
    ...(dice ? { dice } : {}),
  }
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
  if (rules.gameKind === 'dice' && !rules.dice) {
    throw new DeckLoadError('Dice packs need rules.dice with a sides array.')
  }
  if (rules.gameKind === 'hands') {
    for (const card of cards) {
      if (!resolveHandGesture(card)) {
        throw new DeckLoadError(
          `Hands pack card "${card.id}" needs a valid gesture (thumbsUp, thumbsDown, soSo, rock, paper, scissors).`,
        )
      }
    }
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

/** Current ?deck= absolute URL, if any. */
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
