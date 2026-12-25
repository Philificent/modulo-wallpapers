import { Box3, DirectionalLight, HemisphereLight, PerspectiveCamera, View } from 'phoria2'
import { chart, type Chart } from 'phoria2/charts'
import { EXPORT_REFERENCE_WIDTH, FORMATS, FORMAT_MAP, MATERIALS, MATERIAL_MAP, MODES, PALETTES, PALETTE_MAP } from './catalog'
import { makeRun, type CompiledFormula } from './formula'
import type { AppState, FormatDef, MaterialDef, ModeId, Palette, Params, Ranges } from './types'

const DEG = Math.PI / 180
const DOT_GRID = 25

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Extra camera distance for an off-center piece, so it fits inside the remaining space. */
function offsetFactor(offset: number, aspect: number): number {
  const amount = Math.min(0.35, Math.abs(offset))
  if (amount < 0.001) return 1
  return aspect < 1.2 ? 1 / (1 - 2 * amount) : 1 + amount * 1.15
}

/** Bloom on light palettes is scaled down, so bright colors keep their depth instead of washing out. */
function bloomSettings(bloom: number, dark: boolean): { strength: number; radius: number; threshold: number } | false {
  const strength = bloom * (dark ? 1 : 0.35)
  return strength > 0.001 ? { strength, radius: 0.72, threshold: dark ? 0.55 : 0.93 } : false
}

function baseRange(ranges: Ranges, key: keyof Ranges, fallback: [number, number]): [number, number] {
  return ranges[key] ?? fallback
}

function buildDots(compiled: CompiledFormula, state: AppState): Array<{ x: number; y: number; z: number }> {
  const meta = MODES.dots
  const [x0, x1] = baseRange(state.ranges, 'x', meta.defaults.x!)
  const [z0, z1] = baseRange(state.ranges, 'z', meta.defaults.z!)
  const run = makeRun(compiled, 'dots')
  const rows: Array<{ x: number; y: number; z: number }> = []
  for (let j = 0; j < DOT_GRID; j++) {
    const z = z0 + ((z1 - z0) * j) / (DOT_GRID - 1)
    for (let i = 0; i < DOT_GRID; i++) {
      const x = x0 + ((x1 - x0) * i) / (DOT_GRID - 1)
      rows.push({ x, y: run(x, z, state.params) as number, z })
    }
  }
  return rows
}

function shiftFormula(run: ReturnType<typeof makeRun>, mode: ModeId): (...args: any[]) => any {
  if (mode === 'vector') return (x: number, y: number, z: number, p: Params) => run(x, y, z, p)
  if (mode === 'curve' || mode === 'polar') return (a: number, p: Params) => run(a, p)
  return (a: number, b: number, p: Params) => run(a, b, p)
}

function formatColor(state: AppState, palette: Palette): { field: string; scale: { range: string[] } } {
  if (state.mode === 'curve' || state.mode === 'polar') {
    return { field: MODES[state.mode].colorField, scale: { range: [...palette.line] } }
  }
  return { field: MODES[state.mode].colorField, scale: { range: [...palette.stops] } }
}

function contourSpec(state: AppState, palette: Palette): Record<string, unknown> | undefined {
  if (state.mode !== 'surface' || state.contours < 1) return undefined
  return { count: state.contours, place: 'surface', color: palette.ink }
}

