import { devices, expect, test, type Locator, type Page } from '@playwright/test'
import { categories } from '../src/content'
import { add, createAssemblyCycle, heroTiming, models, readDimensions, type Vector } from '../src/studio/model'

function expectWebGL(view: Locator) {
  return expect.poll(() => view.locator('canvas').evaluate(canvas => {
    const context = (canvas as HTMLCanvasElement).getContext('webgl2')
    return context !== null && !context.isContextLost()
  })).toBe(true)
}

function captureModel(view: Locator) {
  return view.locator('canvas').screenshot({
    style: '.dimension-overlay, .hero-guides, .hero-panel-note { visibility: hidden }',
  })
}

async function expectFramed(page: Page, frame: Buffer) {
  const bounds = await page.evaluate(async (png) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + png
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.width; canvas.height = img.height
    const context = canvas.getContext('2d')!
    context.drawImage(img, 0, 0)
    const { data } = context.getImageData(0, 0, img.width, img.height)
    let left = img.width, right = 0, top = img.height, bottom = 0
    for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
      const pixel = (y * img.width + x) * 4
      if (data[pixel] < 155 || data[pixel + 1] < 155 || data[pixel + 2] < 155) continue
      left = Math.min(left, x); right = Math.max(right, x)
      top = Math.min(top, y); bottom = Math.max(bottom, y)
    }
    return { left, top, right: img.width - right - 1, bottom: img.height - bottom - 1,
      occupancy: Math.max((right - left) / img.width, (bottom - top) / img.height) }
  }, frame.toString('base64'))
  expect(bounds.occupancy).toBeGreaterThan(.45)
  expect(Math.min(bounds.left, bounds.right, bounds.top, bounds.bottom)).toBeGreaterThan(3)
}

for (const category of categories) {
  const model = models[category.id]
  test(`${category.concept} has valid components and collision-free sequential paths`, () => {
    const expectedDrawers = { wardrobe: 0, 'tv-unit': 2, cabinet: 2, 'chest-of-drawers': 3, desk: 2, shelving: 0 }[category.id]
    const values = [model.defaults]
    for (const width of ['min', 'max'] as const) for (const height of ['min', 'max'] as const) for (const depth of ['min', 'max'] as const) {
      values.push({ width: model.fields[0][width], height: model.fields[1][height], depth: model.fields[2][depth] })
    }
    for (const dimensions of values) {
      expect(readDimensions({ width: String(dimensions.width), height: String(dimensions.height), depth: String(dimensions.depth) }, model.fields)).toEqual(dimensions)
      const parts = model.createParts(dimensions)
      const cycle = createAssemblyCycle(parts)
      expect(parts.filter(part => part.label === 'Drawer front')).toHaveLength(expectedDrawers)
      const pieces = parts.flatMap((part, index) => [
        { id: part.id, size: part.size, offset: [0, 0, 0] as Vector, index },
        ...part.children?.map(piece => ({ ...piece, index })) ?? [],
      ])
      expect(new Set(pieces.map(piece => piece.id)).size).toBe(pieces.length)
      for (const piece of pieces) expect(piece.size.every(value => Number.isFinite(value) && value > 0)).toBe(true)
      for (let repeat = 0; repeat < 100; repeat++) {
        const frame = cycle.at(repeat * cycle.duration + .25)
        expect(parts.map((part, index) => cycle.position(part, index, frame.progress))).toEqual(parts.map(part => part.assembled))
      }
      for (let sample = 0; sample <= parts.length * 12; sample++) {
        const progress = sample / (parts.length * 12)
        const centers = pieces.map(piece => add(cycle.position(parts[piece.index], piece.index, progress), piece.offset))
        for (let i = 0; i < pieces.length; i++) for (let j = i + 1; j < pieces.length; j++) {
          const a = pieces[i], b = pieces[j]
          const overlap = centers[i].every((value, axis) => Math.abs(value - centers[j][axis]) <
            (a.size[axis] + b.size[axis]) / 2 - .00002)
          if (overlap) throw Error(`${category.id}: ${a.id} intersects ${b.id} at ${progress} for ${JSON.stringify(dimensions)}`)
        }
      }
    }
  })

  test(`${category.concept} renders WebGL, completes its cycle and updates the design`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    await page.addInitScript(() => {
      const original = WebGL2RenderingContext.prototype.drawArrays
      WebGL2RenderingContext.prototype.drawArrays = function (mode, first, count) {
        if (mode === this.TRIANGLES && count > 36 && this.canvas instanceof HTMLCanvasElement && !this.canvas.dataset.drewMesh) {
          this.canvas.dataset.drewMesh = 'true'
        }
        original.call(this, mode, first, count)
      }
    })
    await page.goto('./#/design-studio')
    const preview = page.getByRole('region', { name: 'Furniture preview' })
    await page.getByRole('region', { name: 'Furniture categories' }).getByRole('button', { name: category.name }).click()
    await preview.locator('canvas').scrollIntoViewIfNeeded()
    await expect(preview.getByRole('button', { name: 'Reset camera' })).toBeVisible()
    await expectWebGL(preview)
    await expect(preview.locator('canvas')).toHaveAttribute('data-drew-mesh', 'true')
    await expect(preview.locator('.studio-illustration')).toHaveCount(0)
    await expect(page.getByRole('spinbutton', { name: 'Width' })).toHaveValue(String(model.defaults.width))
    await preview.getByRole('button', { name: 'Assembled' }).click()
    await expect(preview).toHaveAttribute('data-phase', 'Assembled')
    const assembled = await captureModel(preview)
    await preview.getByRole('button', { name: 'Restart' }).click()
    for (const phase of ['Disassembling', 'Exploded', 'Reassembling', 'Assembled']) {
      await expect(preview).toHaveAttribute('data-phase', phase, { timeout: 12_000 })
    }
    await preview.getByRole('button', { name: 'Pause' }).click()
    expect((await captureModel(preview)).equals(assembled)).toBe(true)
    await preview.getByRole('button', { name: 'Exploded' }).click()
    await expect(preview).toHaveAttribute('data-phase', 'Exploded')
    const exploded = await captureModel(preview)
    expect(exploded.equals(assembled)).toBe(false)
    await expectFramed(page, exploded)
    await preview.getByRole('button', { name: 'Orbit right' }).click()
    await expect.poll(async () => (await captureModel(preview)).equals(exploded)).toBe(false)
    await preview.getByRole('button', { name: 'Reset camera' }).click()
    await page.getByLabel('Material / look').selectOption('Walnut look')
    await page.getByLabel('Finish', { exact: true }).selectOption('Satin')
    const finished = await captureModel(preview)
    expect(finished.equals(exploded)).toBe(false)
    const width = model.defaults.width + 85
    await page.getByRole('spinbutton', { name: 'Width' }).fill(String(width))
    await page.getByRole('button', { name: 'Apply dimensions' }).click()
    await expect(preview.getByText(`W / ${width} mm`)).toBeVisible()
    expect((await captureModel(preview)).equals(finished)).toBe(false)
    const quote = new URL((await page.getByRole('link', { name: 'Request a quotation' }).getAttribute('href'))!)
    expect(quote.searchParams.get('text')).toContain(`Concept: ${category.concept}\nApproximate size (W × H × D): ${width} × ${model.defaults.height} × ${model.defaults.depth} mm\nMaterial preference: Walnut look\nFinish: Satin`)
    expect(errors).toEqual([])
  })
}

