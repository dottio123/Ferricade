import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FerricadeIntro } from './ferricade-intro'
import { FerricadeLoader } from './ferricade-loader'

const motionCssPath = resolve(process.cwd(), 'src/styles/motion.css')
const indexCssPath = resolve(process.cwd(), 'src/styles/index.css')

function stubReducedMotion(reduced: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)' ? reduced : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  )
}

beforeEach(() => {
  stubReducedMotion(false)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  cleanup()
})

describe('FerricadeLoader', () => {
  it('renders role="status" with accessible name "Loading" and no inline styles', () => {
    const { container } = render(<FerricadeLoader fullPage />)
    const status = screen.getByRole('status', { name: 'Loading' })
    expect(status).toBeInTheDocument()
    expect(container.querySelector('style')).toBeNull()
    expect(container.querySelector('[style]')).toBeNull()
    const svg = container.querySelector('svg.fx')
    expect(svg).not.toBeNull()
    expect(svg?.querySelector('.fx-ink')).not.toBeNull()
  })

  it('defines 1.2x intro motion rules in motion.css with --brand-ink, fixed kit rust hexes, and immediate reduced-motion settle', () => {
    const indexCss = readFileSync(indexCssPath, 'utf-8')
    expect(indexCss).toMatch(/@import\s+['"]\.\/motion\.css['"];/)

    const css = readFileSync(motionCssPath, 'utf-8')
    expect(css).toMatch(/--fx-ink:\s*var\(--brand-ink\)/)
    expect(css).toMatch(/--fx-ring:\s*var\(--brand-ink\)/)
    expect(css).toMatch(/--fx-rim:\s*#56200b/i)
    expect(css).toMatch(/--fx-rim:\s*#843210/i)
    expect(css).toMatch(/--fx-glow:\s*#f08a4a/i)
    expect(css).toMatch(/--fx-glow:\s*#f5ae78/i)
    expect(css).not.toMatch(/--fx-(?:rim|face|warm|bright|dark|pit|flake|glow):\s*var\(--primary/)
    // Intro speeds scaled by ~1/1.2 (e.g. 1.3s -> 1.08s, 0.9s -> 0.75s, 3.3s ptr delay -> 2.75s)
    expect(css).toMatch(/\.fx\s+\.fi-w[\s\S]*animation-duration:\s*1\.08s/)
    expect(css).toMatch(/\.fx\s+\.fi-body\s*\{[\s\S]*0\.75s/)
    expect(css).toMatch(/\.fx\s+\.fi-p\s*\{[\s\S]*2\.75s/)
    expect(css).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/)
    expect(css).toMatch(/\.fx\s+\.fi-f[\s\S]*animation:\s*none\s*!important/)
  })
})

describe('FerricadeIntro', () => {
  it('renders inline rust intro with no inline styles and does not intercept keystrokes or clicks', () => {
    const { container } = render(<FerricadeIntro />)

    const slot = container.querySelector('[data-slot="brand-intro"]') as HTMLElement
    expect(slot).not.toBeNull()
    expect(slot.className).not.toContain('fixed')
    expect(slot).toHaveAttribute('data-motion', 'animated')

    const logo = screen.getByRole('img', { name: 'Ferricade' })
    expect(logo).toHaveAttribute('data-brand-variant', 'rust')
    expect(logo.querySelector('[data-brand-part="rust-detail"]')).not.toBeNull()
    expect(logo.querySelector('[data-brand-part="rust-fallback"]')).not.toBeNull()
    expect(container.querySelector('style')).toBeNull()
    expect(container.querySelector('[style]')).toBeNull()

    const esc = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })
    expect(window.dispatchEvent(esc)).toBe(true)
    const charKey = new KeyboardEvent('keydown', { key: 'a', cancelable: true })
    expect(window.dispatchEvent(charKey)).toBe(true)
    fireEvent.click(slot)
    expect(container.querySelector('[data-slot="brand-intro"]')).not.toBeNull()
  })

  it('renders settled rust Wordmark immediately when prefers-reduced-motion is reduce', () => {
    stubReducedMotion(true)
    const { container } = render(<FerricadeIntro />)

    const slot = container.querySelector('[data-slot="brand-intro"]') as HTMLElement
    expect(slot).not.toBeNull()
    expect(slot).toHaveAttribute('data-motion', 'reduced')

    const logo = screen.getByRole('img', { name: 'Ferricade' })
    expect(logo).toHaveAttribute('data-brand-logo', 'wordmark')
    expect(logo).toHaveAttribute('data-brand-variant', 'rust')
    expect(container.querySelector('.fx-ring')).toBeNull()
    expect(container.querySelector('.fi-rip')).toBeNull()
  })
})

describe('sidebar reveal CSS', () => {
  it('defines 30% feathered mask sweep, 43.75ms/row cascade (1.75x), centered anchored F mark, and reduced-motion fallback', () => {
    const css = readFileSync(indexCssPath, 'utf-8')
    // Shared left edge: the collapsed panel's center (2rem) minus half the F mark's width.
    expect(css).toMatch(/\.sidebar-fmark\s*\{[^}]*left:\s*calc\(2rem - 1\.5rem \* 119\.64 \/ 438\)/)
    expect(css).toMatch(
      /\.sidebar-wordmark\s*\{[^}]*left:\s*calc\(2rem - 1\.5rem \* 119\.64 \/ 438\)/,
    )
    expect(css).toMatch(/43\.478%[\s\S]*56\.522%/)
    expect(css).toMatch(/mask-size:\s*230%\s+100%/)
    expect(css).toMatch(
      /\.sidebar-label[\s\S]*calc\(96\.25ms\s*\+\s*var\(--sb-row,\s*0\)\s*\*\s*43\.75ms\)/,
    )
    expect(css).toMatch(/\[data-sidebar-row='0'\]/)
    expect(css).toMatch(/\[data-sidebar-row='9'\]/)
    expect(css).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*\.sidebar-wordmark/)
  })
})
