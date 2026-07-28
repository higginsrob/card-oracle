import {
  clampDiceConfig,
  MAX_DICE,
  MAX_DIE_SIDES,
  MIN_DICE,
  MIN_DIE_SIDES,
  type DiceConfig,
} from '../data/loadDeck'
import { playTap, unlockAudio } from '../audio/sounds'

type DiceConfigBarProps = {
  config: DiceConfig
  phase: 'ready' | 'rolling' | 'result' | string
  values: number[] | null
  disabled?: boolean
  onChange: (config: DiceConfig) => void
  onRoll: () => void
}

function buildSides(count: number, sidesEach: number): number[] {
  const n = Math.min(MAX_DICE, Math.max(MIN_DICE, Math.floor(count)))
  return Array.from({ length: n }, () => sidesEach)
}

export function DiceConfigBar({
  config,
  phase,
  values,
  disabled,
  onChange,
  onRoll,
}: DiceConfigBarProps) {
  const rolling = phase === 'rolling'
  const canEdit = !disabled && !rolling
  const count = config.sides.length
  const sidesEach = config.sides[0] ?? 6

  const setCount = (nextCount: number) => {
    const n = Math.min(MAX_DICE, Math.max(MIN_DICE, Math.floor(nextCount)))
    if (n === count) return
    unlockAudio()
    playTap()
    onChange(clampDiceConfig({ sides: buildSides(n, sidesEach) }))
  }

  const setSidesEach = (nextSides: number) => {
    const s = Math.min(MAX_DIE_SIDES, Math.max(MIN_DIE_SIDES, Math.floor(nextSides)))
    if (s === sidesEach) return
    unlockAudio()
    playTap()
    onChange(clampDiceConfig({ sides: buildSides(count, s) }))
  }

  const sum = values?.reduce((a, b) => a + b, 0) ?? null

  return (
    <div className="dice-config-bar" role="region" aria-label="Dice controls">
      <div className="dice-config-sliders">
        <label className="dice-config-field">
          <span className="dice-config-field-label">
            {count === 1 ? '1 die' : `${count} dice`}
          </span>
          <input
            type="range"
            className="dice-config-range"
            min={MIN_DICE}
            max={MAX_DICE}
            step={1}
            value={count}
            disabled={!canEdit}
            aria-label="Number of dice"
            onChange={(e) => setCount(Number(e.target.value))}
          />
          <span className="dice-config-field-ticks" aria-hidden>
            <span>1</span>
            <span>6</span>
          </span>
        </label>

        <div className="dice-config-field dice-config-field-sides">
          <span className="dice-config-field-label">Sides</span>
          <div className="dice-config-die-row" role="group" aria-label="Sides for every die">
            <button
              type="button"
              className="dice-config-step"
              disabled={!canEdit || sidesEach <= MIN_DIE_SIDES}
              aria-label="Fewer sides"
              onClick={() => setSidesEach(sidesEach - 1)}
            >
              −
            </button>
            <span className="dice-config-sides" aria-live="polite">
              d{sidesEach}
            </span>
            <button
              type="button"
              className="dice-config-step"
              disabled={!canEdit || sidesEach >= MAX_DIE_SIDES}
              aria-label="More sides"
              onClick={() => setSidesEach(sidesEach + 1)}
            >
              +
            </button>
          </div>
        </div>
      </div>

      {values && values.length > 0 ? (
        <div className="dice-config-results" aria-live="polite">
          {values.map((v, i) => (
            <span key={i} className="dice-config-value">
              {v}
            </span>
          ))}
        </div>
      ) : null}

      <div className="dice-config-actions">
        <button
          type="button"
          className="dice-config-roll"
          disabled={disabled || rolling}
          onClick={() => {
            unlockAudio()
            playTap()
            onRoll()
          }}
        >
          {phase === 'result' ? 'Roll again' : rolling ? 'Rolling…' : 'Roll'}
        </button>
        {sum != null && phase === 'result' ? (
          <span className="dice-config-sum" aria-live="polite">
            Sum {sum}
          </span>
        ) : null}
      </div>
    </div>
  )
}
