import './style.css'
import {
  FALLBACK_DEF, FORMATS, FORMAT_MAP, MATERIALS, MODE_IDS, MODES, PALETTES, PALETTE_MAP,
} from './catalog'
import { cssBackground } from './background'
import { compositePng, copyBlob, copyText, downloadBlob, exportName } from './exporter'
import { cleanFormula, compileFormula, defsFor, displayFormula, testFormula, type CompiledFormula } from './formula'
import { EXAMPLES, PRESETS, PRESET_MAP } from './presets'
import { BackgroundStage } from './renderer'
import {
  buildShareUrl, decodeState, encodeState, randomizeState, stateFromExample, stateFromPreset, stateWithLiveCamera,
} from './state'
import type { AppState, CameraState, Example, FormatDef, ModeId, ParamName, Preset } from './types'

/* ------------------------------------------------------------------ helpers */

const byId = <T extends Element>(id: string): T => {
  const el = document.getElementById(id)
  if (!el) throw new Error(`Missing element #${id}`)
  return el as unknown as T
}
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const pad2 = (n: number) => String(n).padStart(2, '0')
const decimalsFor = (step: number) => (step >= 1 ? 0 : step >= 0.1 ? 1 : step >= 0.01 ? 2 : 3)
const fmtStep = (value: number, step: number) => value.toFixed(decimalsFor(step))

/* ------------------------------------------------------------------- elements */

const els = {
  previewWrap: byId<HTMLDivElement>('preview-wrap'),
  stage: byId<HTMLDivElement>('stage'),
  preview: byId<HTMLCanvasElement>('preview'),
  stageTitle: byId<HTMLSpanElement>('stage-title'),
  liveDot: byId<HTMLSpanElement>('live-dot'),
  formatChip: byId<HTMLDivElement>('format-chip'),
  motionToggle: byId<HTMLButtonElement>('motion-toggle'),
  motionLabel: byId<HTMLSpanElement>('motion-label'),
  motionIcon: byId<SVGSVGElement>('motion-icon'),
  resetView: byId<HTMLButtonElement>('reset-view'),
  stageLoading: byId<HTMLDivElement>('stage-loading'),
  stageError: byId<HTMLDivElement>('stage-error'),
  galleryTrack: byId<HTMLDivElement>('gallery-track'),
  galleryCount: byId<HTMLSpanElement>('gallery-count'),
  galleryPrev: byId<HTMLButtonElement>('gallery-prev'),
  galleryNext: byId<HTMLButtonElement>('gallery-next'),
  nowEyebrow: byId<HTMLParagraphElement>('now-eyebrow'),
  nowTitle: byId<HTMLHeadingElement>('now-title'),
  nowBlurb: byId<HTMLParagraphElement>('now-blurb'),
  tabs: Array.from(document.querySelectorAll<HTMLButtonElement>('.tab')),
  panels: Array.from(document.querySelectorAll<HTMLElement>('.panel')),
  modeSelect: byId<HTMLSelectElement>('mode-select'),
  formulaField: byId<HTMLDivElement>('formula-field'),
  formulaLhs: byId<HTMLSpanElement>('formula-lhs'),
  formulaInput: byId<HTMLTextAreaElement>('formula-input'),
  formulaHint: byId<HTMLParagraphElement>('formula-hint'),
  formulaError: byId<HTMLParagraphElement>('formula-error'),
  copyFormula: byId<HTMLButtonElement>('copy-formula'),
  resetParams: byId<HTMLButtonElement>('reset-params'),
  paramList: byId<HTMLDivElement>('param-list'),
  paramEmpty: byId<HTMLParagraphElement>('param-empty'),
  examplesList: byId<HTMLDivElement>('examples-list'),
  paletteGrid: byId<HTMLDivElement>('palette-grid'),
  bgMode: byId<HTMLDivElement>('bg-mode'),
  bgSolidRow: byId<HTMLDivElement>('bg-solid-row'),
  bgColor: byId<HTMLInputElement>('bg-color'),
  bgColorValue: byId<HTMLElement>('bg-color-value'),
  materialSection: byId<HTMLDivElement>('material-section'),
  materialList: byId<HTMLDivElement>('material-list'),
  glowRow: byId<HTMLDivElement>('glow-row'),
  glow: byId<HTMLInputElement>('glow'),
  glowOut: byId<HTMLOutputElement>('glow-out'),
  bloom: byId<HTMLInputElement>('bloom'),
  bloomOut: byId<HTMLOutputElement>('bloom-out'),
  fogRow: byId<HTMLDivElement>('fog-row'),
  fog: byId<HTMLInputElement>('fog'),
  fogOut: byId<HTMLOutputElement>('fog-out'),
  contoursRow: byId<HTMLDivElement>('contours-row'),
  contours: byId<HTMLInputElement>('contours'),
  contoursOut: byId<HTMLOutputElement>('contours-out'),
  lineWidthRow: byId<HTMLDivElement>('line-width-row'),
  lineWidthLabel: byId<HTMLLabelElement>('line-width-label'),
  lineWidth: byId<HTMLInputElement>('line-width'),
  lineWidthOut: byId<HTMLOutputElement>('line-width-out'),
  dotSizeRow: byId<HTMLDivElement>('dot-size-row'),
  dotSize: byId<HTMLInputElement>('dot-size'),
  dotSizeOut: byId<HTMLOutputElement>('dot-size-out'),
  yaw: byId<HTMLInputElement>('yaw'),
  yawOut: byId<HTMLOutputElement>('yaw-out'),
  pitch: byId<HTMLInputElement>('pitch'),
  pitchOut: byId<HTMLOutputElement>('pitch-out'),
  zoom: byId<HTMLInputElement>('zoom'),
  zoomOut: byId<HTMLOutputElement>('zoom-out'),
  fov: byId<HTMLInputElement>('fov'),
  fovOut: byId<HTMLOutputElement>('fov-out'),
  composition: byId<HTMLDivElement>('composition'),
  autoRotate: byId<HTMLInputElement>('auto-rotate'),
  speedRow: byId<HTMLDivElement>('speed-row'),
  speed: byId<HTMLInputElement>('speed'),
  speedOut: byId<HTMLOutputElement>('speed-out'),
  formatList: byId<HTMLDivElement>('format-list'),
  downloadPng: byId<HTMLButtonElement>('download-png'),
  downloadLabel: byId<HTMLSpanElement>('download-label'),
  copyImage: byId<HTMLButtonElement>('copy-image'),
  copyLink: byId<HTMLButtonElement>('copy-link'),
  exportStatus: byId<HTMLParagraphElement>('export-status'),
  exportCanvas: byId<HTMLCanvasElement>('export-canvas'),
  toast: byId<HTMLDivElement>('toast'),
  surpriseTop: byId<HTMLButtonElement>('surprise-top'),
  shareTop: byId<HTMLButtonElement>('share-top'),
}

