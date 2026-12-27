import { expect, test, type Page } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

function observe(page: Page) {
  const errors: string[] = []
  page.on('pageerror', err => errors.push(err.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('response', res => { if (res.status() >= 400) errors.push(res.url()) })
  return errors
}

async function checkWidth(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
  expect(await page.locator('code, button, article, th, td').evaluateAll(elements =>
    elements.filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 1).map(el => el.textContent))).toEqual([])
}

test.describe('touch interaction and rotation', () => {
  test.use({ isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  for (const lang of ['en','hi']) {
    for (const theme of ['light','dark']) {
      test(`rotate ${lang} ${theme}`, async ({ page }, info) => {
        const errors = observe(page)
        const hi = lang === 'hi'
        const tap = (name: string) => page.getByRole('button', {name, exact:true}).tap()
        await page.setViewportSize({width:390, height:844})
        await page.goto('/')
        await page.locator('header select').first().selectOption(lang)
        await page.locator('header select').last().selectOption(theme)
        expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0)
        await tap(hi ? 'नमूना देखें' : 'Try sample')
        await page.locator('button[type=submit]').tap()
        const original = await page.locator('#input').inputValue()
        const first = page.locator('article').first()
        await first.getByRole('button').first().tap()
        await page.setViewportSize({width:844, height:390})
        await expect(page.locator('#detail-1')).toContainText('130076')
        await checkWidth(page)
        await page.locator('#detail-1').scrollIntoViewIfNeeded()
        await page.screenshot({path:info.outputPath('landscape.png'), scale:'css'})
        await page.getByRole('checkbox').tap()
        await expect(page.getByRole('article')).toHaveCount(1)
        await page.setViewportSize({width:568,height:320})
        await checkWidth(page)
        await page.locator('header button').first().tap()
        await expect(page.getByRole('dialog')).toBeVisible()
        await page.getByRole('dialog').getByRole('button').tap()
        await expect(page.getByRole('dialog')).not.toBeVisible()
        await page.setViewportSize({width:320,height:568})
        await expect(page.getByRole('checkbox')).toBeChecked()
        await tap(hi ? 'फ़िल्टर हटाएँ' : 'Reset filters')
        await expect(page.getByRole('article')).toHaveCount(8)
        await tap(hi ? 'हटाएँ' : 'Clear')
        await tap(hi ? 'वापस लाएँ' : 'Undo')
        await expect(page.locator('#input')).toHaveValue(original)
        await checkWidth(page)
        expect(errors).toEqual([])
      })
    }
  }
})

// A dedicated profile keeps native Chromium zoom isolated from personal browser settings.
// Verify the CSS viewport shrinks as well as the device pixel ratio increasing.
test('browser zoom reflows the editor and results', async ({ playwright, baseURL }, info) => {
  test.setTimeout(90000)
  let initialWidth = 0
  let initialRatio = 0
  for (const zoom of [1, 1.25, 2, 4]) {
    const profile = info.outputPath('profile-' + zoom)
    await mkdir(join(profile, 'Default'), { recursive: true })
    await writeFile(join(profile, 'Default', 'Preferences'), JSON.stringify({
      partition: { default_zoom_level: { x: Math.log(zoom) / Math.log(1.2) } },
    }))
    const context = await playwright.chromium.launchPersistentContext(profile, {
      ...(process.platform === 'win32' ? { channel: 'msedge' } : {}),
      args: ['--window-size=1366,900'], viewport: null,
    })
    try {
      const page = context.pages()[0]!
      const errors = observe(page)
      const session = await context.newCDPSession(page)
      await page.goto(baseURL!)
      await page.locator('#input').waitFor()
      const [width,ratio] = await page.evaluate(() => [innerWidth,devicePixelRatio] as const)
      if (zoom === 1) { initialWidth = width; initialRatio = ratio }
      expect(Math.abs(width - initialWidth / zoom)).toBeLessThan(2)
      expect(ratio / initialRatio).toBeCloseTo(zoom, 1)
      console.log(`Native zoom ${zoom * 100}%: ${width} CSS px`)
      await page.getByRole('button',{name:'Try sample'}).click()
      await page.locator('button[type=submit]').click()
      await page.getByRole('button',{name:'Details for line 1'}).click()
      for (const lang of ['en', 'hi']) {
        await page.locator('header select').first().selectOption(lang)
        await page.locator('header select').last().selectOption(lang === 'en' ? 'light' : 'dark')
        await page.evaluate(() => document.fonts.ready)
        await expect(page.locator('#detail-1')).toContainText('130076')
        await checkWidth(page)
        await page.locator('#detail-1').scrollIntoViewIfNeeded()
        // Capture the actual compositor surface. A layout clip uses unzoomed pixels.
        const { data } = await session.send('Page.captureScreenshot', { captureBeyondViewport: false })
        const image = Buffer.from(data, 'base64')
        expect(image.length).toBeGreaterThan(5000)
        await writeFile(info.outputPath(`zoom-${zoom}-${lang}.png`), image)
      }
      expect(errors).toEqual([])
    } finally {
      await context.close()
    }
  }
})
