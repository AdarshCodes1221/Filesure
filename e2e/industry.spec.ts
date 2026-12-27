import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'

const list = [
  'L65993PN2007PLC130076', 'U62011DL2000PTC000001', 'U01111DL2000PTC000002',
  'L17110MH1973PLC019786', 'U00000DL2000PTC108492', 'AAC-9147',
  'X65993ZZ9999PLC130076', 'u01111dl2000ptc000002', 'L22210MH1995PLC084781', 'U99999DL2000PTC000001',
].join('\n')

for (const width of [320, 1120]) {
  test(`offline industry search, bilingual details and export at ${width}px`, async ({ page, context }) => {
    await page.setViewportSize({ width, height: 800 })
    const errors: string[] = []
    page.on('pageerror', err => errors.push(err.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    await page.goto('/')
    await page.locator('#input').waitFor()
    await page.evaluate(() => document.fonts.ready)
    const requests: string[] = []
    page.on('request', req => { if (req.url().startsWith('http')) requests.push(req.url()) })
    await context.setOffline(true)
    await page.locator('header select').last().selectOption('light')
    await page.locator('#input').fill(list)
    await page.locator('button[type=submit]').click()
    const rows = page.locator(width < 1120 ? 'article' : 'tbody tr:has(th)')
    await expect(rows).toHaveCount(10)
    await expect(rows.nth(0)).toContainText('Non-operating financial')
    await expect(rows.nth(1)).toContainText('NIC-2008')
    await expect(rows.nth(3)).toContainText('Class 1711')
    await expect(rows.nth(9)).toContainText('Industry description unavailable in local dataset.')
    await expect(rows.nth(4)).toContainText('Historical code 00000')
    await expect(rows.nth(5)).toContainText('Industry not encoded in LLPIN.')
    await expect(rows.nth(6)).not.toContainText('Non-operating')
    const search = page.getByRole('searchbox')
    await search.fill('Printing')
    await expect(rows).toHaveCount(1)
    await expect(rows.first()).toContainText('L22210MH1995PLC084781')
    await page.getByRole('button', { name: 'Details for line 9' }).click()
    await expect(page.locator('#detail-9')).toContainText('NIC-2004 · Class 2221')
    await expect(page.locator('#detail-9')).toContainText('Printing')
    await expect(page.locator('#detail-9')).toContainText('No exact five-digit match')
    await search.fill('wheat')
    await expect(rows).toHaveCount(2)
    await page.getByRole('button', { name: 'Details for line 3' }).click()
    const details = page.locator('#detail-3')
    await expect(details).toContainText('Growing of wheat')
    await expect(details).toContainText('NIC-2004')
    await page.locator('header select').first().selectOption('hi')
    await page.locator('header select').last().selectOption('dark')
    await search.fill('गेहूँ')
    await expect(rows).toHaveCount(2)
    await expect(details).toContainText('गेहूँ की खेती')
    await expect(details).toContainText('अनाज और दलहन')
    await expect(details).toContainText('Growing of wheat')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.getByRole('checkbox').check()
    await expect(rows).toHaveCount(1)
    const [file] = await Promise.all([
      page.waitForEvent('download'), page.getByRole('button',{ name: /CSV/ }).click(),
    ])
    const csv = await readFile(await file.path(), 'utf8')
    expect(csv.trim().split('\n')).toHaveLength(2)
    expect(csv).toContain('"Errors","Industry description"')
    expect(csv).toContain('Growing of wheat')
    expect(requests).toEqual([])
    expect(errors).toEqual([])
    await context.setOffline(false)
    await page.getByRole('checkbox').uncheck()
    await page.getByRole('button', { name: 'लाइन 3 का विवरण' }).click()
    await expect(details).toBeVisible()
    const audit = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()
    expect(audit.violations.map(v => v.id)).toEqual([])
  })
}