/* ----------------------------------------------------------- initial state */

const query = new URLSearchParams(window.location.search)
const thumbMode = query.get('thumb') === '1'
if (thumbMode) document.documentElement.classList.add('thumb-mode')
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const fallbackFormat = query.get('format') && FORMAT_MAP[query.get('format') as string]
  ? String(query.get('format'))
  : window.innerWidth < 760 ? 'phone' : 'landscape'

let state: AppState
let loadedFromHash = false
{
  const fromHash = decodeState(window.location.hash, fallbackFormat)
  if (fromHash) {
    state = fromHash
    loadedFromHash = true
  } else {
    const presetQuery = PRESET_MAP[query.get('preset') ?? '']
    state = stateFromPreset(presetQuery ?? PRESETS[0], fallbackFormat)
  }
  if (thumbMode) state.camera.autoRotate = false
  else if (prefersReducedMotion && !loadedFromHash) state.camera.autoRotate = false
}

let stage: BackgroundStage | null = null
let compiled: CompiledFormula | null = null
let formulaError = ''
let previewFailed = false
let activeTab: 'formula' | 'style' | 'export' = 'formula'
let busy: null | 'png' | 'copy' = null
let paramRowsKey = ''
let lastActivePreset: string | undefined | null = null
let toastTimer = 0
let hashTimer = 0
let liveTimer = 0

/* ------------------------------------------------------------------- toast */

function showToast(message: string): void {
  window.clearTimeout(toastTimer)
  els.toast.textContent = message
  els.toast.classList.add('is-on')
  toastTimer = window.setTimeout(() => els.toast.classList.remove('is-on'), 2800)
}

function setStatus(message: string): void {
  els.exportStatus.textContent = message
}

/* -------------------------------------------------------------- static UI */

