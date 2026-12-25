import { FALLBACK_DEF, FORMATS, FORMAT_MAP, MATERIALS, MODE_IDS, MODES, PALETTES, PALETTE_MAP } from './catalog'
import { ALL_EXAMPLES, PRESET_MAP } from './presets'
import type { AppState, Example, ParamDefs, ParamName, Params, Preset, Range, RangeName, Ranges } from './types'

const PARAMS: ParamName[] = ['a', 'b', 'c', 'd']
const RANGE_KEYS: RangeName[] = ['x', 'z', 'u', 'v', 't', 'theta', 'phi', 'y']

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

function cleanParams(raw: unknown, fallback: Params): Params {
  const src = isRecord(raw) ? raw : {}
  return Object.fromEntries(PARAMS.map((name) => [name, finite(src[name]) ? src[name] : fallback[name]])) as Params
}

function cleanDefs(raw: unknown): ParamDefs {
  const src = isRecord(raw) ? raw : {}
  const out: ParamDefs = {}
  for (const name of PARAMS) {
    const d = src[name]
    if (!isRecord(d)) continue
    const min = finite(d.min) ? clamp(d.min, -100, 100) : FALLBACK_DEF.min
    const max = finite(d.max) ? clamp(d.max, -100, 100) : FALLBACK_DEF.max
    if (max <= min) continue
    const step = finite(d.step) && d.step > 0 ? clamp(d.step, 0.0001, max - min) : FALLBACK_DEF.step
    const value = finite(d.value) ? clamp(d.value, min, max) : clamp(FALLBACK_DEF.value, min, max)
    out[name] = { min, max, step, value }
  }
  return out
}

function cleanRanges(raw: unknown, fallback: Ranges, required: string[]): Ranges {
  const src = isRecord(raw) ? raw : {}
  const out: Ranges = {}
  for (const key of RANGE_KEYS) {
    const r = src[key]
    if (Array.isArray(r) && r.length === 2 && finite(r[0]) && finite(r[1]) && r[0] !== r[1] && Math.abs(r[0]) < 1e5 && Math.abs(r[1]) < 1e5) {
      out[key] = [r[0], r[1]] as Range
    }
  }
  for (const key of required) {
    const k = key as RangeName
    if (!out[k]) out[k] = fallback[k] ?? [0, 1]
  }
  return out
}

function cleanFormat(format: string): string {
  return FORMAT_MAP[format] ? format : FORMATS[0].id
}

export function defaultState(format = 'landscape'): AppState {
  return {
    v: 1,
    mode: 'surface',
    formula: 'sin(a * x) * cos(b * z)',
    params: { a: 1, b: 1, c: 1, d: 1 },
    defs: { a: { ...FALLBACK_DEF, value: 1 }, b: { ...FALLBACK_DEF, value: 1 } },
    ranges: { x: [-3.2, 3.2], z: [-3.2, 3.2] },
    colorField: 'y',
    palette: 'citron',
    bgMode: 'gradient',
    bgColor: PALETTE_MAP.citron.bg[1],
    material: 'satin',
    glow: 0.25,
    bloom: 0.75,
    fog: 0.015,
    lineWidth: 5,
    dotSize: 0.19,
    contours: 0,
    camera: { yaw: 35, pitch: 32, zoom: 0.94, fov: 34, offset: 0, autoRotate: true, speed: 0.16 },
    format: cleanFormat(format),
  }
}

export function stateFromPreset(preset: Preset, format: string): AppState {
  const s = defaultState(format)
  const palette = PALETTE_MAP[preset.style.palette] ?? PALETTES[0]
  return {
    ...s,
    preset: preset.id,
    mode: preset.mode,
    formula: preset.formula,
    params: { ...preset.params },
    defs: cleanDefs(preset.defs),
    ranges: cleanRanges(preset.ranges, MODES[preset.mode].defaults, MODES[preset.mode].args),
    colorField: preset.colorField ?? MODES[preset.mode].colorField,
    palette: palette.id,
    bgMode: 'gradient',
    bgColor: palette.bg[1],
    material: preset.style.material,
    glow: preset.style.glow,
    bloom: preset.style.bloom,
    fog: preset.style.fog,
    lineWidth: preset.style.lineWidth,
    dotSize: preset.style.dotSize,
    contours: preset.style.contours,
    camera: { ...preset.style.camera },
  }
}