function plotSpec(state: AppState, compiled: CompiledFormula, palette: Palette, withData: boolean, instant: boolean): Record<string, any> {
  const meta = MODES[state.mode]
  const run = makeRun(compiled, state.mode)
  const fn = shiftFormula(run, state.mode)
  const params = state.params
  const color = formatColor(state, palette)
  const common = {
    params,
    samples: 88,
    color,
    frame: false,
    legend: false,
    tooltip: false,
    transition: instant ? false : { duration: 0.5, ease: 'inOut' },
  }
  switch (state.mode) {
    case 'surface':
      return {
        ...common,
        mark: 'surface',
        fn,
        x: baseRange(state.ranges, 'x', meta.defaults.x!),
        z: baseRange(state.ranges, 'z', meta.defaults.z!),
        samples: 92,
        contours: contourSpec(state, palette),
      }
    case 'param':
      return {
        ...common,
        mark: 'surface',
        fn,
        u: baseRange(state.ranges, 'u', meta.defaults.u!),
        v: baseRange(state.ranges, 'v', meta.defaults.v!),
        samples: 88,
      }
    case 'curve':
      return {
        ...common,
        mark: 'curve',
        fn,
        t: baseRange(state.ranges, 't', meta.defaults.t!),
        samples: 720,
        size: 4,
      }
    case 'polar':
      return {
        ...common,
        mark: 'curve',
        coords: 'polar',
        fn,
        theta: baseRange(state.ranges, 'theta', meta.defaults.theta!),
        samples: 820,
        size: 4,
      }
    case 'spherical':
      return {
        ...common,
        mark: 'surface',
        coords: 'spherical',
        fn,
        theta: baseRange(state.ranges, 'theta', meta.defaults.theta!),
        phi: baseRange(state.ranges, 'phi', meta.defaults.phi!),
        samples: [96, 64],
      }
    case 'vector':
      return {
        ...common,
        mark: 'vector',
        fn,
        x: baseRange(state.ranges, 'x', meta.defaults.x!),
        z: baseRange(state.ranges, 'z', meta.defaults.z!),
        samples: [15, 15],
      }
    case 'dots': {
      const xr = baseRange(state.ranges, 'x', meta.defaults.x!)
      const zr = baseRange(state.ranges, 'z', meta.defaults.z!)
      return {
        mark: 'point',
        ...(withData ? { data: buildDots(compiled, state) } : {}),
        x: { field: 'x', scale: { domain: xr, nice: false } },
        z: { field: 'z', scale: { domain: zr, nice: false } },
        y: 'y',
        color: { field: 'y', scale: { range: [...palette.line] } },
        size: state.dotSize,
        box: [10, 4.2, 10],
        frame: false,
        legend: false,
        tooltip: false,
        transition: false,
      }
    }
  }
}

function updateSpec(state: AppState, compiled: CompiledFormula, palette: Palette): Record<string, any> {
  const meta = MODES[state.mode]
  if (state.mode === 'dots') {
    return {
      data: buildDots(compiled, state),
      size: state.dotSize,
      color: palette.accent,
      x: { field: 'x', scale: { domain: baseRange(state.ranges, 'x', meta.defaults.x!), nice: false } },
      z: { field: 'z', scale: { domain: baseRange(state.ranges, 'z', meta.defaults.z!), nice: false } },
      transition: false,
    }
  }
  const run = makeRun(compiled, state.mode)
  const fn = shiftFormula(run, state.mode)
  const params = state.params
  const color = formatColor(state, palette)
  switch (state.mode) {
    case 'surface':
      return {
        fn, params, color,
        x: baseRange(state.ranges, 'x', meta.defaults.x!),
        z: baseRange(state.ranges, 'z', meta.defaults.z!),
        contours: contourSpec(state, palette),
      }
    case 'param':
      return {
        fn, params, color,
        u: baseRange(state.ranges, 'u', meta.defaults.u!),
        v: baseRange(state.ranges, 'v', meta.defaults.v!),
      }
    case 'curve':
      return { fn, params, color, t: baseRange(state.ranges, 't', meta.defaults.t!) }
    case 'polar':
      return { fn, params, color, theta: baseRange(state.ranges, 'theta', meta.defaults.theta!) }
    case 'spherical':
      return {
        fn, params, color,
        theta: baseRange(state.ranges, 'theta', meta.defaults.theta!),
        phi: baseRange(state.ranges, 'phi', meta.defaults.phi!),
      }
    case 'vector':
      return {
        fn, params, color,
        x: baseRange(state.ranges, 'x', meta.defaults.x!),
        z: baseRange(state.ranges, 'z', meta.defaults.z!),
      }
  }
}