function buildStaticUI(): void {
  // Mode menu
  for (const id of MODE_IDS) {
    const option = document.createElement('option')
    option.value = id
    option.textContent = MODES[id].label
    els.modeSelect.append(option)
  }

  // Presets
  els.galleryCount.textContent = `${PRESETS.length} looks`
  PRESETS.forEach((preset, index) => {
    const card = document.createElement('button')
    card.type = 'button'
    card.className = 'preset-card'
    card.dataset.preset = preset.id
    card.setAttribute('aria-label', `Load preset ${preset.name}`)
    const palette = PALETTE_MAP[preset.style.palette] ?? PALETTES[0]
    const thumb = document.createElement('span')
    thumb.className = 'preset-thumb'
    thumb.style.background = cssBackground(palette, 'gradient', palette.bg[1])
    const img = document.createElement('img')
    img.src = `./thumbs/${preset.id}.jpg`
    img.alt = ''
    img.loading = 'lazy'
    img.draggable = false
    img.addEventListener('error', () => img.remove())
    const num = document.createElement('span')
    num.className = 'preset-num'
    num.textContent = pad2(index + 1)
    thumb.append(img, num)
    const meta = document.createElement('span')
    meta.className = 'preset-meta'
    const name = document.createElement('span')
    name.className = 'preset-name'
    name.textContent = preset.name
    const mode = document.createElement('span')
    mode.className = 'preset-mode'
    mode.textContent = MODES[preset.mode].label
    meta.append(name, mode)
    card.append(thumb, meta)
    els.galleryTrack.append(card)
  })

  // Palette cards
  for (const palette of PALETTES) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'palette-card'
    button.dataset.palette = palette.id
    button.setAttribute('aria-label', `${palette.name}, ${palette.tone.toLowerCase()} palette`)
    const swatch = document.createElement('span')
    swatch.className = 'palette-swatch'
    swatch.style.background = `linear-gradient(90deg, ${palette.stops.join(', ')})`
    const meta = document.createElement('span')
    meta.className = 'palette-meta'
    const name = document.createElement('span')
    name.className = 'palette-name'
    name.textContent = palette.name
    const tone = document.createElement('span')
    tone.className = 'palette-tone'
    tone.textContent = palette.tone
    meta.append(name, tone)
    button.append(swatch, meta)
    els.paletteGrid.append(button)
  }

  // Material chips
  for (const material of MATERIALS) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'chip-toggle'
    button.dataset.material = material.id
    button.textContent = material.name
    els.materialList.append(button)
  }

  // Format cards
  for (const format of FORMATS) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'format-card'
    button.dataset.format = format.id
    button.setAttribute('aria-label', `${format.label}, ${format.detail}`)
    const iconWrap = document.createElement('span')
    iconWrap.className = 'format-icon-wrap'
    const icon = document.createElement('span')
    icon.className = `format-icon format-icon-${format.id}`
    iconWrap.append(icon)
    const meta = document.createElement('span')
    meta.className = 'format-meta'
    const label = document.createElement('span')
    label.className = 'format-label'
    label.textContent = format.label
    const detail = document.createElement('span')
    detail.className = 'format-detail'
    detail.textContent = format.detail
    meta.append(label, detail)
    button.append(iconWrap, meta)
    els.formatList.append(button)
  }

}

/* --------------------------------------------------------------- stage fit */

function fitStage(): void {
  const format = FORMAT_MAP[state.format] ?? FORMATS[0]
  const availW = els.previewWrap.clientWidth
  const availH = els.previewWrap.clientHeight
  if (availW < 4 || availH < 4) return
  const ratio = format.w / format.h
  let width = availW
  let height = width / ratio
  if (height > availH) {
    height = availH
    width = height * ratio
  }
  els.stage.style.width = `${Math.max(1, Math.floor(width))}px`
  els.stage.style.height = `${Math.max(1, Math.floor(height))}px`
}

/* --------------------------------------------------------------- examples */

function rebuildExamples(): void {
  els.examplesList.replaceChildren()
  const list: Example[] = EXAMPLES[state.mode] ?? []
  const current = cleanFormula(state.formula)
  for (const example of list) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'example-btn'
    button.dataset.example = example.id
    button.dataset.formula = example.formula
    const name = document.createElement('span')
    name.className = 'example-name'
    name.textContent = example.name
    const code = document.createElement('code')
    code.className = 'example-code'
    code.textContent = displayFormula(example.formula, example.mode)
    button.append(name, code)
    button.classList.toggle('is-active', cleanFormula(example.formula) === current)
    els.examplesList.append(button)
  }
}

function syncExamplesActive(): void {
  const current = cleanFormula(state.formula)
  for (const button of els.examplesList.querySelectorAll<HTMLButtonElement>('.example-btn')) {
    button.classList.toggle('is-active', cleanFormula(button.dataset.formula ?? '') === current)
  }
}

/* ----------------------------------------------------------- parameter UI */

function buildParamRows(): void {
  if (!compiled) return
  const rows = defsFor(state.defs, compiled.paramsUsed)
  const key = JSON.stringify([state.mode, compiled.paramsUsed, rows.map((r) => r.def)])
  if (key === paramRowsKey) return
  paramRowsKey = key
  els.paramList.replaceChildren()
  for (const { name, def } of rows) {
    const value = clamp(Number(state.params[name] ?? def.value), def.min, def.max)
    const row = document.createElement('div')
    row.className = 'param-row'
    row.dataset.param = name
    const label = document.createElement('label')
    label.className = 'param-key'
    label.htmlFor = `param-${name}`
    label.textContent = name
    const input = document.createElement('input')
    input.type = 'range'
    input.id = `param-${name}`
    input.min = String(def.min)
    input.max = String(def.max)
    input.step = String(def.step)
    input.value = String(value)
    input.setAttribute('aria-label', `Parameter ${name}`)
    const out = document.createElement('output')
    out.htmlFor = input.id
    out.textContent = fmtStep(value, def.step)
    row.append(label, input, out)
    els.paramList.append(row)
    setRangeFill(input, value)
  }
  els.paramEmpty.hidden = rows.length > 0 || !compiled
  els.resetParams.disabled = !compiled || rows.length === 0
}

function syncParamRows(): void {
  if (!compiled) return
  for (const row of els.paramList.querySelectorAll<HTMLElement>('.param-row')) {
    const name = row.dataset.param as ParamName
    const def = state.defs[name] ?? FALLBACK_DEF
    const input = row.querySelector<HTMLInputElement>('input')
    const out = row.querySelector<HTMLOutputElement>('output')
    if (!input || !out) continue
    const value = Number(state.params[name] ?? def.value)
    input.value = String(value)
    out.textContent = fmtStep(value, def.step)
    setRangeFill(input, value)
  }
}