export function stateFromExample(example: Example, prev: AppState): AppState {
  const meta = MODES[example.mode]
  const palette = PALETTE_MAP[prev.palette] ?? PALETTES[0]
  return {
    ...prev,
    preset: undefined,
    mode: example.mode,
    formula: example.formula,
    params: { ...example.params },
    defs: cleanDefs(example.defs),
    ranges: cleanRanges(example.ranges, meta.defaults, meta.args),
    colorField: example.colorField ?? meta.colorField,
    contours: example.mode === 'surface' ? prev.contours : 0,
    dotSize: example.mode === 'dots' ? (prev.dotSize || 0.19) : prev.dotSize,
    bgColor: prev.bgMode === 'solid' ? prev.bgColor : palette.bg[1],
  }
}

/** A fresh, curated-feeling surprise: a random example with its sliders nudged, in a random palette. */
export function randomizeState(prev: AppState, rand: () => number = Math.random): AppState {
  const pick = <T,>(list: T[]): T => list[Math.min(list.length - 1, Math.floor(rand() * list.length))]
  const example = pick(ALL_EXAMPLES)
  const meta = MODES[example.mode]
  const palette = pick(PALETTES)
  const defs = cleanDefs(example.defs)
  const params = { ...example.params }
  for (const name of PARAMS) {
    const d = defs[name]
    if (!d) continue
    const steps = Math.max(1, Math.round((d.max - d.min) / d.step))
    const value = d.min + Math.round(rand() * steps) * d.step
    params[name] = clamp(Number(value.toFixed(4)), d.min, d.max)
  }
  const surfaceMaterial = ['surface', 'param', 'spherical', 'vector'].includes(example.mode)
  const materialPool = palette.tone === 'Light' ? ['satin', 'velvet', 'lacquer', 'matte'] : ['satin', 'chrome', 'lacquer', 'matte', 'velvet']
  const material = surfaceMaterial ? pick(materialPool) : 'satin'
  const dark = palette.tone === 'Dark'
  const pitchRanges: Record<string, [number, number]> = {
    surface: [24, 44], param: [20, 38], curve: [16, 34], polar: [3, 11], spherical: [16, 30], vector: [32, 46], dots: [26, 42],
  }
  const [pitchLo, pitchHi] = pitchRanges[example.mode] ?? [22, 40]
  const offset = rand() < 0.45 ? 0 : (rand() < 0.5 ? -0.2 : 0.2)
  const contours = example.mode === 'surface' && rand() < 0.28 ? 10 + Math.floor(rand() * 9) : 0
  // Box-shaped pieces turn through their widest angle, so keep random angles and zoom in a safe range.
  const boxLike = example.mode === 'surface' || example.mode === 'param' || example.mode === 'vector' || example.mode === 'dots'
  const yawBase = 24 + rand() * 42
  const yaw = boxLike ? Math.round(rand() < 0.5 ? yawBase : -yawBase) : Math.round(-170 + rand() * 340)
  const zoomRanges: Record<string, [number, number]> = {
    surface: [0.84, 0.96], param: [0.78, 0.9], curve: [0.88, 1], polar: [0.94, 1.04],
    spherical: [0.78, 0.9], vector: [0.8, 0.92], dots: [0.76, 0.86],
  }
  const [zoomLo, zoomHi] = zoomRanges[example.mode] ?? [0.84, 0.96]
  return {
    ...prev,
    preset: undefined,
    mode: example.mode,
    formula: example.formula,
    params,
    defs,
    ranges: cleanRanges(example.ranges, meta.defaults, meta.args),
    colorField: example.colorField ?? meta.colorField,
    palette: palette.id,
    bgMode: 'gradient',
    bgColor: palette.bg[1],
    material,
    glow: surfaceMaterial ? Number((0.04 + rand() * 0.22).toFixed(2)) : 0.05,
    bloom: Number((dark ? 0.4 + rand() * 0.4 : 0.18 + rand() * 0.2).toFixed(2)),
    fog: Number((dark ? 0.006 + rand() * 0.026 : 0.004 + rand() * 0.012).toFixed(3)),
    lineWidth: Number((3 + rand() * 3.5).toFixed(2)),
    dotSize: Number((0.14 + rand() * 0.11).toFixed(2)),
    contours,
    camera: {
      yaw,
      pitch: Math.round(pitchLo + rand() * (pitchHi - pitchLo)),
      zoom: Number((zoomLo + rand() * (zoomHi - zoomLo)).toFixed(2)),
      fov: Math.round(31 + rand() * 6),
      offset,
      autoRotate: true,
      speed: Number((0.1 + rand() * 0.12).toFixed(2)),
    },
  }
}

