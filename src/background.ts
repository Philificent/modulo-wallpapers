import type { BgMode, Palette } from './types'

/** The same radial backdrop the CSS uses behind the transparent WebGL canvas. */
export function paintBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: Palette,
  mode: BgMode,
  solid: string,
): void {
  if (mode === 'solid') {
    ctx.fillStyle = solid
    ctx.fillRect(0, 0, width, height)
    return
  }
  const cx = width * 0.28
  const cy = height * 0.22
  const radius = Math.hypot(width - cx, height - cy)
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
  gradient.addColorStop(0, palette.bg[0])
  gradient.addColorStop(0.52, palette.bg[1])
  gradient.addColorStop(1, palette.bg[2])
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
}

export function cssBackground(palette: Palette, mode: BgMode, solid: string): string {
  if (mode === 'solid') return solid
  return `radial-gradient(circle at 28% 22%, ${palette.bg[0]} 0%, ${palette.bg[1]} 52%, ${palette.bg[2]} 100%)`
}
