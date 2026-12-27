import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFile } from 'node:fs/promises'

const displays = [
  [2560, 1440], [1920, 1080], [1440, 900], [1366, 768], [1024, 768],
  [768, 1024], [430, 932], [390, 844], [375, 900], [360, 800], [320, 568],
] as const

const language = (page: Page) => page.locator('header select').first()
const theme = (page: Page) => page.locator('header select').last()
const editor = (page: Page) => page.locator('#input')
const submit = (page: Page) => page.locator('button[type=submit]').click()
const issues = new WeakMap<Page, string[]>()

test.beforeEach(async ({ page, baseURL }) => {
  const errors: string[] = []
  issues.set(page, errors)
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('response', response => {
    if (response.status() >= 400 || !response.url().startsWith(baseURL!)) errors.push(response.url())
  })
  await page.goto('/')
  await editor(page).waitFor()
})

test.afterEach(({ page }) => { expect(issues.get(page)).toEqual([]) })

async function layout(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
  const clipped = await page.locator('main, header, label, button, select, td, th, article, code, dt, dd, h1, h2, p').evaluateAll(els =>
    els.filter(el => el.clientWidth && (el.scrollWidth > el.clientWidth + 1 ||
      (el.matches('button, select') && el.getBoundingClientRect().height < 44)))
      .map(el => el.outerHTML.slice(0, 100)))
  expect(clipped).toEqual([])
  const collisions = await page.evaluate(() => {
    const dialog = document.querySelector('dialog[open]')
    const boxes = [...(dialog ?? document).querySelectorAll('button,select,input,textarea,a[href]')]
      .map(el => el.getBoundingClientRect()).filter(b => b.width && b.height)
    return boxes.filter((a,i) => boxes.slice(i+1).some(b =>
      Math.min(a.right,b.right) > Math.max(a.left,b.left) + 1 &&
      Math.min(a.bottom,b.bottom) > Math.max(a.top,b.top) + 1)).length
  })
  expect(collisions).toBe(0)
}

async function audit(page: Page) {
  const a11y = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze()
  expect(a11y.violations.map(v => [v.id, v.nodes.slice(0,2).map(n => [n.target, n.failureSummary])])).toEqual([])
}

