import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { spawn } from 'node:child_process'
import { once } from 'node:events'

const width = 1920,
  height = 1080,
  fps = 60
const cuts = process.env.DETAIL
  ? [
      [4, 0.328, 0.34, 1],
      [4, 5.079, 0.35, 1],
      [4, 59.922, 0.104, 3],
      [3, 9.07, 0.271, 2],
      [3, 9.96, 0.544, 3],
      [3, 13.102, 0.459, 2],
      [4, 37.113, 0.422, 1],
    ]
  : []
const duration = cuts.reduce((total, [seconds]) => total + seconds, 0) || 60
const frames = Number(process.env.FRAMES || fps * duration)
const start = Number(process.env.START || 0)
const rate = Number(process.env.RATE || 1)
function sample(frame) {
  let seconds = frame / fps
  for (const [span, offset, speed, shot] of cuts) {
    if (seconds < span) return [(offset + seconds * speed) % 60, shot]
    seconds -= span
  }
  return [(start + seconds * rate) % 60, 0]
}
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })
let encoder
try {
  const page = await browser.newPage({ viewport: { width, height } })
  const url = pathToFileURL('dist/Rainline-Apex.html')
  url.search = 'capture'
  await page.goto(url.href)
  await page.waitForFunction(() => document.documentElement.dataset.loaded)
  const ready = await page.evaluate(
    () =>
      document.documentElement.dataset.backend === 'WebGPU' &&
      document.documentElement.dataset.loaded === 'true',
  )
  if (!ready) throw Error(await page.locator('#state').innerText())
  encoder = spawn(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-n',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-c:v',
      'mjpeg',
      '-i',
      '-',
      '-vf',
      'scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
      '-an',
      '-c:v',
      'libx264',
      '-threads',
      '6',
      '-preset',
      'fast',
      '-crf',
      '19',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-movflags',
      '+faststart',
      process.argv[2] || 'Rainline-Apex.mp4',
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  )
  const closed = once(encoder, 'exit')
  await once(encoder, 'spawn')
  for (let i = 0; i < frames; i++) {
    const data = await page.evaluate(([t, shot]) => {
      window.rainline(t, shot)
      return document.querySelector('canvas').toDataURL('image/jpeg', 0.963).split(',')[1]
    }, sample(i))
    if (!encoder.stdin.write(Buffer.from(data, 'base64'))) await once(encoder.stdin, 'drain')
    if (i % 300 === 0) console.log(i, frames)
  }
  encoder.stdin.end()
  const [code] = await closed
  if (code !== 0) throw Error('FFmpeg 编码失败')
} finally {
  if (encoder && encoder.exitCode === null) encoder.kill()
  await browser.close()
}