/* ------------------------------------------------------------- control sync */

function autosizeFormula(): void {
  const el = els.formulaInput
  el.style.height = 'auto'
  const full = el.scrollHeight
  const limit = 170
  el.style.height = `${Math.min(limit, Math.max(42, full + 2))}px`
  el.style.overflowY = full + 2 > limit ? 'auto' : 'hidden'
}

function syncGalleryNav(): void {
  const track = els.galleryTrack
  const max = track.scrollWidth - track.clientWidth
  els.galleryPrev.disabled = track.scrollLeft <= 8
  els.galleryNext.disabled = track.scrollLeft >= max - 8
}

function stepGallery(direction: number): void {
  const track = els.galleryTrack
  const card = track.querySelector<HTMLElement>('.preset-card')
  const step = card ? card.getBoundingClientRect().width + 12 : 198
  track.scrollBy({ left: direction * step * 2.6, behavior: 'auto' })
}

function setRangeFill(input: HTMLInputElement, value: number): void {
  const min = Number(input.min)
  const max = Number(input.max)
  const pct = clamp(((value - min) / (max - min || 1)) * 100, 0, 100)
  input.style.setProperty('--p', `${pct.toFixed(2)}%`)
}

function syncRange(input: HTMLInputElement, output: HTMLOutputElement, value: number, text: string): void {
  input.value = String(value)
  output.textContent = text
  setRangeFill(input, value)
}

function currentTitle(): { title: string; eyebrow: string; blurb: string } {
  const preset = state.preset ? PRESET_MAP[state.preset] : undefined
  if (preset) {
    const index = PRESETS.findIndex((p) => p.id === preset.id)
    return { title: preset.name, eyebrow: `Preset ${pad2(index + 1)} / ${PRESETS.length}`, blurb: preset.blurb }
  }
  const palette = PALETTE_MAP[state.palette] ?? PALETTES[0]
  return {
    title: 'Custom piece',
    eyebrow: 'Your mix',
    blurb: `A ${MODES[state.mode].label.toLowerCase()} study in the ${palette.name} palette. Tweak it, or pick a preset for a new start.`,
  }
}

function modeHasSurfaceMaterial(mode: ModeId): boolean {
  return mode === 'surface' || mode === 'param' || mode === 'spherical' || mode === 'vector'
}

function syncExportButtons(): void {
  const locked = busy !== null || !compiled || !stage || previewFailed
  els.downloadPng.disabled = locked
  els.copyImage.disabled = locked
  els.copyLink.disabled = locked
  els.shareTop.disabled = locked
  els.surpriseTop.disabled = busy !== null
  const format = FORMAT_MAP[state.format] ?? FORMATS[0]
  els.downloadLabel.textContent = busy === 'png' ? `Rendering ${format.w} × ${format.h}...` : 'Download PNG'
  els.copyImage.querySelector('span')!.textContent = busy === 'copy' ? 'Preparing...' : 'Copy image'
  els.copyLink.querySelector('span')!.textContent = busy === 'copy' ? 'Preparing...' : 'Copy link'
}

