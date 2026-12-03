import { AUTH_ME_401, expect, test } from './support/test'

test.describe('Ferricade brand motion (sign-in intro, loader & sidebar reveal)', () => {
  test.use({ allowConsoleErrors: [AUTH_ME_401] })

  test('sign-in header plays inline intro at 1.2x speed while form stays interactive, with no post-sign-in overlay', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/sign-in?mock-session=optional')
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()

    const intro = page.locator('[data-slot="brand-intro"]')
    await expect(intro).toBeVisible()
    await expect(intro).toHaveAttribute('data-motion', 'animated')
    await expect(intro.getByRole('img', { name: 'Ferricade' })).toBeVisible()

    const timing = await intro.evaluate((root) => {
      const ring = root.querySelector('.fi-ring')
      const body = root.querySelector('.fi-body')
      return {
        ringDuration: ring ? getComputedStyle(ring).animationDuration : null,
        bodyDuration: body ? getComputedStyle(body).animationDuration : null,
      }
    })
    expect(timing.ringDuration).toBe('1.08s')
    expect(timing.bodyDuration).toBe('0.75s')

    // Typing works immediately without waiting for the intro to finish.
    await page.getByLabel('Username').fill('alex')
    await page.getByLabel('Password').fill('correct horse battery')
    await page.getByRole('button', { name: 'Sign in' }).click()

    await expect(page.getByRole('heading', { level: 1, name: 'Command Center' })).toBeVisible()
    await expect(page.locator('[data-slot="brand-intro"]')).toHaveCount(0)

    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'Command Center' })).toBeVisible()
    await expect(page.locator('[data-slot="brand-intro"]')).toHaveCount(0)
  })

  test('loader ink differs between Ferricade and Ocean while rust stays identical', async ({
    page,
  }) => {
    const readLoaderColors = async (palette: 'ferricade' | 'ocean', mode: 'light' | 'dark') => {
      await page.addInitScript(
        ({ p, m }) => {
          localStorage.setItem(
            'ferricade-appearance',
            JSON.stringify({ palette: p, theme: m, density: 'comfortable' }),
          )
        },
        { p: palette, m: mode },
      )

      await page.goto('/?mock-delay=3000', { waitUntil: 'domcontentloaded' })
      const status = page.getByRole('status', { name: 'Loading' })
      await expect(status).toBeVisible()

      return status.evaluate((el) => {
        const ink = el.querySelector('.fx-ink')
        const rim = el.querySelector('.r-rim')
        const face = el.querySelector('.r-face')
        return {
          ink: ink ? getComputedStyle(ink).fill : '',
          rim: rim ? getComputedStyle(rim).fill : '',
          face: face ? getComputedStyle(face).fill : '',
        }
      })
    }

    const ferricadeLight = await readLoaderColors('ferricade', 'light')
    const oceanLight = await readLoaderColors('ocean', 'light')
    expect(ferricadeLight.ink).not.toBe(oceanLight.ink)
    expect(ferricadeLight.rim).toBe(oceanLight.rim)
    expect(ferricadeLight.face).toBe(oceanLight.face)
    expect(ferricadeLight.rim).toBe('rgb(86, 32, 11)') // #56200B

    const ferricadeDark = await readLoaderColors('ferricade', 'dark')
    const oceanDark = await readLoaderColors('ocean', 'dark')
    expect(ferricadeDark.ink).not.toBe(oceanDark.ink)
    expect(ferricadeDark.rim).toBe(oceanDark.rim)
    expect(ferricadeDark.face).toBe(oceanDark.face)
    expect(ferricadeDark.rim).toBe('rgb(132, 50, 16)') // #843210
  })

  test('prefers-reduced-motion shows settled rust wordmark immediately on sign-in', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/sign-in?mock-session=optional')

    const intro = page.locator('[data-slot="brand-intro"]')
    await expect(intro).toBeVisible()
    await expect(intro).toHaveAttribute('data-motion', 'reduced')

    const wordmark = intro.locator('[data-brand-logo="wordmark"]')
    await expect(wordmark).toBeVisible()
    await expect(wordmark).toHaveAttribute('data-brand-variant', 'rust')
    await expect(intro.locator('.fx-ring')).toHaveCount(0)
    await expect(intro.locator('.fi-rip')).toHaveCount(0)
  })

  test('reload with the sidebar pinned plays the header logo reveal without resizing the aside', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.addInitScript(() => {
      const log = { transitions: [] as string[], asideWidths: [] as number[] }
      ;(window as unknown as { __loadReveal: typeof log }).__loadReveal = log
      document.addEventListener('transitionrun', (e) => {
        const el = e.target as Element
        log.transitions.push(
          `${
            el
              .getAttribute('class')
              ?.split(' ')
              .find((c) => c.startsWith('sidebar-')) ?? el.tagName
          }:${e.propertyName}`,
        )
      })
      const sample = () => {
        const aside = document.querySelector('aside.sidebar-aside')
        if (aside) log.asideWidths.push(aside.getBoundingClientRect().width)
        if (log.asideWidths.length < 60) requestAnimationFrame(sample)
      }
      requestAnimationFrame(sample)
    })
    await page.goto('/devices')
    await expect(page.getByRole('heading', { level: 1, name: 'Devices' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'Devices' })).toBeVisible()

    const header = page.locator('[data-slot="sidebar-header"]')
    await expect(page.locator('[data-slot="sidebar-panel"]')).toHaveAttribute(
      'data-sidebar-state',
      'pinned',
    )
    await expect(header.locator('[data-brand-logo="wordmark"]')).toBeVisible()
    await expect(header.locator('[data-brand-logo="f-mark"]')).toBeHidden()

    await page.waitForFunction(
      () =>
        (window as unknown as { __loadReveal: { asideWidths: number[] } }).__loadReveal.asideWidths
          .length >= 60,
    )
    const log = await page.evaluate(
      () =>
        (window as unknown as { __loadReveal: { transitions: string[]; asideWidths: number[] } })
          .__loadReveal,
    )
    // Chromium reports the sweep as -webkit-mask-position-x.
    expect(log.transitions.some((t) => /^sidebar-wordmark:.*mask-position/.test(t))).toBe(true)
    expect(log.transitions).toContain('sidebar-fmark:opacity')
    expect(log.transitions.filter((t) => t.endsWith(':width'))).toEqual([])
    expect(log.transitions.filter((t) => t.startsWith('sidebar-label'))).toEqual([])
    expect(new Set(log.asideWidths)).toEqual(new Set([240]))
  })

  test('pinned reload runs the logo reveal at 2.5x the expand timing; an unpinned hover expand keeps 262.5ms', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.addInitScript(() => {
      const runs: { prop: string; duration: number; delay: number; intro: boolean }[] = []
      ;(window as unknown as { __logoRuns: typeof runs }).__logoRuns = runs
      document.addEventListener('transitionrun', (e) => {
        const el = e.target as Element
        if (!el.classList.contains('sidebar-wordmark') && !el.classList.contains('sidebar-fmark'))
          return
        const anim = el
          .getAnimations()
          .find((a) => (a as CSSTransition).transitionProperty === e.propertyName)
        const timing = anim?.effect?.getTiming()
        runs.push({
          prop: `${el.classList.contains('sidebar-wordmark') ? 'sidebar-wordmark' : 'sidebar-fmark'}:${e.propertyName}`,
          duration: Number(timing?.duration),
          delay: Number(timing?.delay),
          intro: Boolean(el.closest('[data-logo-intro]')),
        })
      })
    })
    const readRuns = () =>
      page.evaluate(() => {
        const w = window as unknown as {
          __logoRuns: { prop: string; duration: number; delay: number; intro: boolean }[]
        }
        return w.__logoRuns.splice(0)
      })
    const header = page.locator('[data-slot="sidebar-header"]')

    await page.goto('/devices')
    await expect(page.getByRole('heading', { level: 1, name: 'Devices' })).toBeVisible()
    await expect(header).not.toHaveAttribute('data-logo-intro', { timeout: 2000 })
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'Devices' })).toBeVisible()
    await expect(header).not.toHaveAttribute('data-logo-intro', { timeout: 2000 })

    const load = await readRuns()
    const sweep = load.find((r) => /^sidebar-wordmark:.*mask-position/.test(r.prop))
    expect(sweep).toMatchObject({ duration: 656.25, delay: 0, intro: true })
    expect(load.find((r) => r.prop === 'sidebar-fmark:opacity')).toMatchObject({
      duration: 306.25,
      delay: 175,
      intro: true,
    })

    // Unpin, leave, then hover: the normal expand timings are untouched.
    await page.getByRole('button', { name: 'Unpin sidebar' }).click()
    await page.mouse.move(500, 500)
    await expect(page.locator('[data-slot="sidebar-panel"]')).toHaveAttribute(
      'data-sidebar-state',
      'collapsed',
      { timeout: 2000 },
    )
    await expect(header.locator('[data-brand-logo="wordmark"]')).toBeHidden({ timeout: 2000 })
    await readRuns()
    await page.locator('aside').hover()
    await expect(header.locator('[data-brand-logo="wordmark"]')).toBeVisible({ timeout: 1000 })
    const expand = await readRuns()
    expect(expand.find((r) => /^sidebar-wordmark:.*mask-position/.test(r.prop))).toMatchObject({
      duration: 262.5,
      delay: 0,
      intro: false,
    })
  })

  test('reload with the sidebar pinned under reduced motion shows the wordmark without a reveal', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.addInitScript(() => {
      const log: string[] = []
      ;(window as unknown as { __loadReveal: string[] }).__loadReveal = log
      document.addEventListener('transitionrun', (e) => {
        if ((e.target as Element).classList.contains('sidebar-wordmark')) log.push(e.propertyName)
      })
    })
    await page.goto('/devices')
    await expect(page.getByRole('heading', { level: 1, name: 'Devices' })).toBeVisible()
    await expect(
      page.locator('[data-slot="sidebar-header"] [data-brand-logo="wordmark"]'),
    ).toBeVisible()
    expect(
      await page.evaluate(() => (window as unknown as { __loadReveal: string[] }).__loadReveal),
    ).toEqual([])
  })

  test('navpanel anchors F mark, sweeps wordmark and staggered nav labels with feathered mask, and retracts on close', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.addInitScript(() => {
      localStorage.setItem('ferricade.sidebar.pinned', 'false')
    })
    await page.goto('/devices')
    await expect(page.getByRole('heading', { level: 1, name: 'Devices' })).toBeVisible()
    // Park the pointer outside the sidebar only now: on Linux Chromium a move made before
    // goto is lost and the new page starts with the pointer at (0,0), inside the sidebar,
    // where React never fires the aside's pointerenter (the loader was swapped out under it),
    // so the hover below would not count as entering and the sidebar would never expand.
    await page.mouse.move(500, 500)

    const header = page.locator('[data-slot="sidebar-header"]')
    const fMark = header.locator('[data-brand-logo="f-mark"]')
    const wordmark = header.locator('[data-brand-logo="wordmark"]')

    await expect(fMark).toBeVisible()
    await expect(wordmark).toBeHidden()
    const collapsedBox = await fMark.boundingBox()
    expect(collapsedBox).not.toBeNull()

    // Expand sidebar by hovering
    await page.locator('aside').hover()
    await expect(wordmark).toBeVisible({ timeout: 1000 })
    await expect(fMark).toBeHidden()

    const expandedBox = await wordmark.boundingBox()
    expect(expandedBox).not.toBeNull()
    expect(Math.abs(expandedBox!.x - collapsedBox!.x)).toBeLessThanOrEqual(1)

    const revealMeta = await page.locator('aside').evaluate((aside) => {
      const wm = aside.querySelector('.sidebar-wordmark') as HTMLElement | null
      const row0 = aside.querySelector(
        '[data-sidebar-row="0"] .sidebar-label',
      ) as HTMLElement | null
      const row1 = aside.querySelector(
        '[data-sidebar-row="1"] .sidebar-label',
      ) as HTMLElement | null
      return {
        wmMask: wm ? getComputedStyle(wm).maskImage : '',
        row0Mask: row0 ? getComputedStyle(row0).maskImage : '',
        row0Delay: row0 ? parseFloat(getComputedStyle(row0).transitionDelay) : -1,
        row1Delay: row1 ? parseFloat(getComputedStyle(row1).transitionDelay) : -1,
      }
    })
    expect(revealMeta.wmMask).toContain('linear-gradient')
    expect(revealMeta.row0Mask).toContain('linear-gradient')
    expect(revealMeta.row1Delay - revealMeta.row0Delay).toBeCloseTo(0.04375, 5)

    // Collapse sidebar by moving pointer away
    await page.mouse.move(500, 500)
    await expect(fMark).toBeVisible({ timeout: 1500 })
    await expect(wordmark).toBeHidden({ timeout: 1500 })
    const recollapsedBox = await fMark.boundingBox()
    expect(recollapsedBox).not.toBeNull()
    expect(Math.abs(recollapsedBox!.x - collapsedBox!.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(recollapsedBox!.y - collapsedBox!.y)).toBeLessThanOrEqual(1)
  })

  for (const rootFontSize of ['16px', '20.8px']) {
    test(`collapsed sidebar centers the F mark at root font size ${rootFontSize}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.addInitScript((fontSize) => {
        localStorage.setItem('ferricade.sidebar.pinned', 'false')
        const observer = new MutationObserver(() => {
          if (document.documentElement) {
            document.documentElement.style.fontSize = fontSize
            observer.disconnect()
          }
        })
        observer.observe(document, { childList: true })
      }, rootFontSize)
      await page.goto('/devices')
      await expect(page.getByRole('heading', { level: 1, name: 'Devices' })).toBeVisible()
      await page.mouse.move(500, 500)

      const panel = page.locator('[data-slot="sidebar-panel"]')
      await expect(panel).toHaveAttribute('data-sidebar-state', 'collapsed')
      const fMark = page.locator('[data-slot="sidebar-header"] [data-brand-logo="f-mark"]')
      await expect(fMark).toBeVisible()

      const panelBox = (await panel.boundingBox())!
      const markBox = (await fMark.boundingBox())!
      const offset = markBox.x + markBox.width / 2 - (panelBox.x + panelBox.width / 2)
      expect(Math.abs(offset)).toBeLessThanOrEqual(1)
    })
  }
})