test('hero loads independently, plays the shared cycle, and responds to reduced motion', async ({ page }) => {
  const cycle = createAssemblyCycle(models.wardrobe.createParts(models.wardrobe.defaults), heroTiming)
  expect([0, 2, 5, 7, 10].map(time => cycle.at(time).phase)).toEqual(['Assembled', 'Disassembling', 'Exploded', 'Reassembling', 'Assembled'])
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  let release = () => {}
  const deferredScene = new Promise<void>(resolve => { release = resolve })
  await page.route('**/FurnitureScene-*.js', async route => {
    await deferredScene
    await route.continue()
  })
  await page.goto('./', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible()
  const hero = page.getByRole('figure', { name: 'Wardrobe assembly' })
  await expect(hero.locator('canvas')).toHaveCount(0)
  await expect(hero.getByRole('img', { name: /Exploded cabinet blueprint/ })).toHaveCount(0)
  release()
  await expect(hero.getByRole('button', { name: 'Pause wardrobe animation' })).toBeVisible()
  await expectWebGL(hero)
  await expect(hero).toHaveAttribute('data-phase', 'Exploded', { timeout: 12_000 })
  await hero.getByRole('button', { name: 'Pause wardrobe animation' }).click()
  await expect(hero).toHaveAttribute('data-phase', 'Exploded')
  await expectFramed(page, await captureModel(hero))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(hero).toHaveAttribute('data-phase', 'Assembled')
  await expect(hero.getByRole('button')).toHaveCount(0)
  await expectWebGL(hero)
  await hero.getByRole('img', { name: /Approximate dimensions/ }).waitFor()
  await page.locator('.hero-copy').getByRole('link', { name: 'Design Studio' }).click()
  await expect(hero.locator('canvas')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('studio keeps its blueprint hidden while the 3D scene loads', async ({ page }) => {
  let release = () => {}
  const deferredScene = new Promise<void>(resolve => { release = resolve })
  const sceneRequest = page.waitForRequest('**/FurnitureScene-*.js')
  await page.route('**/FurnitureScene-*.js', async route => {
    await deferredScene
    await route.continue()
  })
  await page.goto('./#/design-studio', { waitUntil: 'domcontentloaded' })
  const preview = page.getByRole('region', { name: 'Furniture preview' })
  try {
    await sceneRequest
    await expect(preview.getByText('Loading the interactive furniture preview…')).toBeVisible()
    await expect(preview.locator('.studio-illustration')).toHaveCount(0)
  } finally {
    release()
  }
  await expectWebGL(preview)
})

test('homepage falls back to its existing blueprint when WebGL is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...options: unknown[]) {
      return kind.startsWith('webgl') ? null : Reflect.apply(getContext, this, [kind, ...options])
    } as typeof getContext
  })
  await page.goto('./')
  const hero = page.getByRole('figure', { name: 'Wardrobe assembly' })
  await expect(hero.getByRole('img', { name: /Exploded cabinet blueprint/ })).toBeVisible()
  await expect(hero.locator('canvas')).toHaveCount(0)
})