export class BackgroundStage {
  readonly view: View
  plot: Chart | null = null
  private plotMode: ModeId | null = null
  private state!: AppState
  private prevPlotKey = ''
  private prevStyleKey = ''
  private prevEnvKey = ''
  private prevCameraKey = ''
  private prevCamera: AppState['camera'] | null = null
  private baseKey = ''
  private baseDistance = 10
  private center: [number, number, number] = [5, 2, 5]
  private hemi: HemisphereLight
  private keyLight: DirectionalLight
  private rimLight: DirectionalLight
  private stageEl: HTMLElement
  private exportCanvas: HTMLCanvasElement
  private exportView: View | null = null
  private exportSize = ''
  private exportBloom = ''
  private disposed = false
  private fitToken = 0
  private fitObserver: ResizeObserver | null = null

  constructor(canvas: HTMLCanvasElement, stageEl: HTMLElement, exportCanvas: HTMLCanvasElement) {
    this.stageEl = stageEl
    this.exportCanvas = exportCanvas
    this.view = new View({
      canvas,
      orbit: {
        autoRotate: false,
        pan: false,
        zoom: true,
        inertia: 0.82,
        smoothing: 0.07,
        zoomSpeed: 0.09,
        minDistance: 0.5,
        maxDistance: 240,
        minPitch: -8 * DEG,
        maxPitch: 87 * DEG,
      },
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      antialias: true,
      fxaa: true,
      autoLight: false,
      labels: false,
      keyboard: true,
      description: 'Live wallpaper preview. Drag to orbit and scroll to zoom.',
      bloom: { strength: 0.75, radius: 0.72, threshold: 0.55 },
      toneMapping: 'neutral',
      camera: { position: [12, 8, 12], target: [5, 2, 5], fov: 34 },
    })
    const { scene } = this.view
    scene.environment = 'studio'
    scene.environmentIntensity = 0.6
    this.hemi = scene.add(new HemisphereLight({ sky: '#ffffff', ground: '#0b0d14', intensity: 0.75 })) as HemisphereLight
    this.keyLight = scene.add(new DirectionalLight({ direction: [-0.55, -0.9, -0.45], intensity: 2.6, color: '#ffffff' })) as DirectionalLight
    this.rimLight = scene.add(new DirectionalLight({ direction: [0.8, 0.22, 0.65], intensity: 1.2, color: '#ffffff' })) as DirectionalLight
    this.view.start()
    // The stage can settle after the first sync (fonts, layout, window resize), so refit when it does.
    this.fitObserver = new ResizeObserver(() => this.scheduleFit())
    this.fitObserver.observe(stageEl)
  }

  private palette(state: AppState): Palette {
    return PALETTE_MAP[state.palette] ?? PALETTES[0]
  }

  private material(state: AppState): MaterialDef {
    return MATERIAL_MAP[state.material] ?? MATERIALS[0]
  }

  private format(state: AppState): FormatDef {
    return FORMAT_MAP[state.format] ?? FORMATS[0]
  }

  private lineScale(formatWidthOverride?: number): number {
    const width = formatWidthOverride ?? this.stageEl.clientWidth ?? EXPORT_REFERENCE_WIDTH
    if (formatWidthOverride) return formatWidthOverride / EXPORT_REFERENCE_WIDTH
    return clamp(width / EXPORT_REFERENCE_WIDTH, 0.58, 1.35)
  }

