/**
 * Captures README screenshots for each game mode.
 * Requires the Vite dev server on http://localhost:5173
 *
 * Usage: bun scripts/capture-readme-screenshots.mjs
 */
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.join(__dirname, '../docs/screenshots')
const base = 'http://localhost:5173'

const shots = [
  {
    file: 'cards.jpg',
    label: 'Oracle cards',
    url: `${base}/`,
  },
  {
    file: 'eight-ball.jpg',
    label: '8 Ball',
    url: `${base}/?deck=${encodeURIComponent(`${base}/decks/eight-ball.json`)}`,
  },
  {
    file: 'hands.jpg',
    label: 'Rock Paper Scissors',
    url: `${base}/?deck=${encodeURIComponent(`${base}/decks/rps.json`)}`,
  },
  {
    file: 'dice.jpg',
    label: 'Dice',
    url: `${base}/?deck=${encodeURIComponent(`${base}/decks/dice.json`)}`,
  },
]

async function waitForSceneReady(page) {
  await page.waitForFunction(
    () => {
      const loading = document.querySelector('.scene-loading')
      if (!loading) return false
      return !loading.classList.contains('visible')
    },
    { timeout: 60_000 },
  )
  // Let the night sky + meshes settle a beat after the loading overlay clears.
  await page.waitForTimeout(1800)
}

await mkdir(outDir, { recursive: true })

const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
})
const page = await context.newPage()

for (const shot of shots) {
  console.log(`Capturing ${shot.label}…`)
  await page.goto(shot.url, { waitUntil: 'networkidle', timeout: 60_000 })
  await waitForSceneReady(page)
  const dest = path.join(outDir, shot.file)
  const pngPath = dest.replace(/\.jpe?g$/i, '.png')
  await page.screenshot({ path: pngPath, type: 'png' })
  // Prefer JPEG in the repo — convert with macOS `sips` when available.
  const { spawnSync } = await import('node:child_process')
  const converted = spawnSync(
    'sips',
    ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', pngPath, '--out', dest],
    { encoding: 'utf8' },
  )
  if (converted.status === 0) {
    const { unlinkSync } = await import('node:fs')
    unlinkSync(pngPath)
  } else {
    console.warn(`  sips failed; left PNG at ${pngPath}`)
  }
  console.log(`  → ${dest}`)
}

await browser.close()
console.log('Done.')
