// Draws the app icons (Mahacharya Ji's face on a warm sun) from public/mahacharya-face.svg,
// using a local Chrome or Edge in headless mode. Run: node scripts/make_icons.mjs
// Set CHROME=/path/to/chrome if it isn't found.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const pub = resolve('public')
const face = pathToFileURL(join(pub, 'mahacharya-face.svg')).href
const chrome = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && existsSync(p))
if (!chrome) throw new Error('No Chrome or Edge found: set CHROME=/path/to/chrome')

const tmp = mkdtempSync(join(tmpdir(), 'icons-'))
// [file, size, how much of the square the face fills]
const ICONS = [
  ['icon-512.png', 512, 0.84],
  ['icon-192.png', 192, 0.84],
  ['apple-touch-icon.png', 180, 0.84],
  ['icon-maskable-512.png', 512, 0.62], // round and squircle masks crop the edges
]
for (const [name, size, fill] of ICONS) {
  const html = join(tmp, `${name}.html`)
  writeFileSync(
    html,
    `<!doctype html><html><body style="margin:0;width:${size}px;height:${size}px;overflow:hidden;display:grid;place-items:center;
      background:radial-gradient(circle at 50% 40%, #e6f5ff 0%, #a5d8fb 55%, #62b4ec 100%)">
      <img src="${face}" style="width:${Math.round(size * fill)}px;height:${Math.round(size * fill)}px;translate:0 ${Math.round(size * 0.03)}px">
    </body></html>`,
  )
  execFileSync(chrome, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--window-size=${size},${size}`, `--screenshot=${join(pub, name)}`, pathToFileURL(html).href,
  ], { stdio: 'ignore' })
  console.log('wrote', name)
}
rmSync(tmp, { recursive: true, force: true })