  /** Sync every visual part with the state. Formula must already be validated and compiled. */
  sync(state: AppState, compiled: CompiledFormula): void {
    if (this.disposed) return
    const palette = this.palette(state)
    const plotKey = JSON.stringify([
      state.mode, state.formula, state.params, state.ranges, state.colorField, state.palette, state.mode === 'surface' ? state.contours : 0,
    ])
    const styleKey = JSON.stringify([
      state.mode, state.palette, state.material, state.glow, state.lineWidth, state.dotSize, state.mode === 'surface' ? state.contours : 0,
    ])
    const envKey = JSON.stringify([state.palette, state.bloom, state.fog])
    const cameraKey = `${state.format}|${JSON.stringify(state.camera)}`
    const plotChanged = plotKey !== this.prevPlotKey
    const styleChanged = styleKey !== this.prevStyleKey
    const envChanged = envKey !== this.prevEnvKey
    const cameraChanged = cameraKey !== this.prevCameraKey
    const newPlot = !this.plot || this.plotMode !== state.mode
    const baseKey = `${state.format}|${state.camera.fov}|${state.mode}|${state.formula}|${JSON.stringify(state.ranges)}`
    const baseChanged = baseKey !== this.baseKey
    this.state = state

    if (newPlot) {
      if (this.plot) {
        this.plot.removeFromParent()
        this.plot.dispose()
      }
      // Presets open in their final pose; only parameter changes animate.
      const spec = plotSpec(state, compiled, palette, true, true)
      this.plot = this.view.scene.add(chart(spec)) as Chart
      this.plotMode = state.mode
    } else if (plotChanged) {
      this.plot!.update({ ...updateSpec(state, compiled, palette), ...(baseChanged ? { transition: false } : {}) })
    }
    if (newPlot || plotChanged || styleChanged) this.applyStyles(state)

    if (newPlot || envChanged) {
      this.applyEnvironment(state, palette)
      this.view.description = `Live wallpaper preview. ${MODES[state.mode].label}. Drag to orbit, scroll to zoom, or use the Style controls.`
    }

    if (newPlot || baseChanged) {
      this.baseKey = baseKey
      this.scheduleFit()
    } else if (cameraChanged) {
      const keepAngles = !!this.prevCamera && this.prevCamera.yaw === state.camera.yaw && this.prevCamera.pitch === state.camera.pitch
      this.applyCamera(state, keepAngles)
    }

    this.prevPlotKey = plotKey
    this.prevStyleKey = styleKey
    this.prevEnvKey = envKey
    this.prevCameraKey = cameraKey
    this.prevCamera = { ...state.camera }
  }

  private applyEnvironment(state: AppState, palette: Palette): void {
    const dark = palette.tone === 'Dark'
    this.view.bloom = bloomSettings(state.bloom, dark)
    this.view.scene.fog = state.fog > 0.0015 ? { color: palette.fog, density: state.fog } : null
    this.hemi.sky = dark ? '#f4f1ff' : '#ffffff'
    this.hemi.ground = palette.bg[1]
    this.hemi.intensity = dark ? 0.5 : 0.5
    this.keyLight.intensity = dark ? 1.9 : 1.45
    this.keyLight.color = '#ffffff'
    this.rimLight.intensity = dark ? 1 : 0.4
    this.rimLight.color = dark ? palette.stops[3] : '#ffffff'
    this.view.scene.environmentIntensity = dark ? 0.46 : 0.34
    this.view.invalidate()
  }

  private setSurfaceMaterial(material: any, def: MaterialDef, palette: Palette, glow: number): void {
    material.roughness = def.roughness
    material.metalness = def.metalness
    material.clearcoat = def.clearcoat
    material.clearcoatRoughness = def.clearcoatRoughness
    material.sheen = def.sheen
    material.sheenColor = '#ffffff'
    material.emissive = palette.stops[3]
    material.emissiveIntensity = Math.max(0, glow)
    material.vertexColors = true
    material.opacity = 1
    material.depthWrite = true
  }