test('review screenshots and exploded framing on desktop and mobile', async ({ browser, baseURL }) => {
  test.setTimeout(150_000)
  const desktop = await browser.newContext({ baseURL, viewport: { width: 1440, height: 1024 }, deviceScaleFactor: 1 })
  const page = await desktop.newPage()
  await page.goto('./')
  await page.evaluate(() => document.fonts.ready)
  const hero = page.getByRole('figure', { name: 'Wardrobe assembly' })
  await hero.getByRole('button', { name: 'Pause wardrobe animation' }).click()
  await expect(hero).toHaveAttribute('data-phase', 'Assembled')
  await page.locator('.home-hero').screenshot({ path: 'review/phase-2/home-assembled.png' })
  await hero.getByRole('button', { name: 'Resume wardrobe animation' }).click()
  await expect(hero).toHaveAttribute('data-phase', 'Exploded', { timeout: 12_000 })
  await hero.getByRole('button', { name: 'Pause wardrobe animation' }).click()
  await expect(hero).toHaveAttribute('data-phase', 'Exploded')
  await page.locator('.home-hero').screenshot({ path: 'review/phase-2/home-exploded.png' })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/design-studio')
  const preview = page.getByRole('region', { name: 'Furniture preview' })
  await expect(preview.getByRole('button', { name: 'Reset camera' })).toBeVisible()
  for (const selected of categories) {
    await page.getByRole('region', { name: 'Furniture categories' }).getByRole('button', { name: selected.name }).click()
    for (const state of ['Assembled', 'Exploded']) {
      await preview.getByRole('button', { name: state }).click()
      await expect(preview).toHaveAttribute('data-phase', state)
      await preview.screenshot({ path: `review/phase-2/${selected.id}-${state.toLowerCase()}.png` })
    }
  }
  await desktop.close()

  const mobile = await browser.newContext({ ...devices['iPhone 13'], baseURL, viewport: { width: 390, height: 850 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
  const phone = await mobile.newPage()
  await phone.goto('./')
  const mobileHero = phone.getByRole('figure', { name: 'Wardrobe assembly' })
  await mobileHero.locator('canvas').scrollIntoViewIfNeeded()
  await expect(mobileHero).toHaveAttribute('data-phase', 'Assembled')
  await phone.evaluate(() => window.scrollTo(0, 0))
  await phone.screenshot({ path: 'review/phase-2/mobile-home.png' })
  await phone.emulateMedia({ reducedMotion: 'no-preference' })
  await mobileHero.locator('canvas').scrollIntoViewIfNeeded()
  await expect(mobileHero).toHaveAttribute('data-phase', 'Exploded', { timeout: 12_000 })
  await mobileHero.getByRole('button', { name: 'Pause wardrobe animation' }).click()
  await expectFramed(phone, await captureModel(mobileHero))
  await phone.emulateMedia({ reducedMotion: 'reduce' })
  await phone.goto('./#/design-studio')
  const mobileStudio = phone.getByRole('region', { name: 'Furniture preview' })
  await mobileStudio.locator('canvas').scrollIntoViewIfNeeded()
  await expect(mobileStudio.getByRole('button', { name: 'Reset camera' })).toBeVisible()
  await phone.evaluate(() => window.scrollTo(0, 0))
  await phone.screenshot({ path: 'review/phase-2/mobile-studio.png', fullPage: true })
  await phone.setViewportSize({ width: 320, height: 740 })
  for (const selected of categories) {
    await phone.getByRole('region', { name: 'Furniture categories' }).getByRole('button', { name: selected.name }).click()
    await mobileStudio.getByRole('button', { name: 'Exploded' }).click()
    await expect(mobileStudio).toHaveAttribute('data-phase', 'Exploded')
    await expectFramed(phone, await captureModel(mobileStudio))
  }
  await mobile.close()
})
