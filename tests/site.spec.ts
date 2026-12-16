import AxeBuilder from '@axe-core/playwright'
import { devices, expect, test } from '@playwright/test'
import { createAssemblyCycle, positionAt, wardrobe } from '../src/studio/model'

const routes = [
  ['', 'home'], ['training', 'training'], ['design-studio', 'studio'], ['about', 'about'], ['contact', 'contact'],
] as const

test('all five sheets load at a GitHub Pages subpath without broken assets or horizontal overflow', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', error => problems.push(error.message))
  page.on('console', message => { if (message.type() === 'error') problems.push(message.text()) })
  page.on('response', response => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`) })
  const requests: string[] = []
  page.on('request', request => requests.push(request.url()))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [path] of routes) {
    await page.goto(`./#/${path}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    for (const width of [320, 360, 390, 640, 768, 820, 1024, 1280, 1536, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path || 'home'} at ${width}px`).toBeLessThanOrEqual(width)
    }
    const broken = await page.locator('img:not([loading="lazy"])').evaluateAll(async images => {
      await Promise.allSettled(images.map(image => (image as HTMLImageElement).decode()))
      return images.filter(image => !(image as HTMLImageElement).naturalWidth).map(image => (image as HTMLImageElement).src)
    })
    expect(broken).toEqual([])
    if (path === '') expect(requests.some(url => /WardrobeScene-.*\.js/.test(url))).toBe(false)
  }
  expect(problems).toEqual([])
})