  /** Apply palette and material controls to the chart's marks. */
  private applyStyles(state: AppState, lineWidthOverride?: number): void {
    const marks = (this.plot as any)?.marks as any[] | undefined
    if (!marks || !marks.length) return
    const palette = this.palette(state)
    const material = this.material(state)
    const scale = this.lineScale(lineWidthOverride)
    switch (state.mode) {
      case 'surface':
      case 'param':
      case 'spherical': {
        this.setSurfaceMaterial(marks[0].material, material, palette, state.glow)
        if (state.mode === 'surface' && marks[1] && state.contours > 0) {
          const mat = marks[1].material
          mat.color = palette.ink
          mat.opacity = 0.8
          mat.width = Math.max(1, state.lineWidth * scale * 0.62)
        }
        break
      }
      case 'vector': {
        this.setSurfaceMaterial(marks[0].material, material, palette, state.glow * 1.25)
        break
      }
      case 'curve':
      case 'polar': {
        const mat = marks[0].material
        mat.width = Math.max(1, state.lineWidth * scale)
        mat.blending = palette.tone === 'Dark' ? 'additive' : 'normal'
        mat.opacity = 1
        break
      }
      case 'dots': {
        const mat = marks[0].material
        mat.size = state.dotSize
        mat.blending = palette.tone === 'Dark' ? 'additive' : 'normal'
        mat.opacity = 1
        break
      }
    }
  }

