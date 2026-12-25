export type ModeId = 'surface' | 'param' | 'curve' | 'polar' | 'spherical' | 'vector' | 'dots'
export type ParamName = 'a' | 'b' | 'c' | 'd'
export type Params = Record<ParamName, number>
export type ParamDefs = Partial<Record<ParamName, ParamDef>>
export type BgMode = 'gradient' | 'solid'

export interface ParamDef {
  min: number
  max: number
  step: number
  value: number
}

export type Range = [number, number]
export type RangeName = 'x' | 'z' | 'u' | 'v' | 't' | 'theta' | 'phi' | 'y'
export type Ranges = Partial<Record<RangeName, Range>>

export interface CameraState {
  yaw: number
  pitch: number
  zoom: number
  fov: number
  /** Horizontal shift of the subject, as a share of frame width. Negative is left. */
  offset: number
  autoRotate: boolean
  speed: number
}

export interface AppState {
  v: 1
  preset?: string
  mode: ModeId
  formula: string
  params: Params
  defs: ParamDefs
  ranges: Ranges
  colorField: string
  palette: string
  bgMode: BgMode
  bgColor: string
  material: string
  glow: number
  bloom: number
  fog: number
  lineWidth: number
  dotSize: number
  contours: number
  camera: CameraState
  format: string
}

export interface Palette {
  id: string
  name: string
  tone: 'Dark' | 'Light'
  /** Three stops for the radial background: inner, middle, outer. */
  bg: [string, string, string]
  /** Five stops for surface height and vector magnitude. */
  stops: [string, string, string, string, string]
  line: [string, string]
  accent: string
  ink: string
  fog: string
}

export interface MaterialDef {
  id: string
  name: string
  roughness: number
  metalness: number
  clearcoat: number
  clearcoatRoughness: number
  sheen: number
}

export interface FormatDef {
  id: string
  label: string
  detail: string
  w: number
  h: number
}

export interface ModeDef {
  id: ModeId
  /** Name in the type menu. */
  label: string
  /** One-line explanation for the editor. */
  hint: string
  /** Left-hand side of the formula, for display and copying. */
  lhs: string
  args: string[]
  righthand: string
  defaults: Ranges
  colorField: string
  framePadding: number
}

export interface Example {
  id: string
  name: string
  mode: ModeId
  formula: string
  defs: ParamDefs
  params: Params
  ranges?: Ranges
  colorField?: string
}

export interface PresetStyle {
  palette: string
  material: string
  glow: number
  bloom: number
  fog: number
  lineWidth: number
  dotSize: number
  contours: number
  camera: CameraState
}

export interface Preset extends Example {
  blurb: string
  style: PresetStyle
}