function syncUI(): void {
  const meta = MODES[state.mode]
  const palette = PALETTE_MAP[state.palette] ?? PALETTES[0]
  const format = FORMAT_MAP[state.format] ?? FORMATS[0]
  const camera = state.camera
  const title = currentTitle()

  // Header and stage chrome
  els.nowEyebrow.textContent = title.eyebrow
  els.nowTitle.textContent = title.title
  els.nowBlurb.textContent = title.blurb
  els.stageTitle.textContent = title.title
  document.documentElement.dataset.format = format.id
  els.formatChip.textContent = `${format.label} · ${format.w} × ${format.h}`
  els.stage.style.background = cssBackground(palette, state.bgMode, state.bgColor)
  els.liveDot.classList.toggle('is-paused', !camera.autoRotate)
  els.motionLabel.textContent = camera.autoRotate ? 'Pause' : 'Play'
  els.motionToggle.setAttribute('aria-pressed', String(camera.autoRotate))
  els.motionToggle.setAttribute('aria-label', camera.autoRotate ? 'Pause auto rotation' : 'Play auto rotation')
  els.motionIcon.innerHTML = camera.autoRotate
    ? '<path d="M7 5v10M13 5v10" />'
    : '<path d="M7.5 5.5 14 10l-7 4.5z" fill="currentColor" stroke="none" />'

  // Gallery
  let activeCard: HTMLButtonElement | null = null
  for (const card of els.galleryTrack.querySelectorAll<HTMLButtonElement>('.preset-card')) {
    const active = card.dataset.preset === state.preset
    card.classList.toggle('is-active', active)
    card.setAttribute('aria-pressed', String(active))
    if (active) activeCard = card
  }
  if (state.preset !== lastActivePreset) {
    lastActivePreset = state.preset
    activeCard?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
    syncGalleryNav()
  }

  // Formula panel
  els.modeSelect.value = state.mode
  els.formulaLhs.textContent = meta.lhs
  if (document.activeElement !== els.formulaInput) els.formulaInput.value = state.formula
  autosizeFormula()
  els.formulaHint.textContent = meta.hint
  els.formulaHint.hidden = !!formulaError
  els.formulaError.hidden = !formulaError
  els.formulaError.textContent = formulaError
  els.formulaField.classList.toggle('is-invalid', !!formulaError)
  els.formulaInput.setAttribute('aria-invalid', String(!!formulaError))
  els.formulaInput.setAttribute('aria-describedby', formulaError ? 'formula-error' : 'formula-hint')
  syncExamplesActive()
  syncParamRows()
  if (!compiled) {
    els.paramEmpty.hidden = true
    els.resetParams.disabled = true
  }

  // Style panel: palettes, background, material
  for (const card of els.paletteGrid.querySelectorAll<HTMLButtonElement>('.palette-card')) {
    const active = card.dataset.palette === palette.id
    card.classList.toggle('is-active', active)
    card.setAttribute('aria-pressed', String(active))
  }
  for (const button of els.bgMode.querySelectorAll<HTMLButtonElement>('button')) {
    const active = button.dataset.bg === state.bgMode
    button.classList.toggle('is-active', active)
    button.setAttribute('aria-pressed', String(active))
  }
  els.bgSolidRow.hidden = state.bgMode !== 'solid'
  els.bgColor.value = state.bgColor
  els.bgColorValue.textContent = state.bgColor.toUpperCase()
  for (const button of els.materialList.querySelectorAll<HTMLButtonElement>('.chip-toggle')) {
    const active = button.dataset.material === state.material
    button.classList.toggle('is-active', active)
    button.setAttribute('aria-pressed', String(active))
  }

  // Which finish controls matter for this type of math
  const hasSurface = modeHasSurfaceMaterial(state.mode)
  const hasLine = state.mode === 'curve' || state.mode === 'polar' || (state.mode === 'surface' && state.contours > 0)
  els.materialSection.hidden = !hasSurface
  els.glowRow.hidden = !hasSurface
  els.contoursRow.hidden = state.mode !== 'surface'
  els.lineWidthRow.hidden = !hasLine
  els.lineWidthLabel.textContent = state.mode === 'surface' ? 'Contour width' : 'Line width'
  els.dotSizeRow.hidden = state.mode !== 'dots'
  els.fogRow.hidden = state.mode === 'polar'

  syncRange(els.glow, els.glowOut, state.glow, state.glow.toFixed(2))
  syncRange(els.bloom, els.bloomOut, state.bloom, state.bloom.toFixed(2))
  syncRange(els.fog, els.fogOut, state.fog, state.fog.toFixed(3))
  syncRange(els.contours, els.contoursOut, state.contours, state.contours > 0 ? String(state.contours) : 'Off')
  syncRange(els.lineWidth, els.lineWidthOut, state.lineWidth, state.lineWidth.toFixed(1))
  syncRange(els.dotSize, els.dotSizeOut, state.dotSize, state.dotSize.toFixed(2))

  // Camera
  syncRange(els.yaw, els.yawOut, camera.yaw, `${Math.round(camera.yaw)}°`)
  syncRange(els.pitch, els.pitchOut, camera.pitch, `${Math.round(camera.pitch)}°`)
  syncRange(els.zoom, els.zoomOut, camera.zoom, `${camera.zoom.toFixed(2)}×`)
  syncRange(els.fov, els.fovOut, camera.fov, `${Math.round(camera.fov)}°`)
  els.autoRotate.checked = camera.autoRotate
  els.speedRow.hidden = !camera.autoRotate
  syncRange(els.speed, els.speedOut, camera.speed, camera.speed.toFixed(2))
  const offsets = [-0.2, 0, 0.2]
  const nearest = offsets.reduce((best, value) => (Math.abs(value - camera.offset) < Math.abs(best - camera.offset) ? value : best), 0)
  for (const button of els.composition.querySelectorAll<HTMLButtonElement>('button')) {
    const active = Math.abs(Number(button.dataset.offset) - nearest) < 0.001
    button.classList.toggle('is-active', active)
    button.setAttribute('aria-pressed', String(active))
  }

  // Export
  for (const card of els.formatList.querySelectorAll<HTMLButtonElement>('.format-card')) {
    const active = card.dataset.format === format.id
    card.classList.toggle('is-active', active)
    card.setAttribute('aria-pressed', String(active))
  }
  syncExportButtons()
}

/* ------------------------------------------------------------ hash syncing */

function writeHashNow(): void {
  try {
    window.history.replaceState(null, '', buildShareUrl(state))
  } catch {
    /* A sandboxed frame might block history updates; sharing still copies the encoded URL. */
  }
}

function scheduleHash(): void {
  window.clearTimeout(hashTimer)
  hashTimer = window.setTimeout(writeHashNow, 180)
}

/* ------------------------------------------------------------- core refresh */