/** Clamp and validate anything that came from outside: a URL hash, or old local state. */
export function sanitizeState(raw: unknown, fallbackFormat = 'landscape'): AppState | null {
  if (!isRecord(raw)) return null
  if (!MODE_IDS.includes(raw.mode as never) || typeof raw.formula !== 'string') return null
  const base = defaultState(fallbackFormat)
  const mode = raw.mode as AppState['mode']
  const meta = MODES[mode]
  const palette = PALETTE_MAP[String(raw.palette)] ?? PALETTES[0]
  const format = cleanFormat(String(raw.format ?? fallbackFormat))
  const defs = cleanDefs(raw.defs)
  const params = cleanParams(raw.params, base.params)
  for (const name of PARAMS) {
    const d = defs[name]
    if (d) params[name] = clamp(params[name], d.min, d.max)
  }
  const cam = isRecord(raw.camera) ? raw.camera : {}
  const bgMode = raw.bgMode === 'solid' ? 'solid' : 'gradient'
  const colorField = raw.colorField === meta.colorField ? raw.colorField : meta.colorField
  const material = MATERIALS.some((m) => m.id === raw.material) ? String(raw.material) : base.material
  const contours = mode === 'surface' ? Math.round(clamp(finite(raw.contours) ? raw.contours : 0, 0, 28)) : 0
  const bgColor = /^#[0-9a-f]{6}$/i.test(String(raw.bgColor)) ? String(raw.bgColor) : palette.bg[1]
  const preset = typeof raw.preset === 'string' && PRESET_MAP[raw.preset] ? raw.preset : undefined
  return {
    v: 1,
    preset,
    mode,
    formula: raw.formula.trim().slice(0, 600),
    params,
    defs,
    ranges: cleanRanges(raw.ranges, meta.defaults, meta.args),
    colorField,
    palette: palette.id,
    bgMode,
    bgColor,
    material,
    glow: clamp(finite(raw.glow) ? raw.glow : base.glow, 0, 1.6),
    bloom: clamp(finite(raw.bloom) ? raw.bloom : base.bloom, 0, 2),
    fog: clamp(finite(raw.fog) ? raw.fog : base.fog, 0, 0.09),
    lineWidth: clamp(finite(raw.lineWidth) ? raw.lineWidth : base.lineWidth, 1, 10),
    dotSize: clamp(finite(raw.dotSize) ? raw.dotSize : base.dotSize, 0.06, 0.4),
    contours,
    camera: {
      yaw: clamp(finite(cam.yaw) ? cam.yaw : base.camera.yaw, -360, 360),
      pitch: clamp(finite(cam.pitch) ? cam.pitch : base.camera.pitch, -15, 88),
      zoom: clamp(finite(cam.zoom) ? cam.zoom : base.camera.zoom, 0.45, 2.2),
      fov: clamp(finite(cam.fov) ? cam.fov : base.camera.fov, 18, 80),
      offset: clamp(finite(cam.offset) ? cam.offset : base.camera.offset, -0.4, 0.4),
      autoRotate: typeof cam.autoRotate === 'boolean' ? cam.autoRotate : base.camera.autoRotate,
      speed: clamp(finite(cam.speed) ? cam.speed : base.camera.speed, 0.02, 0.8),
    },
    format,
  }
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlDecode(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export function encodeState(state: AppState): string {
  const bytes = new TextEncoder().encode(JSON.stringify(state))
  return base64UrlEncode(bytes)
}

export function decodeState(hash: string, fallbackFormat = 'landscape'): AppState | null {
  const value = hash.replace(/^#/, '').trim()
  if (!value || value.length > 12000) return null
  try {
    const json = new TextDecoder().decode(base64UrlDecode(value))
    return sanitizeState(JSON.parse(json), fallbackFormat)
  } catch {
    return null
  }
}

export function buildShareUrl(state: AppState): string {
  const url = new URL(window.location.href)
  url.hash = encodeState(state)
  return url.toString()
}

export function stateWithLiveCamera(state: AppState, camera: Partial<AppState['camera']>): AppState {
  return { ...state, camera: { ...state.camera, ...camera } }
}