test('five sheets pass automated WCAG A/AA checks', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [path] of routes) {
    await page.goto(`./#/${path}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(results.violations, path || 'home').toEqual([])
  }
})

test('mobile navigation supports keyboard, refresh and return focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  const menu = page.locator('.mobile-menu summary')
  await menu.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.mobile-menu')).not.toHaveAttribute('open', '')
  await expect(menu).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('.mobile-menu')).toHaveAttribute('open', '')
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'Training' }).click()
  await expect(page.locator('.mobile-menu')).not.toHaveAttribute('open', '')
  await expect(page.getByRole('main')).toBeFocused()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Learn the trade.')
})

test('training form validates and sends the selected details to WhatsApp', async ({ page }) => {
  await page.goto('./#/training')
  await page.getByRole('button', { name: 'Register your interest' }).first().click()
  await expect(page.getByRole('heading', { name: 'Training enquiry' })).toBeFocused()
  const form = page.locator('form')
  await form.getByRole('button', { name: 'Register your interest' }).click()
  expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false)
  await form.getByLabel('Your name').fill('Lebo Ndlovu')
  await form.getByLabel('Carpentry experience').selectOption('Some hands-on experience')
  await form.getByLabel('Questions (optional)').fill('Are tools provided?')
  await page.route('https://wa.me/**', route => route.fulfill({ body: 'WhatsApp hand-off captured' }))
  const outgoing = page.waitForRequest('https://wa.me/**')
  await form.getByRole('button', { name: 'Register your interest' }).click()
  const url = new URL((await outgoing).url())
  expect(url.pathname).toBe('/27762061830')
  expect(url.searchParams.get('text')).toContain('Name: Lebo Ndlovu\nSession: Next available session\nExperience: Some hands-on experience\nQuestions: Are tools provided?')
})

test('the assembly timeline has unique parts, exact endpoints and no cumulative drift', () => {
  for (const dimensions of [wardrobe.defaults, { width: 700, height: 1400, depth: 350 }, { width: 1800, height: 2500, depth: 750 }]) {
    const parts = wardrobe.createParts(dimensions)
    const cycle = createAssemblyCycle(parts)
    expect(new Set(parts.map(part => part.id)).size).toBe(14)
    expect(parts.every(part => part.size.every(value => value > 0))).toBe(true)
    const sample = (time: number) => {
      const frame = cycle.at(time)
      return parts.map((part, index) => positionAt(part, index, frame.progress))
    }
    expect(sample(0)).toEqual(parts.map(part => part.assembled))
    expect(sample(5.1)).toEqual(parts.map(part => part.exploded))
    expect(sample(1.8)[0]).not.toEqual(parts[0].assembled)
    expect(sample(1.8)[1]).toEqual(parts[1].assembled)
    for (let repeat = 1; repeat <= 100; repeat++) {
      expect(sample(repeat * cycle.duration + .1)).toEqual(parts.map(part => part.assembled))
      expect(sample(repeat * cycle.duration + 5.1)).toEqual(parts.map(part => part.exploded))
    }
  }
})

test('live wardrobe runs, pauses off-screen, and responds to manual and camera controls', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto('./#/design-studio')
  const stage = page.getByRole('region', { name: 'Furniture preview' })
  await expect(stage.locator('canvas')).toBeVisible()
  await expect(stage).toHaveAttribute('data-phase', 'Disassembling', { timeout: 10_000 })
  await page.locator('footer').scrollIntoViewIfNeeded()
  await expect(stage).not.toBeInViewport()
  await page.waitForTimeout(3800)
  await expect(stage).toHaveAttribute('data-phase', 'Disassembling')
  await stage.scrollIntoViewIfNeeded()
  await expect(stage).toHaveAttribute('data-phase', 'Exploded', { timeout: 10_000 })
  await stage.getByRole('button', { name: 'Pause' }).click()
  const phase = await stage.getAttribute('data-phase')
  await page.waitForTimeout(1800)
  await expect(stage).toHaveAttribute('data-phase', phase!)
  await stage.getByRole('button', { name: 'Resume' }).click()
  await expect(stage).toHaveAttribute('data-phase', 'Reassembling', { timeout: 10_000 })
  await expect(stage).toHaveAttribute('data-phase', 'Assembled', { timeout: 10_000 })
  await stage.getByRole('button', { name: 'Exploded' }).click()
  await expect(stage).toHaveAttribute('data-phase', 'Exploded')
  const canvas = stage.locator('canvas')
  const original = await canvas.screenshot({ animations: 'disabled' })
  const orbit = stage.getByRole('button', { name: 'Orbit right' })
  await orbit.focus()
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await canvas.screenshot({ animations: 'disabled' })).equals(original)).toBe(false)
  await stage.getByRole('button', { name: 'Zoom in' }).click()
  await stage.getByRole('button', { name: 'Reset camera' }).click()
  await expect.poll(async () => (await canvas.screenshot({ animations: 'disabled' })).equals(original)).toBe(true)
  await stage.getByRole('button', { name: 'Restart' }).click()
  await expect(stage).toHaveAttribute('data-phase', 'Assembled')
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.waitForTimeout(2300)
  await expect(stage).toHaveAttribute('data-phase', 'Assembled')
  await page.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(stage).toHaveAttribute('data-phase', 'Disassembling', { timeout: 10_000 })
  expect(errors).toEqual([])
})

test('WebGL fallback and quote remain usable for all concept categories', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...options: unknown[]) {
      if (kind.startsWith('webgl')) return null
      return Reflect.apply(getContext, this, [kind, ...options])
    } as typeof getContext
  })
  await page.goto('./#/design-studio')
  await expect(page.getByText('3D is unavailable', { exact: false })).toBeVisible()
  const stage = page.getByRole('region', { name: 'Furniture preview' })
  await stage.getByRole('button', { name: 'Exploded' }).click()
  await expect(stage.getByRole('img', { name: 'Two-door wardrobe, exploded blueprint illustration' })).toBeVisible()
  await page.getByLabel('Material / look').selectOption('Light oak look')
  await page.getByLabel('Finish', { exact: true }).selectOption('Satin')
  await page.getByRole('spinbutton', { name: 'Width' }).fill('1450')
  await page.getByRole('button', { name: 'Apply dimensions' }).click()
  await expect(page.getByText('W / 1450 mm')).toBeVisible()
  const quote = page.getByRole('link', { name: 'Request a quotation' })
  const url = () => quote.getAttribute('href').then(value => new URL(value!))
  expect((await url()).pathname).toBe('/27762061830')
  expect((await url()).searchParams.get('text')).toContain('1450 × 2000 × 580 mm\nMaterial preference: Light oak look\nFinish: Satin')
  await page.getByRole('button', { name: 'Reset configuration' }).click()
  await expect(page.getByRole('spinbutton', { name: 'Width' })).toHaveValue('1200')
  const categories = page.getByRole('region', { name: 'Furniture categories' })
  for (const category of ['TV units', 'Cabinets', 'Chest of drawers', 'Desks', 'Shelving']) {
    await categories.getByRole('button', { name: category }).click()
    await stage.getByRole('button', { name: 'Exploded' }).click()
    await expect(stage.getByRole('img', { name: /exploded blueprint/ })).toBeVisible()
    expect((await url()).searchParams.get('text')).toContain('Concept: ')
  }
})

test('review screenshots — desktop and mobile', async ({ browser, baseURL }) => {
  test.setTimeout(90_000)
  for (const [layout, options] of [['desktop', { viewport: { width: 1440, height: 1024 } }], ['mobile', devices['iPhone 13']]] as const) {
    const context = await browser.newContext({ ...options, baseURL, reducedMotion: 'reduce', deviceScaleFactor: 1 })
    const page = await context.newPage()
    for (const [path, name] of routes) {
      await page.goto(`./#/${path}`)
      await page.getByRole('heading', { level: 1 }).waitFor()
      await page.evaluate(() => document.fonts.ready)
      if (name === 'studio') {
        const stage = page.getByRole('region', { name: 'Furniture preview' })
        await expect(stage.getByRole('button', { name: 'Reset camera' })).toBeVisible({ timeout: 15_000 })
        await expect(stage.getByRole('button', { name: 'Pause' })).toHaveCount(0)
        await page.screenshot({ path: `review/studio-assembled-${layout}.png`, fullPage: true, animations: 'disabled' })
        const exploded = stage.getByRole('button', { name: 'Exploded' })
        if (layout === 'mobile') await exploded.tap()
        else await exploded.click()
        await expect(stage).toHaveAttribute('data-phase', 'Exploded')
        await page.evaluate(() => window.scrollTo(0, 0))
      }
      await page.screenshot({ path: `review/${name}-${layout}.png`, fullPage: true, animations: 'disabled' })
    }
    await context.close()
  }
})