function compileCurrent(): void {
  const result = compileFormula(state.formula, state.mode)
  if (!result.ok) {
    compiled = null
    formulaError = result.message
    return
  }
  const test = testFormula(result.compiled, state.mode, state.ranges, state.params)
  if (!test.ok) {
    compiled = null
    formulaError = test.message
    return
  }
  compiled = result.compiled
  formulaError = ''
}

function refresh(options: { rebuildExamples?: boolean; hash?: boolean } = {}): void {
  compileCurrent()
  if (options.rebuildExamples) rebuildExamples()
  fitStage()
  if (compiled && stage) {
    try {
      stage.sync(state, compiled)
    } catch (error) {
      console.error('Modulo preview update failed:', error)
      showToast('The preview could not draw that. Try a different formula.')
    }
  }
  buildParamRows()
  syncUI()
  if (options.hash !== false) scheduleHash()
}

/* ------------------------------------------------------------ live camera */

function syncCameraFromView(): void {
  if (!stage || !compiled) return
  const live = stage.liveCamera(state)
  const next = stateWithLiveCamera(state, live)
  const changed = JSON.stringify(next.camera) !== JSON.stringify(state.camera)
  state = next
  if (!changed) return
  syncUI()
  writeHashNow()
}

function scheduleLiveSync(): void {
  window.clearTimeout(liveTimer)
  liveTimer = window.setTimeout(syncCameraFromView, 170)
}

function defaultCameraFor(target: AppState): CameraState {
  const preset = target.preset ? PRESET_MAP[target.preset] : undefined
  if (preset) {
    return { ...preset.style.camera, autoRotate: target.camera.autoRotate, speed: target.camera.speed }
  }
  const defaults: Record<ModeId, { yaw: number; pitch: number; zoom: number; fov: number }> = {
    surface: { yaw: 35, pitch: 34, zoom: 0.92, fov: 34 },
    param: { yaw: 28, pitch: 26, zoom: 0.86, fov: 36 },
    curve: { yaw: 24, pitch: 24, zoom: 0.94, fov: 36 },
    polar: { yaw: 5, pitch: 6, zoom: 0.92, fov: 32 },
    spherical: { yaw: 38, pitch: 24, zoom: 0.84, fov: 34 },
    vector: { yaw: 36, pitch: 36, zoom: 0.9, fov: 34 },
    dots: { yaw: 34, pitch: 31, zoom: 0.84, fov: 34 },
  }
  return { ...defaults[target.mode], offset: 0, autoRotate: target.camera.autoRotate, speed: target.camera.speed }
}

/* ------------------------------------------------------------- user actions */

function loadPreset(id: string): void {
  const preset: Preset | undefined = PRESET_MAP[id]
  if (!preset) return
  state = stateFromPreset(preset, state.format)
  if (prefersReducedMotion) state.camera.autoRotate = false
  setStatus('')
  refresh({ rebuildExamples: true })
}

function loadExample(example: Example): void {
  state = stateFromExample(example, state)
  setStatus('')
  refresh()
}

function surprise(): void {
  state = randomizeState(state)
  if (prefersReducedMotion) state.camera.autoRotate = false
  setStatus('')
  refresh({ rebuildExamples: true })
  showToast('A fresh mix. Surprise again any time.')
}

function setTab(tab: 'formula' | 'style' | 'export', focus = false): void {
  activeTab = tab
  for (const button of els.tabs) {
    const active = button.dataset.tab === tab
    button.classList.toggle('is-active', active)
    button.setAttribute('aria-selected', String(active))
    button.tabIndex = active ? 0 : -1
    if (active && focus) button.focus()
  }
  for (const panel of els.panels) {
    const active = panel.dataset.panel === tab
    panel.classList.toggle('is-active', active)
    panel.hidden = !active
  }
}

async function shareLink(): Promise<void> {
  if (!compiled || previewFailed) {
    showToast('Fix the formula before sharing.')
    return
  }
  if (stage) {
    state = stateWithLiveCamera(state, stage.liveCamera(state))
    syncUI()
  }
  writeHashNow()
  const url = buildShareUrl(state)
  try {
    await copyText(url)
    showToast('Link copied. It opens this exact look.')
    if (activeTab === 'export') setStatus('Link copied. It opens this exact look.')
  } catch {
    showToast('The browser blocked the clipboard. Copy the address bar instead.')
  }
}

async function makePng(snapshot: AppState): Promise<{ blob: Blob; format: FormatDef }> {
  if (!stage) throw new Error('The preview is not ready yet.')
  const { blob, format } = await stage.renderExport(snapshot, snapshot.format)
  const final = await compositePng(blob, snapshot, format)
  return { blob: final, format }
}

async function downloadPng(): Promise<void> {
  if (busy) return
  if (!compiled || !stage || previewFailed) {
    showToast('Fix the formula before exporting.')
    return
  }
  const snapshot = state
  busy = 'png'
  syncExportButtons()
  setStatus('Rendering at full size. This can take a few seconds.')
  try {
    const { blob, format } = await makePng(snapshot)
    downloadBlob(blob, exportName(snapshot, format, 'png'))
    setStatus(`PNG saved at ${format.w} × ${format.h}. Check your downloads.`)
    showToast('PNG downloaded')
  } catch (error) {
    console.error(error)
    const message = error instanceof Error ? error.message : 'Unknown error'
    setStatus(`Export failed. ${message}`)
    showToast('The export did not finish. Try a smaller size.')
  } finally {
    busy = null
    syncExportButtons()
  }
}

