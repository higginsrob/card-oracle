# Card Oracle

**Play:** [https://higginsrob.github.io/card-oracle/](https://higginsrob.github.io/card-oracle/)

A 3D tabletop of small chance games — oracle cards, an 8-ball, hand gestures, and dice — rendered in the browser with React Three Fiber.

Pick a pack from the corner menu, then play with pointer, keyboard, or the **Random** control.

## Modes

| Cards | 8 Ball |
| :---: | :---: |
| ![Oracle cards](docs/screenshots/cards.jpg) | ![8 Ball](docs/screenshots/eight-ball.jpg) |
| Fan a pack, pick a card, hear a reading. | Shake the orb for an answer. |
| [Play Sunshine Oracle](https://higginsrob.github.io/card-oracle/?deck=https://higginsrob.github.io/card-oracle/decks/sunshine-oracle.json) | [Play Mean 8 Ball](https://higginsrob.github.io/card-oracle/?deck=https://higginsrob.github.io/card-oracle/decks/mean-eight-ball.json) |

| Hands | Dice |
| :---: | :---: |
| ![Rock Paper Scissors](docs/screenshots/hands.jpg) | ![Dice](docs/screenshots/dice.jpg) |
| Throw a gesture on the table. | Roll 1–6 dice with configurable sides. |
| [Play Rock Paper Scissors](https://higginsrob.github.io/card-oracle/?deck=https://higginsrob.github.io/card-oracle/decks/rps.json) | [Play Dice](https://higginsrob.github.io/card-oracle/?deck=https://higginsrob.github.io/card-oracle/decks/dice.json) |

## Controls

| Action | Cards / Hands | 8 Ball | Dice |
| --- | --- | --- | --- |
| Choose | Hover or ← → | — | — |
| Play | Click or Enter | Hold/pull, then release | Click, Enter, or **Roll** |
| Random | **R** or Random button | Same | Same |
| Look around | Drag the sky | Drag the sky | Drag the sky |

## Make your own deck

Host a JSON file somewhere on the public web (GitHub raw, a static site, your own CDN — anything that serves `https`), then load it in the app:

1. Open [Card Oracle](https://higginsrob.github.io/card-oracle/)
2. Use the **Pack** menu → paste your deck URL, **or** open a link like:

```
https://higginsrob.github.io/card-oracle/?deck=https://example.com/my-deck.json
```

Optional: `?hideDefaultPacks=1` hides the built-in pack list (your custom URL still works).

### Deck shape

Every pack is one JSON object:

```json
{
  "id": "my-oracle",
  "name": "My Oracle",
  "rules": {
    "gameKind": "cards",
    "handSize": 12,
    "showReading": true
  },
  "cards": [
    {
      "id": "01",
      "name": "The Tiny Lamp",
      "faceKey": "tiny-lamp",
      "interpretation": "Trust the small light you already have. Practically: take one next step today."
    }
  ]
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | Stable pack id string |
| `name` | yes | Shown in the UI title / pack picker |
| `cards` | yes | Non-empty array of cards / answers |
| `rules.gameKind` | no | `cards` (default), `eightBall`, `hands`, or `dice` |
| `rules.handSize` | no | How many cards dealt into the fan (default `24`) |
| `rules.showReading` | no | Show the spoken reading panel after reveal (default `true`) |
| `rules.dice` | for dice | `{ "sides": [6] }` — 1–6 dice; each value is that die’s side count (2–100). All dice share the first side count. |

### Card fields

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | Unique within the pack |
| `name` | yes | Label on reveal / reading |
| `faceKey` | yes | Seed for the generated card face art (any non-empty string) |
| `interpretation` | no | Reading text (spoken when `showReading` is true) |
| `gesture` | for hands | One of: `thumbsUp`, `thumbsDown`, `soSo`, `rock`, `paper`, `scissors` |

### Mode tips

- **Cards / 8 Ball** — same card schema; set `gameKind` to `eightBall` for the orb presentation.
- **Hands** — every card needs a valid `gesture`.
- **Dice** — set `gameKind` to `dice` and include `rules.dice`. You still need at least one placeholder card object (id / name / faceKey).

Example eight-ball answer:

```json
{
  "id": "eb-01",
  "name": "It is certain",
  "faceKey": "eight-ball-certain",
  "interpretation": "Act as if the yes already landed."
}
```

Example hands pack card:

```json
{
  "id": "yes",
  "name": "Yes",
  "faceKey": "ynm-yes",
  "gesture": "thumbsUp",
  "interpretation": "Go for it."
}
```

CORS must allow the Card Oracle origin to `fetch` your JSON. If the pack fails to load, check that the URL is absolute `https` and that the host sends accessible CORS headers.
