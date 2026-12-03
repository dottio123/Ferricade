import * as React from 'react'

/** Longest load-reveal transition (the 656.25ms wordmark sweep) plus 100ms. */
export const LOGO_INTRO_TIMEOUT_MS = 757

/**
 * The header logo reveal on an app shell mounted with the sidebar pinned. `collapsed` is true
 * for the first painted frame, so the logo renders collapsed and then transitions to expanded.
 * `slow` (the header's `data-logo-intro`) holds the slower load-only timings from mount, so they
 * are in place when the classes flip, until the wordmark's transition ends (`end`) or the
 * timeout. Only the initial `pinned` value counts: pin/unpin never replays it.
 */
export function useSidebarLogoIntro(pinned: boolean) {
  const [phase, setPhase] = React.useState<'start' | 'running' | 'done'>(() =>
    pinned && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'start' : 'done',
  )
  React.useEffect(() => {
    if (phase === 'start') {
      // Two frames: the collapsed classes must be painted once for the transition to run.
      let id = requestAnimationFrame(() => {
        id = requestAnimationFrame(() => setPhase('running'))
      })
      return () => cancelAnimationFrame(id)
    }
    if (phase === 'running') {
      const id = window.setTimeout(() => setPhase('done'), LOGO_INTRO_TIMEOUT_MS)
      return () => window.clearTimeout(id)
    }
  }, [phase])
  const end = React.useCallback(() => setPhase((p) => (p === 'running' ? 'done' : p)), [])
  return { collapsed: phase === 'start', slow: phase !== 'done', end }
}