  /** Fit a few frames later, once the chart and the stage layout have settled. */
  private scheduleFit(): void {
    const token = ++this.fitToken
    let done = false
    const run = () => {
      if (done || this.disposed || token !== this.fitToken) return
      done = true
      this.fitCamera()
    }
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(run)))
    window.setTimeout(run, 160)
  }

  private fitCamera(): void {
    if (!this.plot) return
    const state = this.state
    this.view.resize()
    const cam = this.view.camera as PerspectiveCamera
    cam.fov = state.camera.fov
    ;(cam as any).updateProjectionMatrix?.()
    // Center on the chosen angle, then step back as far as the widest point of the full orbit needs.
    // Frame the plot's world-space bounds: point and line marks fit tighter from raw points than from their box.
    const yaw = state.camera.yaw * DEG
    const pitch = state.camera.pitch * DEG
    const padding = MODES[state.mode].framePadding
    const bounds = this.plot.bounds
    const box = new Box3(
      [bounds.min.x, bounds.min.y, bounds.min.z],
      [bounds.max.x, bounds.max.y, bounds.max.z],
    )
    const frameAt = (angle: number) => {
      const direction: [number, number, number] = [
        Math.cos(pitch) * Math.sin(angle), Math.sin(pitch), Math.cos(pitch) * Math.cos(angle),
      ]
      this.view.frame(box, { padding, direction })
    }
    frameAt(yaw)
    const controls = this.view.controls
    if (!controls) return
    const anchor = controls.target as any
    // Orbit around the box's own vertical axis. A perspective-shifted target would turn with the camera
    // and drift the piece sideways halfway round the loop. Only the fitted height is kept.
    const mid = box.getCenter()
    const center: [number, number, number] = [mid.x, anchor[1] ?? anchor.y ?? mid.y, mid.z]
    let baseDistance = controls.spherical.distance
    for (let step = 30; step < 360; step += 30) {
      frameAt(yaw + step * DEG)
      if (!this.view.controls) return
      baseDistance = Math.max(baseDistance, this.view.controls.spherical.distance)
    }
    this.baseDistance = baseDistance
    this.center = center
    this.baseKey = `${state.format}|${state.camera.fov}|${state.mode}|${state.formula}|${JSON.stringify(state.ranges)}`
    this.applyCamera(state, false)
  }

  private applyCamera(state: AppState, keepLiveAngles: boolean): void {
    const controls = this.view.controls
    if (!controls) return
    const live = controls.spherical
    const yaw = keepLiveAngles ? live.yaw : state.camera.yaw * DEG
    const pitch = keepLiveAngles ? live.pitch : state.camera.pitch * DEG
    const format = this.format(state)
    const aspect = format.w / format.h
    // Off-center composition also steps back, so the whole piece stays in frame beside the empty space.
    // Portrait frames need more room because the subject already fills the narrow width.
    const offset = state.camera.offset
    const distance = this.baseDistance * state.camera.zoom * offsetFactor(offset, aspect)
    const visibleWidth = 2 * distance * Math.tan((state.camera.fov * DEG) / 2) * aspect
    const shift = -offset * visibleWidth
    controls.target.set(this.center[0] + shift, this.center[1], this.center[2])
    controls.spherical = { yaw, pitch, distance }
    controls.autoRotate = state.camera.autoRotate && !this.view.reducedMotion ? state.camera.speed : false
    this.view.invalidate()
  }

  /** Current live orbit, for sharing a link that opens at the angle on screen. */
  liveCamera(state: AppState): AppState['camera'] {
    const controls = this.view.controls
    if (!controls) return { ...state.camera }
    const s = controls.spherical
    let yaw = (s.yaw / DEG) % 360
    if (yaw > 180) yaw -= 360
    if (yaw < -180) yaw += 360
    return {
      ...state.camera,
      yaw: Math.round(yaw * 10) / 10,
      pitch: Math.round((s.pitch / DEG) * 10) / 10,
      zoom: Math.round(clamp(s.distance / (this.baseDistance * offsetFactor(state.camera.offset, this.format(state).w / this.format(state).h)), 0.45, 2.2) * 100) / 100,
    }
  }

  /** Reset only the camera, keeping the subject's fit and the user's chosen look. */
  resetView(state: AppState, presetCamera?: AppState['camera']): void {
    this.state = presetCamera ? { ...state, camera: { ...presetCamera } } : { ...state }
    this.fitCamera()
    if (presetCamera) this.prevCamera = { ...presetCamera }
  }

  /* ---------------------------------------------------------------- export */

  private async prepareExportView(state: AppState, format: FormatDef): Promise<View> {
    const palette = this.palette(state)
    const cssW = format.w / 2
    const cssH = format.h / 2
    this.exportCanvas.style.width = `${cssW}px`
    this.exportCanvas.style.height = `${cssH}px`
    const bloom = bloomSettings(state.bloom, palette.tone === 'Dark')
    const sizeKey = `${cssW}x${cssH}`
    if (!this.exportView) {
      this.exportView = new View({
        canvas: this.exportCanvas,
        scene: this.view.scene,
        camera: { position: [12, 8, 12], target: [5, 2, 5], fov: state.camera.fov },
        labels: false,
        orbit: false,
        autoLight: false,
        keyboard: false,
        fxaa: true,
        antialias: true,
        pixelRatio: 2,
        renderMode: 'manual',
        bloom,
      })
      this.exportSize = sizeKey
      this.exportBloom = JSON.stringify(bloom)
    } else {
      if (this.exportSize !== sizeKey) {
        this.exportSize = sizeKey
      }
      const bloomKey = JSON.stringify(bloom)
      if (this.exportBloom !== bloomKey) {
        this.exportView.bloom = bloom
        this.exportBloom = bloomKey
      }
    }
    // Let the ResizeObserver in the export View catch the new CSS size.
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    const src = this.view.camera as any
    const dst = this.exportView.camera as any
    dst.position.set(src.position[0], src.position[1], src.position[2])
    dst.target = [src.target[0], src.target[1], src.target[2]]
    dst.fov = src.fov
    dst.updateProjectionMatrix?.()
    this.exportView.invalidate()
    return this.exportView
  }

  /** Render the current camera and scene at the target PNG size. The WebGL canvas stays transparent. */
  async renderExport(state: AppState, formatId: string): Promise<{ blob: Blob; format: FormatDef }> {
    const format = FORMAT_MAP[formatId] ?? FORMATS[0]
    const view = await this.prepareExportView(state, format)
    const samples = format.w >= 3500 ? 3 : 4
    this.applyStyles(state, format.w / EXPORT_REFERENCE_WIDTH)
    try {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      const blob = await view.toImage({ width: format.w, height: format.h, samples, labels: false, type: 'image/png' })
      return { blob, format }
    } finally {
      this.applyStyles(state)
      this.view.invalidate()
    }
  }

  dispose(): void {
    this.disposed = true
    this.fitToken++
    this.fitObserver?.disconnect()
    this.exportView?.dispose()
    this.plot?.dispose()
    this.view.dispose()
  }
}

