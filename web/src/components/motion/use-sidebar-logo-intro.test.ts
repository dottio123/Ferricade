import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LOGO_INTRO_TIMEOUT_MS, useSidebarLogoIntro } from './use-sidebar-logo-intro'

let frames: FrameRequestCallback[] = []

function flushFrame() {
  const pending = frames
  frames = []
  act(() => pending.forEach((cb) => cb(performance.now())))
}

function stubReducedMotion(reduced: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)' ? reduced : false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  )
}

beforeEach(() => {
  frames = []
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  stubReducedMotion(false)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useSidebarLogoIntro', () => {
  it('starts collapsed on a pinned mount and settles expanded after the first painted frame', () => {
    const { result } = renderHook(() => useSidebarLogoIntro(true))
    expect(result.current.collapsed).toBe(true)
    flushFrame()
    expect(result.current.collapsed).toBe(true)
    flushFrame()
    expect(result.current.collapsed).toBe(false)
  })

  it('keeps the slow intro timings from mount through the flip until the wordmark transition ends', () => {
    const { result } = renderHook(() => useSidebarLogoIntro(true))
    expect(result.current.slow).toBe(true)
    // An early transitionend (before the flip) must not end the intro.
    act(() => result.current.end())
    expect(result.current.slow).toBe(true)
    flushFrame()
    flushFrame()
    expect(result.current.collapsed).toBe(false)
    expect(result.current.slow).toBe(true)
    act(() => result.current.end())
    expect(result.current.slow).toBe(false)
  })

  it('drops the slow intro timings by timeout when no transitionend arrives', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      const { result } = renderHook(() => useSidebarLogoIntro(true))
      flushFrame()
      flushFrame()
      act(() => vi.advanceTimersByTime(LOGO_INTRO_TIMEOUT_MS - 1))
      expect(result.current.slow).toBe(true)
      act(() => vi.advanceTimersByTime(1))
      expect(result.current.slow).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('does not play when the sidebar loads collapsed', () => {
    const { result } = renderHook(() => useSidebarLogoIntro(false))
    expect(result.current.collapsed).toBe(false)
    expect(result.current.slow).toBe(false)
    expect(frames).toHaveLength(0)
  })

  it('does not play under prefers-reduced-motion', () => {
    stubReducedMotion(true)
    const { result } = renderHook(() => useSidebarLogoIntro(true))
    expect(result.current.collapsed).toBe(false)
    expect(result.current.slow).toBe(false)
    expect(frames).toHaveLength(0)
  })

  it('does not replay when pinned changes after mount', () => {
    const { result, rerender } = renderHook(({ pinned }) => useSidebarLogoIntro(pinned), {
      initialProps: { pinned: false },
    })
    rerender({ pinned: true })
    expect(result.current.collapsed).toBe(false)
    expect(result.current.slow).toBe(false)
    expect(frames).toHaveLength(0)
  })
})
