import { Suspense, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import type { OracleCard } from '../data/cards'
import type { DiceConfig, GameKind } from '../data/loadDeck'
import { unlockAudio } from '../audio/sounds'
import { CardFan } from './CardFan'
import { DiceTable } from './DiceTable'
import { EightBall } from './EightBall'
import { HandTable } from './HandTable'
import { NightBackdrop } from './NightBackdrop'
import { SceneReadySignal } from './SceneReadySignal'
import { SceneViewControls } from './SceneViewControls'
import type { Phase } from './types'

type OracleSceneProps = {
  gameKind?: GameKind
  deck: OracleCard[]
  /** Full answer pool for eight-ball (entire pack). */
  eightBallAnswers?: OracleCard[]
  phase: Phase
  selectedIndex: number | null
  selectedId?: string | null
  selected?: OracleCard | null
  focusIndex: number
  onFocusIndexChange: (index: number) => void
  onSelect: (card: OracleCard, index: number) => void
  onShakeSettle?: (card: OracleCard) => void
  diceConfig?: DiceConfig | null
  diceValues?: number[] | null
  diceRollKey?: number
  onDiceRoll?: () => void
  /** Bump to play a scripted 8-ball shake for `eightBallAutoAnswer`. */
  eightBallShakeKey?: number
  eightBallAutoAnswer?: OracleCard | null
  /** When false, cards ignore pointer selection. */
  interactive?: boolean
  /** Fired once sky assets + a few painted frames are ready. */
  onReady?: () => void
  /** Fired once cards finish animating back into the fan. */
  onReshuffleComplete?: () => void
}

export function OracleScene({
  gameKind = 'cards',
  deck,
  eightBallAnswers,
  phase,
  selectedIndex,
  selectedId = null,
  selected = null,
  focusIndex,
  onFocusIndexChange,
  onSelect,
  onShakeSettle,
  diceConfig = null,
  diceValues = null,
  diceRollKey = 0,
  onDiceRoll,
  eightBallShakeKey = 0,
  eightBallAutoAnswer = null,
  interactive = true,
  onReady,
  onReshuffleComplete,
}: OracleSceneProps) {
  const cam =
    gameKind === 'eightBall'
      ? ([0, 5.4, 2.15] as const)
      : gameKind === 'dice'
        ? ([0, 2.8, 5.2] as const)
        : ([0, 1.35, 6.2] as const)
  const [orbitEnabled, setOrbitEnabled] = useState(true)

  return (
    <Canvas
      className="oracle-canvas"
      camera={{ position: [...cam], fov: 45, near: 0.1, far: 500 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: false }}
      shadows
      onPointerDown={() => unlockAudio()}
      tabIndex={0}
      style={{ outline: 'none' }}
    >
      {onReady ? (
        <Suspense fallback={null}>
          <NightBackdrop />
          <SceneReadySignal onReady={onReady} />
        </Suspense>
      ) : (
        <Suspense fallback={null}>
          <NightBackdrop />
        </Suspense>
      )}

      {/* Tiny ambient only — key light comes from night.json's 4-spot rig */}
      <ambientLight intensity={0.08} color="#c8c0b0" />

      <Suspense fallback={null}>
        {gameKind === 'eightBall' ? (
          <EightBall
            answers={eightBallAnswers ?? deck}
            phase={phase}
            selected={selected}
            interactive={interactive}
            onShakeSettle={onShakeSettle ?? (() => {})}
            onDraggingChange={(dragging) => setOrbitEnabled(!dragging)}
            autoShakeKey={eightBallShakeKey}
            autoAnswer={eightBallAutoAnswer}
          />
        ) : null}
        {gameKind === 'dice' && diceConfig ? (
          <DiceTable
            config={diceConfig}
            values={diceValues}
            phase={phase}
            rollKey={diceRollKey}
            interactive={interactive}
            onRoll={onDiceRoll}
          />
        ) : null}
        {gameKind === 'hands' ? (
          <HandTable
            deck={deck}
            phase={phase}
            selectedIndex={selectedIndex}
            focusIndex={focusIndex}
            onFocusIndexChange={onFocusIndexChange}
            onSelect={onSelect}
            interactive={interactive}
            onReshuffleComplete={onReshuffleComplete}
          />
        ) : null}
        {gameKind === 'cards' ? (
          <CardFan
            deck={deck}
            phase={phase}
            selectedIndex={selectedIndex}
            selectedId={selectedId}
            focusIndex={focusIndex}
            onFocusIndexChange={onFocusIndexChange}
            onSelect={onSelect}
            interactive={interactive}
            onReshuffleComplete={onReshuffleComplete}
          />
        ) : null}
      </Suspense>

      <SceneViewControls
        viewSide="chooser"
        preset={
          gameKind === 'eightBall'
            ? 'eightBall'
            : gameKind === 'dice'
              ? 'dice'
              : 'table'
        }
        enabled={gameKind === 'eightBall' ? orbitEnabled : true}
      />
    </Canvas>
  )
}
