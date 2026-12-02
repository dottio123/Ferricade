import * as React from 'react'
import {
  F_INK_PATH,
  F_TIP_FLAT_PATH,
  F_TIP_OXIDE_PATHS,
  F_TIP_RUST_CLIP_PATH,
  type OxideTone,
  WORDMARK_INK_PATHS,
  WORDMARK_POINTER_FLAT_PATH,
  WORDMARK_PTR_FLAKE_PATH,
  WORDMARK_PTR_OXIDE_PATHS,
  WORDMARK_PTR_RUST_CLIP_PATH,
} from '@/components/brand/paths'
import { Wordmark } from '@/components/brand/wordmark'
import { cn } from '@/lib/utils'

const KIT_OXIDE_CLASS: Record<OxideTone, string> = {
  rim: 'r-rim',
  face: 'r-face',
  warm: 'r-warm',
  bright: 'r-bright',
  dark: 'r-dark',
  pit: 'r-pit',
  flake: 'r-flake',
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export interface FerricadeIntroProps {
  className?: string
}

/** Inline sign-in header brand intro (~1.2x speed), settling into the rust wordmark. */
export function FerricadeIntro({ className }: FerricadeIntroProps) {
  const uid = React.useId()
  const maskIds = [`${uid}-m1`, `${uid}-m2`, `${uid}-m3`] as const
  const tipClipId = `${uid}-tipc`
  const ptrClipId = `${uid}-pfc`

  const [reducedMotion, setReducedMotion] = React.useState(prefersReducedMotion)

  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReducedMotion(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return (
    <div
      data-slot="brand-intro"
      data-motion={reducedMotion ? 'reduced' : 'animated'}
      className={cn(
        'flex h-11 items-center justify-center overflow-visible select-none',
        className,
      )}
    >
      {reducedMotion ? (
        <Wordmark variant="rust" className="h-9 w-auto max-w-full" />
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="fx h-[104px] w-auto overflow-visible block shrink-0"
          viewBox="-110 -230 1494 636"
          data-brand-logo="wordmark"
          data-brand-variant="rust"
          role="img"
          aria-label="Ferricade"
        >
          <g className="fi-f">
            <defs>
              {maskIds.map((maskId, idx) => (
                <mask
                  key={maskId}
                  id={maskId}
                  maskUnits="userSpaceOnUse"
                  x="-130"
                  y="-130"
                  width="380"
                  height="440"
                >
                  <path className={`fi-w d${idx + 1}`} d={F_INK_PATH} />
                  <path className={`fi-b d${idx + 1}`} d={F_INK_PATH} />
                  <path d={F_INK_PATH} fill="#000" />
                </mask>
              ))}
            </defs>
            {maskIds.map((maskId, idx) => (
              <rect
                key={maskId}
                className={`fx-ring fi-ring d${idx + 1}`}
                mask={`url(#${maskId})`}
                x="-130"
                y="-130"
                width="380"
                height="440"
              />
            ))}
            <path className="fx-ink fi-body" d={F_INK_PATH} />
            <g className="fi-tip">
              <g data-brand-part="rust-detail" className="fc-logo-rust-detail">
                <clipPath id={tipClipId}>
                  <path d={F_TIP_RUST_CLIP_PATH} />
                </clipPath>
                <path className="r-rim" d={F_TIP_RUST_CLIP_PATH} />
                <g clipPath={`url(#${tipClipId})`}>
                  {F_TIP_OXIDE_PATHS.map((layer, index) => (
                    <path key={index} className={KIT_OXIDE_CLASS[layer.tone]} d={layer.d} />
                  ))}
                </g>
              </g>
              <g data-brand-part="rust-fallback" className="fc-logo-flat-fallback">
                <path data-brand-part="rust" className="fc-logo-rust" d={F_TIP_FLAT_PATH} />
              </g>
            </g>
            <path className="fi-glow" d={F_TIP_FLAT_PATH} />
          </g>
          {WORDMARK_INK_PATHS.map((d, index) => (
            <path key={index} className={`fx-ink fi-l l${index}`} d={d} />
          ))}
          <circle className="fi-rip r1" cx="613.15" cy="-31.63" r="10" />
          <circle className="fi-rip r2" cx="613.15" cy="-31.63" r="10" />
          <g className="fi-p">
            <g data-brand-part="rust-detail" className="fc-logo-rust-detail">
              <clipPath id={ptrClipId}>
                <path d={WORDMARK_PTR_RUST_CLIP_PATH} />
              </clipPath>
              <path className="r-rim" d={WORDMARK_PTR_RUST_CLIP_PATH} />
              <g clipPath={`url(#${ptrClipId})`}>
                {WORDMARK_PTR_OXIDE_PATHS.map((layer, index) => (
                  <path key={index} className={KIT_OXIDE_CLASS[layer.tone]} d={layer.d} />
                ))}
              </g>
              <path className="r-flake" d={WORDMARK_PTR_FLAKE_PATH} />
            </g>
            <g data-brand-part="rust-fallback" className="fc-logo-flat-fallback">
              <path
                data-brand-part="rust"
                className="fc-logo-rust"
                d={WORDMARK_POINTER_FLAT_PATH}
              />
            </g>
            <path className="fi-flash" d={WORDMARK_POINTER_FLAT_PATH} />
          </g>
        </svg>
      )}
    </div>
  )
}