for (const lang of ['en','hi']) {
  for (const mode of ['light','dark']) {
    test(`${lang} ${mode} layout and accessibility`, async ({ page }, info) => {
      test.setTimeout(90000)
      await language(page).selectOption(lang)
      await theme(page).selectOption(mode)
      await expect(page.locator('html')).toHaveAttribute('lang',lang)
      await expect(page.locator('html')).toHaveCSS('color-scheme', mode)
      await expect(page.locator('main dl')).toHaveCount(0)
      await expect(page.getByRole('heading',{level:1})).toHaveText(lang === 'hi' ? 'CIN और LLPIN की जाँच' : 'CIN & LLPIN Checker')
      await page.evaluate(() => document.fonts.ready)
      await layout(page)
      await audit(page)
      await page.setViewportSize({ width: 320, height: 800 })
      await layout(page)
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.getByRole('button',{name: lang === 'hi' ? 'नमूना देखें' : 'Try sample'}).click()
      expect(await editor(page).evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true)
      await submit(page)
      await page.getByRole('button',{name: lang === 'hi' ? 'लाइन 5 का विवरण' : 'Details for line 5'}).click()
      await expect(page.locator('#detail-5')).toContainText(lang === 'hi' ? 'हमारी सूची में नहीं' : 'unsupported')
      await expect(page.locator('#detail-5 li')).toHaveCount(3)
      for (const [width,height] of displays) {
        await page.setViewportSize({ width, height })
        await page.evaluate(() => window.scrollTo(0,0))
        expect(await page.evaluate(() => [innerWidth,innerHeight])).toEqual([width,height])
        expect(await page.evaluate(() => document.fonts.check('15px Inter', 'FileSure'))).toBe(true)
        if (lang === 'hi') expect(await page.evaluate(() => document.fonts.check('15px "Noto Sans Devanagari"', 'जाँच'))).toBe(true)
        await expect(page.getByRole('article')).toHaveCount(width < 1120 ? 8 : 0)
        const details = page.locator('button[aria-controls="detail-5"]')
        if (!await details.count()) await page.getByRole('button',{name: lang === 'hi' ? 'लाइन 5 का विवरण' : 'Details for line 5'}).click()
        await expect(page.locator('#detail-5')).toBeVisible()
        await layout(page)
        await page.evaluate(() => window.scrollTo(0,0))
        if (width === 320) {
          await expect(page.locator('button[type=submit]')).toBeInViewport({ ratio: 1 })
          expect(await editor(page).evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
        }
        await page.screenshot({ path: info.outputPath(`${width}-editor.png`) })
        await page.locator('#results-title').evaluate(el => el.parentElement!.parentElement!.scrollIntoView())
        await page.screenshot({ path: info.outputPath(`${width}-results.png`) })
        if ([320,768,1440,1920].includes(width)) await audit(page)
      }
      await page.getByRole('searchbox').fill('none')
      await expect(page.getByText(lang === 'hi' ? 'कोई नंबर नहीं मिला' : 'No matching identifiers')).toBeVisible()
      await layout(page)
      await page.locator('header button').first().click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await layout(page)
      await page.keyboard.press('Escape')
    })
  }
}

test('switching preserves edits, filters, page, expanded row and exact CSV contents', async ({ page }) => {
  const data = Array(23).fill(' l65993pn2007plc130076 ').join('\n')
  await editor(page).fill(data)
  await language(page).selectOption('hi')
  await expect(editor(page)).toHaveValue(data)
  await language(page).selectOption('en')
  await submit(page)
  await page.getByRole('searchbox').fill('pn')
  await page.getByLabel('Filter by validity').selectOption('valid')
  await page.getByLabel('Filter by entity').selectOption('CIN')
  await page.getByLabel('Duplicates only').check()
  await page.getByLabel('Rows per page').selectOption('10')
  await page.getByRole('button',{name:'Next page'}).click()
  await page.getByRole('button',{name:'Details for line 12'}).click()
  async function download(name: string) {
    const [file] = await Promise.all([page.waitForEvent('download'),page.getByRole('button',{ name }).click()])
    return readFile(await file.path(),'utf8')
  }
  const csv = await download('Export filtered CSV')
  await theme(page).selectOption('dark')
  await language(page).selectOption('hi')
  await expect(page.getByText('पेज 2 / 3')).toBeVisible()
  await expect(page.getByRole('searchbox')).toHaveValue('pn')
  await expect(page.getByRole('checkbox')).toBeChecked()
  await expect(page.locator('main select')).toHaveCount(3)
  expect(await page.locator('main select').evaluateAll(els => els.map(el => (el as HTMLSelectElement).value))).toEqual(['valid','CIN','10'])
  await expect(page.locator('#detail-12')).toContainText('PLC')
  await expect(page.locator('#detail-12')).toContainText('130076')
  await expect(page.locator('tbody')).toContainText('पुणे, महाराष्ट्र')
  await expect(page.locator('tbody')).toContainText('पब्लिक लिमिटेड कंपनी')
  expect(await download('चुने गए नतीजों की CSV डाउनलोड करें')).toBe(csv)
  await expect(editor(page)).toHaveValue(data)
  await page.reload()
  await expect(language(page)).toHaveValue('hi')
  await expect(theme(page)).toHaveValue('dark')
  await expect(editor(page)).toHaveValue('')
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual({'filesure.language':'hi','filesure.theme':'dark'})
})

test('clear, undo and replace a list safely in Hindi', async ({ page }) => {
  await language(page).selectOption('hi')
  await editor(page).fill('   ')
  await submit(page)
  await expect(page.getByRole('alert')).toContainText('कम से कम एक')
  const data = ' aac-9147 \n\nAAA1234'
  await editor(page).fill(data)
  await submit(page)
  await expect(page.getByRole('table')).toContainText('लागू नहीं')
  await page.getByRole('button',{name:'हटाएँ', exact:true}).click()
  await expect(editor(page)).toHaveValue('')
  await expect(page.getByRole('table')).toHaveCount(0)
  await page.getByRole('button',{name:'वापस लाएँ'}).click()
  await expect(editor(page)).toHaveValue(data)
  await expect(editor(page)).toBeFocused()
  await page.getByRole('button',{name:'नमूना देखें'}).click()
  await language(page).selectOption('en')
  await page.getByRole('button',{name:'Undo'}).click()
  await expect(editor(page)).toHaveValue(data)
  await editor(page).fill('new')
  await expect(page.getByRole('button',{name:'Undo'})).toHaveCount(0)
})

test('system follows OS changes and manual choice wins, even without storage', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new Error('disabled') },
  }))
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.reload()
  await expect(theme(page)).toHaveValue('system')
  const body = page.locator('body')
  const background = () => body.evaluate(el => getComputedStyle(el).backgroundColor)
  const dark = await background()
  await page.emulateMedia({ colorScheme: 'light' })
  await expect.poll(background).not.toBe(dark)
  await theme(page).selectOption('dark')
  await expect.poll(background).toBe(dark)
  await language(page).selectOption('hi')
  await expect(page.locator('html')).toHaveAttribute('lang','hi')
  await theme(page).selectOption('system')
  await expect.poll(background).not.toBe(dark)
})

test('keyboard preference controls, Hindi errors and copy feedback', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(language(page)).toBeFocused()
  expect(await language(page).evaluate(el => getComputedStyle(el.parentElement!).outlineStyle)).toBe('solid')
  await language(page).press('End')
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
  await page.keyboard.press('Tab')
  await expect(theme(page)).toBeFocused()
  await theme(page).press('End')
  await expect(page.locator('html')).toHaveCSS('color-scheme','dark')
  await editor(page).fill('ZZZ1234\nxyz')
  await editor(page).press('Control+Enter')
  await expect(page.getByRole('table')).toContainText('पहचान में नहीं आया')
  await page.getByRole('button',{name:'गलत नंबर कॉपी करें'}).click()
  await expect(page.getByText(/2 नंबर कॉपी हो गए/)).toBeVisible()
  expect(await page.evaluate(async () => (await navigator.clipboard.readText()).replaceAll('\r\n','\n'))).toBe('ZZZ1234\nXYZ')
  await editor(page).fill('xyz')
  await expect(page.getByText(/सूची बदल गई है/)).toBeVisible()
  await expect(page.getByRole('table')).toHaveCount(0)
})