async function copyImage(): Promise<void> {
  if (busy) return
  if (!compiled || !stage || previewFailed) {
    showToast('Fix the formula before copying an image.')
    return
  }
  const snapshot = state
  busy = 'copy'
  syncExportButtons()
  setStatus('Preparing the image for the clipboard...')
  try {
    const { blob, format } = await makePng(snapshot)
    await copyBlob(blob)
    setStatus(`Image copied at ${format.w} × ${format.h}. Paste it into a chat or a document.`)
    showToast('Image copied')
  } catch (error) {
    console.error(error)
    const message = error instanceof Error ? error.message : 'Unknown error'
    setStatus(`Copy failed. ${message}`)
    showToast('Copy failed. Use Download PNG instead.')
  } finally {
    busy = null
    syncExportButtons()
  }
}

/* ---------------------------------------------------------------- listeners */

function bindEvents(): void {
  // Tabs
  for (const button of els.tabs) {
    button.addEventListener('click', () => setTab(button.dataset.tab as 'formula' | 'style' | 'export'))
    button.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      const index = els.tabs.indexOf(button)
      const next = els.tabs[(index + (event.key === 'ArrowRight' ? 1 : els.tabs.length - 1)) % els.tabs.length]
      setTab(next.dataset.tab as 'formula' | 'style' | 'export', true)
    })
  }

  // Presets and examples (delegated)
  els.galleryTrack.addEventListener('click', (event) => {
    const card = (event.target as HTMLElement).closest<HTMLButtonElement>('.preset-card')
    if (card?.dataset.preset) loadPreset(card.dataset.preset)
  })
  els.galleryPrev.addEventListener('click', () => stepGallery(-1))
  els.galleryNext.addEventListener('click', () => stepGallery(1))
  els.galleryTrack.addEventListener('scroll', syncGalleryNav, { passive: true })
  window.addEventListener('resize', syncGalleryNav)
  els.galleryTrack.addEventListener('wheel', (event) => {
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
    const track = els.galleryTrack
    const max = track.scrollWidth - track.clientWidth
    if (max <= 0) return
    if ((track.scrollLeft <= 0 && event.deltaY < 0) || (track.scrollLeft >= max - 1 && event.deltaY > 0)) return
    event.preventDefault()
    track.scrollLeft += event.deltaY
  }, { passive: false })
  els.examplesList.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('.example-btn')
    const example = EXAMPLES[state.mode]?.find((e) => e.id === button?.dataset.example)
    if (example) loadExample(example)
  })

  // Mode menu
  els.modeSelect.addEventListener('change', () => {
    const mode = els.modeSelect.value as ModeId
    const example = EXAMPLES[mode]?.[0]
    if (!example) return
    const next = stateFromExample(example, state)
    state = { ...next, camera: defaultCameraFor(next) }
    setStatus('')
    refresh({ rebuildExamples: true })
  })

  // Formula editor
  els.formulaInput.addEventListener('input', () => {
    state = { ...state, formula: els.formulaInput.value, preset: undefined }
    refresh()
  })
  els.copyFormula.addEventListener('click', async () => {
    try {
      await copyText(displayFormula(state.formula, state.mode))
      showToast('Formula copied')
    } catch {
      showToast('The browser blocked the clipboard.')
    }
  })

  // Parameter sliders
  els.paramList.addEventListener('input', (event) => {
    const input = event.target as HTMLInputElement
    if (input.type !== 'range') return
    const name = input.closest<HTMLElement>('.param-row')?.dataset.param as ParamName | undefined
    if (!name) return
    state = { ...state, params: { ...state.params, [name]: Number(input.value) } }
    refresh()
  })
  els.resetParams.addEventListener('click', () => {
    if (!compiled) return
    const params = { ...state.params }
    for (const name of compiled.paramsUsed) params[name] = (state.defs[name] ?? FALLBACK_DEF).value
    state = { ...state, params }
    refresh()
  })

  // Palette and background
  els.paletteGrid.addEventListener('click', (event) => {
    const card = (event.target as HTMLElement).closest<HTMLButtonElement>('.palette-card')
    const id = card?.dataset.palette
    if (!id || !PALETTE_MAP[id]) return
    const palette = PALETTE_MAP[id]
    state = { ...state, palette: id, bgColor: state.bgMode === 'solid' ? palette.bg[1] : state.bgColor }
    refresh()
  })
  els.bgMode.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button')
    const mode = button?.dataset.bg
    if (mode !== 'gradient' && mode !== 'solid') return
    state = { ...state, bgMode: mode }
    refresh()
  })
  els.bgColor.addEventListener('input', () => {
    state = { ...state, bgColor: els.bgColor.value }
    refresh()
  })

  // Material chips
  els.materialList.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('.chip-toggle')
    if (!button?.dataset.material) return
    state = { ...state, material: button.dataset.material }
    refresh()
  })

  // Style sliders
  const styleSliders: Array<[HTMLInputElement, 'glow' | 'bloom' | 'fog' | 'contours' | 'lineWidth' | 'dotSize']> = [
    [els.glow, 'glow'], [els.bloom, 'bloom'], [els.fog, 'fog'], [els.contours, 'contours'], [els.lineWidth, 'lineWidth'], [els.dotSize, 'dotSize'],
  ]
  for (const [input, key] of styleSliders) {
    input.addEventListener('input', () => {
      state = { ...state, [key]: Number(input.value) }
      refresh()
    })
  }

  // Camera sliders, composition, motion
  const cameraSliders: Array<[HTMLInputElement, 'yaw' | 'pitch' | 'zoom' | 'fov' | 'speed']> = [
    [els.yaw, 'yaw'], [els.pitch, 'pitch'], [els.zoom, 'zoom'], [els.fov, 'fov'], [els.speed, 'speed'],
  ]
  for (const [input, key] of cameraSliders) {
    input.addEventListener('input', () => {
      state = { ...state, camera: { ...state.camera, [key]: Number(input.value) } }
      refresh()
    })
  }
  els.composition.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button')
    if (!button?.dataset.offset) return
    state = { ...state, camera: { ...state.camera, offset: Number(button.dataset.offset) } }
    refresh()
  })
  els.autoRotate.addEventListener('change', () => {
    state = { ...state, camera: { ...state.camera, autoRotate: els.autoRotate.checked } }
    refresh()
  })
  els.motionToggle.addEventListener('click', () => {
    state = { ...state, camera: { ...state.camera, autoRotate: !state.camera.autoRotate } }
    refresh()
  })
  els.resetView.addEventListener('click', () => {
    state = { ...state, camera: defaultCameraFor(state) }
    refresh()
    showToast('View reset')
  })

  // Format cards
  els.formatList.addEventListener('click', (event) => {
    const card = (event.target as HTMLElement).closest<HTMLButtonElement>('.format-card')
    const id = card?.dataset.format
    if (!id || !FORMAT_MAP[id] || id === state.format) return
    state = { ...state, format: id }
    setStatus('')
    refresh()
  })

  // Export actions
  els.downloadPng.addEventListener('click', () => { void downloadPng() })
  els.copyImage.addEventListener('click', () => { void copyImage() })
  els.copyLink.addEventListener('click', () => { void shareLink() })
  els.shareTop.addEventListener('click', () => { void shareLink() })
  els.surpriseTop.addEventListener('click', surprise)

  // Orbit and zoom change the live camera: reflect them in the controls and the address bar.
  els.previewWrap.addEventListener('pointerup', scheduleLiveSync)
  els.previewWrap.addEventListener('pointercancel', scheduleLiveSync)
  els.previewWrap.addEventListener('wheel', scheduleLiveSync, { passive: true })

  // A pasted or edited hash in the same tab loads that piece.
  window.addEventListener('hashchange', () => {
    if (!window.location.hash) return
    const fromHash = decodeState(window.location.hash, state.format)
    if (!fromHash) {
      showToast('That link could not be read. Check that the full link was copied.')
      return
    }
    state = fromHash
    if (prefersReducedMotion) state.camera.autoRotate = false
    setStatus('')
    refresh({ rebuildExamples: true, hash: false })
    showToast('Shared piece loaded')
  })

  // Re-fit the stage when the window changes size. The stage keeps the export aspect.
  new ResizeObserver(() => fitStage()).observe(els.previewWrap)
}

