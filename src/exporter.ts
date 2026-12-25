import { paintBackground } from './background'
import { PALETTE_MAP, PALETTES } from './catalog'
import type { AppState, FormatDef } from './types'

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('The browser could not encode the image.'))
    }, type, quality)
  })
}

/** Paint the backdrop underneath the transparent WebGL render, then encode a full-size PNG. */
export async function compositePng(webglBlob: Blob, state: AppState, format: FormatDef): Promise<Blob> {
  const palette = PALETTE_MAP[state.palette] ?? PALETTES[0]
  const bitmap = await createImageBitmap(webglBlob)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = format.w
    canvas.height = format.h
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('The browser could not make a 2D canvas for the export.')
    paintBackground(ctx, format.w, format.h, palette, state.bgMode, state.bgColor)
    ctx.drawImage(bitmap, 0, 0, format.w, format.h)
    return await canvasBlob(canvas, 'image/png')
  } finally {
    bitmap.close()
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.rel = 'noopener'
  anchor.style.display = 'none'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export function exportName(state: AppState, format: FormatDef, ext: string): string {
  const slug = (state.preset ?? state.mode).replace(/[^a-z0-9-]/gi, '-').toLowerCase()
  return `modulo-${slug}-${format.w}x${format.h}.${ext}`
}

export async function copyBlob(blob: Blob): Promise<void> {
  if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
    throw new Error('This browser cannot copy images. Use Download PNG instead.')
  }
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
}

export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.left = '-9999px'
  document.body.append(area)
  area.select()
  const ok = document.execCommand('copy')
  area.remove()
  if (!ok) throw new Error('The browser blocked the copy action.')
}
