import { chromium } from 'playwright-core'
import { writeFile } from 'node:fs/promises'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:5579/model/inks.json')
  await page.evaluate(async () => {
    const { prepare } = await import('/tools/modules.js')
    window.writeModule = await prepare()
  })
  for (const name of ['Train', 'Shops']) {
    const file = await page.evaluate((name) => window.writeModule(name), name)
    const bytes = Buffer.from(file, 'base64')
    await writeFile('model/' + name + '.glb', bytes)
    console.log(name, bytes.length)
  }
} finally {
  await browser.close()
}