/* -------------------------------------------------------------------- boot */

function boot(): void {
  buildStaticUI()
  bindEvents()
  setTab('formula')
  fitStage()
  syncGalleryNav()

  try {
    stage = new BackgroundStage(els.preview, els.stage, els.exportCanvas)
    stage.view.canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault()
      previewFailed = true
      els.stageError.hidden = false
      syncUI()
    })
  } catch (error) {
    console.error('Modulo could not start the WebGL preview:', error)
    stage = null
    previewFailed = true
    els.stageError.hidden = false
    els.stageLoading.classList.add('is-hidden')
  }

  rebuildExamples()
  refresh({ hash: !thumbMode })

  if (stage) {
    requestAnimationFrame(() => requestAnimationFrame(() => els.stageLoading.classList.add('is-hidden')))
    let resizeFrame = 0
    window.addEventListener('resize', () => {
      cancelAnimationFrame(resizeFrame)
      resizeFrame = requestAnimationFrame(() => fitStage())
    })
  }

  if (loadedFromHash && !thumbMode) showToast('Shared piece loaded')
  else if (window.location.hash && !loadedFromHash && !thumbMode) showToast('That link could not be read. Starting with Tidal Bloom.')
}

// Expose a small, read-only debug surface for checks and curious people.
Object.defineProperty(window, 'modulo', {
  value: {
    getState: () => state,
    getShareUrl: () => buildShareUrl(state),
    getHash: () => encodeState(state),
    getError: () => formulaError,
    getStage: () => stage,
  },
  configurable: false,
  writable: false,
})

boot()
