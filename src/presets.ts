import { TAU } from './catalog'
import type { Example, ParamDef, ParamDefs, Params, Preset } from './types'

const def = (min: number, max: number, step: number, value: number): ParamDef => ({ min, max, step, value })
const P = (a = 1, b = 1, c = 1, d = 1): Params => ({ a, b, c, d })

const TIDAL_FORMULA = 'sin(a * hypot(x - b, z)) / (1 + c * hypot(x - b, z)) + sin(d * hypot(x + b, z)) / (1 + c * hypot(x + b, z))'
const GAUSS_FORMULA = 'a * exp(-b * (x*x + z*z)) - a * exp(-b * ((x - c)**2 + (z - c)**2)) + d * x * z'
const QUIET_FORMULA = '0.55 * sin(a * x) * cos(b * z) + c * exp(-d * (x*x + z*z)) + 0.22 * cos(a * 0.6 * z)'
const NOCTURNE_FORMULA = 'sin(a * x + b * sin(c * z)) * exp(-d * z*z) + 0.32 * cos(c * x - b * z)'
const LUMEN_FORMULA = '0.55 * sin(a * x + b * cos(c * z)) + 0.4 * cos(d * z - 0.7 * x)'
const SOLAR_FORMULA = 'a + b * sin(c * theta) * sin(d * phi) + 0.12 * cos(4 * phi)'
const CORAL_FORMULA = '[(a + v * cos(b * u)) * cos(u), v * sin(b * u) + c * sin(d * u), (a + v * cos(b * u)) * sin(u)]'
const KNOT_FORMULA = '[(c + cos(a * t)) * cos(b * t + d), (c + cos(a * t)) * sin(b * t + d), sin(a * t) * 1.2]'
const ROSE_FORMULA = 'a * cos(b * theta) + c * sin(d * theta)'
const FIELD_FORMULA = '[(a - z) * 0.7, b * sin(c * hypot(x, z)) + d, (a + x) * 0.7]'
const LATTICE_FORMULA = '0.55 * sin(a * x) * cos(b * z) + c * cos(d * hypot(x, z))'

export const PRESETS: Preset[] = [
  {
    id: 'tidal-bloom',
    name: 'Tidal Bloom',
    blurb: 'Two ripple sources collide in deep green and citron light.',
    mode: 'surface',
    formula: TIDAL_FORMULA,
    defs: { a: def(3, 10, 0.2, 6), b: def(0.4, 3, 0.1, 1.7), c: def(0.1, 1.2, 0.02, 0.38), d: def(3, 10, 0.2, 5.2) },
    params: P(6, 1.7, 0.38, 5.2),
    ranges: { x: [-4.2, 4.2], z: [-4.2, 4.2] },
    colorField: 'y',
    style: {
      palette: 'citron', material: 'satin', glow: 0.1, bloom: 0.58, fog: 0.02, lineWidth: 5, dotSize: 0.12, contours: 0,
      camera: { yaw: 35, pitch: 34, zoom: 0.88, fov: 34, offset: 0, autoRotate: true, speed: 0.16 },
    },
  },
  {
    id: 'amber-knot',
    name: 'Amber Knot',
    blurb: 'A glowing trefoil loop, drawn with a line of hot orange light.',
    mode: 'curve',
    formula: KNOT_FORMULA,
    defs: { a: def(1, 6, 1, 3), b: def(1, 5, 1, 2), c: def(1.1, 2.2, 0.05, 1.65), d: def(0, TAU, 0.2, 0) },
    params: P(3, 2, 1.65, 0),
    ranges: { t: [0, TAU] },
    colorField: 't',
    style: {
      palette: 'ember', material: 'satin', glow: 0.3, bloom: 1, fog: 0.012, lineWidth: 5.25, dotSize: 0.19, contours: 0,
      camera: { yaw: 24, pitch: 24, zoom: 0.95, fov: 36, offset: 0, autoRotate: true, speed: 0.2 },
    },
  },
  {
    id: 'solar-orb',
    name: 'Solar Orb',
    blurb: 'A ribbed spherical harmonic cast in liquid gold.',
    mode: 'spherical',
    formula: SOLAR_FORMULA,
    defs: { a: def(0.55, 1, 0.01, 0.78), b: def(0.1, 0.45, 0.01, 0.3), c: def(1, 7, 1, 4), d: def(1, 7, 1, 5) },
    params: P(0.78, 0.3, 4, 5),
    ranges: { theta: [0, TAU], phi: [0, Math.PI] },
    colorField: 'r',
    style: {
      palette: 'solstice', material: 'chrome', glow: 0.1, bloom: 0.62, fog: 0.012, lineWidth: 5, dotSize: 0.12, contours: 0,
      camera: { yaw: 38, pitch: 24, zoom: 0.8, fov: 34, offset: 0, autoRotate: true, speed: 0.18 },
    },
  },
  {
    id: 'gaussian-dunes',
    name: 'Gaussian Dunes',
    blurb: 'A soft peak, a mirrored hollow and a cool saddle between them.',
    mode: 'surface',
    formula: GAUSS_FORMULA,
    defs: { a: def(0.6, 2.6, 0.05, 2), b: def(0.3, 1.4, 0.05, 0.6), c: def(0.8, 2.6, 0.1, 1.7), d: def(-0.4, 0.4, 0.01, 0.2) },
    params: P(2, 0.6, 1.7, 0.2),
    ranges: { x: [-2.8, 2.8], z: [-2.8, 2.8] },
    colorField: 'y',
    style: {
      palette: 'glacier', material: 'satin', glow: 0.03, bloom: 0.24, fog: 0.016, lineWidth: 5, dotSize: 0.12, contours: 0,
      camera: { yaw: 36, pitch: 31, zoom: 0.98, fov: 34, offset: 0, autoRotate: true, speed: 0.16 },
    },
  },
  {
    id: 'rose-window',
    name: 'Rose Window',
    blurb: 'A luminous polar rose with interlaced loops on warm paper.',
    mode: 'polar',
    formula: ROSE_FORMULA,
    defs: { a: def(0.5, 1.6, 0.05, 1.15), b: def(2, 9, 1, 5), c: def(0.1, 0.9, 0.05, 0.5), d: def(3, 12, 1, 8) },
    params: P(1.15, 5, 0.5, 8),
    ranges: { theta: [0, 2 * TAU] },
    colorField: 'theta',
    style: {
      palette: 'porcelain', material: 'satin', glow: 0.05, bloom: 0.3, fog: 0, lineWidth: 5.25, dotSize: 0.12, contours: 0,
      camera: { yaw: 5, pitch: 6, zoom: 0.96, fov: 32, offset: 0, autoRotate: true, speed: 0.12 },
    },
  },
  {
    id: 'electric-bloom',
    name: 'Electric Bloom',
    blurb: 'A rising vortex of arrows, lit like a cold plasma sculpture.',
    mode: 'vector',
    formula: FIELD_FORMULA,
    defs: { a: def(0.4, 2.4, 0.05, 1.4), b: def(0.4, 2.2, 0.05, 1.3), c: def(0.8, 4.2, 0.1, 2.2), d: def(0, 1.2, 0.05, 0.45) },
    params: P(1.4, 1.3, 2.2, 0.45),
    ranges: { x: [-2.6, 2.6], z: [-2.6, 2.6] },
    colorField: 'magnitude',
    style: {
      palette: 'glacier', material: 'chrome', glow: 0.45, bloom: 0.9, fog: 0.015, lineWidth: 5, dotSize: 0.12, contours: 0,
      camera: { yaw: 36, pitch: 36, zoom: 0.9, fov: 34, offset: 0, autoRotate: true, speed: 0.16 },
    },
  },
  {
    id: 'quiet-terrain',
    name: 'Quiet Terrain',
    blurb: 'Topographic contours on matte paper, calm enough for a desktop.',
    mode: 'surface',
    formula: QUIET_FORMULA,
    defs: { a: def(0.6, 2.4, 0.05, 1.35), b: def(0.6, 2.4, 0.05, 1.1), c: def(0.4, 2.2, 0.05, 1.4), d: def(0.15, 1.4, 0.05, 0.55) },
    params: P(1.35, 1.1, 1.4, 0.55),
    ranges: { x: [-3.4, 3.4], z: [-3.4, 3.4] },
    colorField: 'y',
    style: {
      palette: 'matcha', material: 'matte', glow: 0.02, bloom: 0.05, fog: 0.004, lineWidth: 1.6, dotSize: 0.12, contours: 18,
      camera: { yaw: 12, pitch: 56, zoom: 0.84, fov: 32, offset: 0, autoRotate: true, speed: 0.08 },
    },
  },
  {
    id: 'nocturne',
    name: 'Nocturne',
    blurb: 'One graphite wave under low light, quiet and architectural.',
    mode: 'surface',
    formula: NOCTURNE_FORMULA,
    defs: { a: def(0.8, 3.2, 0.05, 1.8), b: def(0.5, 2.4, 0.05, 1.4), c: def(0.4, 1.6, 0.05, 0.85), d: def(0.01, 0.2, 0.005, 0.06) },
    params: P(1.8, 1.4, 0.85, 0.06),
    ranges: { x: [-4, 4], z: [-4, 4] },
    colorField: 'y',
    style: {
      palette: 'nocturne', material: 'chrome', glow: 0.08, bloom: 0.5, fog: 0.03, lineWidth: 5, dotSize: 0.12, contours: 0,
      camera: { yaw: 62, pitch: 24, zoom: 0.86, fov: 30, offset: 0, autoRotate: true, speed: 0.11 },
    },
  },
  {
    id: 'lumen-bloom',
    name: 'Lumen Bloom',
    blurb: 'Soft folds in apricot and coral, made for a bright desktop.',
    mode: 'surface',
    formula: LUMEN_FORMULA,
    defs: { a: def(0.5, 2.4, 0.05, 1.2), b: def(0.5, 2.4, 0.05, 1.5), c: def(0.5, 2.4, 0.05, 1.1), d: def(0.5, 2.4, 0.05, 1.35) },
    params: P(1.2, 1.5, 1.1, 1.35),
    ranges: { x: [-3.4, 3.4], z: [-3.4, 3.4] },
    colorField: 'y',
    style: {
      palette: 'sorbet', material: 'velvet', glow: 0.06, bloom: 0.22, fog: 0.012, lineWidth: 5, dotSize: 0.12, contours: 0,
      camera: { yaw: 22, pitch: 27, zoom: 0.86, fov: 34, offset: 0, autoRotate: true, speed: 0.15 },
    },
  },
  {
    id: 'coral-frill',
    name: 'Coral Frill',
    blurb: 'A ruffled band of silk that twists back into a glowing ring.',
    mode: 'param',
    formula: CORAL_FORMULA,
    defs: { a: def(0.9, 2.2, 0.05, 1.55), b: def(1, 6, 1, 3), c: def(0.05, 0.7, 0.01, 0.28), d: def(2, 8, 1, 5) },
    params: P(1.55, 3, 0.28, 5),
    ranges: { u: [0, TAU], v: [-1, 1] },
    colorField: 'y',
    style: {
      palette: 'rosewater', material: 'lacquer', glow: 0.08, bloom: 0.35, fog: 0.012, lineWidth: 5, dotSize: 0.12, contours: 0,
      camera: { yaw: 28, pitch: 26, zoom: 0.78, fov: 36, offset: 0, autoRotate: true, speed: 0.18 },
    },
  },
  {
    id: 'pearl-lattice',
    name: 'Pearl Lattice',
    blurb: 'Hundreds of warm dots trace a quiet ripple, like beads on paper.',
    mode: 'dots',
    formula: LATTICE_FORMULA,
    defs: { a: def(0.5, 2.4, 0.05, 1.3), b: def(0.5, 2.4, 0.05, 1.25), c: def(0.1, 0.8, 0.02, 0.32), d: def(1.2, 4.4, 0.1, 2.6) },
    params: P(1.3, 1.25, 0.32, 2.6),
    ranges: { x: [-3.2, 3.2], z: [-3.2, 3.2] },
    colorField: 'y',
    style: {
      palette: 'carta', material: 'satin', glow: 0, bloom: 0.12, fog: 0.008, lineWidth: 5, dotSize: 0.15, contours: 0,
      camera: { yaw: 34, pitch: 31, zoom: 0.86, fov: 34, offset: 0, autoRotate: true, speed: 0.14 },
    },
  },
]

export const PRESET_MAP: Record<string, Preset> = Object.fromEntries(PRESETS.map((p) => [p.id, p]))

export const EXAMPLES: Record<string, Example[]> = {
  surface: [
    {
      id: 'tidal-echo', name: 'Tidal echo', mode: 'surface', formula: TIDAL_FORMULA,
      defs: { a: def(3, 10, 0.2, 6), b: def(0.4, 3, 0.1, 1.7), c: def(0.1, 1.2, 0.02, 0.38), d: def(3, 10, 0.2, 5.2) },
      params: P(6, 1.7, 0.38, 5.2), ranges: { x: [-4.2, 4.2], z: [-4.2, 4.2] },
    },
    {
      id: 'gaussian-peaks', name: 'Gaussian peaks', mode: 'surface', formula: GAUSS_FORMULA,
      defs: { a: def(0.6, 2.6, 0.05, 2), b: def(0.3, 1.4, 0.05, 0.6), c: def(0.8, 2.6, 0.1, 1.7), d: def(-0.4, 0.4, 0.01, 0.2) },
      params: P(2, 0.6, 1.7, 0.2), ranges: { x: [-2.8, 2.8], z: [-2.8, 2.8] },
    },
    {
      id: 'sine-hills', name: 'Sine hills', mode: 'surface', formula: 'sin(a * x) * cos(b * z)',
      defs: { a: def(0.4, 3, 0.05, 1.4), b: def(0.4, 3, 0.05, 1.2) },
      params: P(1.4, 1.2), ranges: { x: [-3.2, 3.2], z: [-3.2, 3.2] },
    },
    {
      id: 'soft-saddle', name: 'Soft saddle', mode: 'surface', formula: 'a * (x*x - z*z) / 8 + b * sin(c * x) * cos(c * z)',
      defs: { a: def(0.4, 2.4, 0.05, 1.2), b: def(0.1, 1, 0.05, 0.35), c: def(0.4, 2.6, 0.05, 1.2) },
      params: P(1.2, 0.35, 1.2), ranges: { x: [-3.2, 3.2], z: [-3.2, 3.2] },
    },
    {
      id: 'concentric-waves', name: 'Concentric waves', mode: 'surface', formula: 'sin(a * hypot(x, z) - b) / (1 + 0.25 * hypot(x, z))',
      defs: { a: def(2, 10, 0.2, 4.5), b: def(0, 6, 0.2, 0.5) },
      params: P(4.5, 0.5), ranges: { x: [-4, 4], z: [-4, 4] },
    },
  ],
  param: [
    {
      id: 'coral-frill', name: 'Coral frill', mode: 'param', formula: CORAL_FORMULA,
      defs: { a: def(0.9, 2.2, 0.05, 1.55), b: def(1, 6, 1, 3), c: def(0.05, 0.7, 0.01, 0.28), d: def(2, 8, 1, 5) },
      params: P(1.55, 3, 0.28, 5), ranges: { u: [0, TAU], v: [-1, 1] },
    },
    {
      id: 'ring-torus', name: 'Ring torus', mode: 'param', formula: '[(a + b * cos(v)) * cos(u), b * sin(v), (a + b * cos(v)) * sin(u)]',
      defs: { a: def(1, 2.2, 0.05, 1.6), b: def(0.25, 0.9, 0.02, 0.55), c: def(0, 1, 0.05, 0.5), d: def(0, 1, 0.05, 0.5) },
      params: P(1.6, 0.55), ranges: { u: [0, TAU], v: [0, TAU] },
    },
    {
      id: 'klein-tide', name: 'Klein tide', mode: 'param', formula: '[(a + cos(u / 2) * sin(v) - sin(u / 2) * sin(2 * v)) * cos(u), (sin(u / 2) * sin(v) + cos(u / 2) * sin(2 * v)) * c, (a + cos(u / 2) * sin(v) - sin(u / 2) * sin(2 * v)) * sin(u)]',
      defs: { a: def(1.2, 2.6, 0.05, 1.6), c: def(0.9, 1.6, 0.05, 1), b: def(0, 1, 0.05, 0.5), d: def(0, 1, 0.05, 0.5) },
      params: P(1.6, 0.5, 1, 0.5), ranges: { u: [0, TAU], v: [0, TAU] },
    },
  ],
  curve: [
    {
      id: 'amber-knot', name: 'Torus knot', mode: 'curve', formula: KNOT_FORMULA,
      defs: { a: def(1, 6, 1, 3), b: def(1, 5, 1, 2), c: def(1.1, 2.2, 0.05, 1.65), d: def(0, TAU, 0.2, 0) },
      params: P(3, 2, 1.65, 0), ranges: { t: [0, TAU] },
    },
    {
      id: 'lissajous', name: 'Lissajous', mode: 'curve', formula: '[sin(a * t + b), sin(c * t + d), sin(d * t)]',
      defs: { a: def(1, 6, 1, 3), b: def(0, 3.2, 0.1, 1.57), c: def(1, 6, 1, 2), d: def(1, 6, 1, 5) },
      params: P(3, 1.57, 2, 5), ranges: { t: [0, TAU] },
    },
    {
      id: 'crown-coil', name: 'Crown coil', mode: 'curve', formula: '[cos(t) * (1.5 + 0.35 * cos(a * t)), sin(t) * (1.5 + 0.35 * cos(a * t)), 0.65 * sin(a * t) + 0.25 * cos(t)]',
      defs: { a: def(2, 9, 1, 5), b: def(0, 1, 0.05, 0.5), c: def(0, 1, 0.05, 0.5), d: def(0, 1, 0.05, 0.5) },
      params: P(5, 0.5, 0.5, 0.5), ranges: { t: [0, TAU] },
    },
  ],
  polar: [
    {
      id: 'rose-window', name: 'Rose window', mode: 'polar', formula: ROSE_FORMULA,
      defs: { a: def(0.5, 1.6, 0.05, 1.15), b: def(2, 9, 1, 5), c: def(0.1, 0.9, 0.05, 0.5), d: def(3, 12, 1, 8) },
      params: P(1.15, 5, 0.5, 8), ranges: { theta: [0, 2 * TAU] },
    },
    {
      id: 'cardioid', name: 'Cardioid', mode: 'polar', formula: 'a * (1 - cos(theta)) + b * sin(c * theta) * 0.2',
      defs: { a: def(0.5, 1.6, 0.05, 1.2), b: def(-1, 1, 0.05, 0), c: def(1, 8, 1, 4), d: def(0, 1, 0.05, 0.5) },
      params: P(1.2, 0, 4, 0.5), ranges: { theta: [0, 2 * TAU] },
    },
    {
      id: 'rippled-spiral', name: 'Rippled spiral', mode: 'polar', formula: 'a * exp(b * theta) + c * cos(d * theta)',
      defs: { a: def(0.1, 0.6, 0.01, 0.25), b: def(0.05, 0.22, 0.005, 0.14), c: def(0.1, 0.6, 0.01, 0.35), d: def(3, 12, 1, 7) },
      params: P(0.25, 0.14, 0.35, 7), ranges: { theta: [0, 2 * TAU] },
    },
  ],
  spherical: [
    {
      id: 'solar-orb', name: 'Solar orb', mode: 'spherical', formula: SOLAR_FORMULA,
      defs: { a: def(0.55, 1, 0.01, 0.78), b: def(0.1, 0.45, 0.01, 0.3), c: def(1, 7, 1, 4), d: def(1, 7, 1, 5) },
      params: P(0.78, 0.3, 4, 5), ranges: { theta: [0, TAU], phi: [0, Math.PI] },
    },
    {
      id: 'ribbed-pearl', name: 'Ribbed pearl', mode: 'spherical', formula: 'a + b * cos(c * theta) * sin(d * phi)',
      defs: { a: def(0.65, 1.1, 0.01, 0.85), b: def(0.08, 0.35, 0.01, 0.22), c: def(1, 8, 1, 3), d: def(1, 8, 1, 4) },
      params: P(0.85, 0.22, 3, 4), ranges: { theta: [0, TAU], phi: [0, Math.PI] },
    },
    {
      id: 'twisted-globe', name: 'Twisted globe', mode: 'spherical', formula: 'a + b * cos(c * theta + d * phi) * sin(phi)',
      defs: { a: def(0.65, 1.1, 0.01, 0.85), b: def(0.08, 0.35, 0.01, 0.22), c: def(1, 7, 1, 3), d: def(1, 7, 1, 2) },
      params: P(0.85, 0.22, 3, 2), ranges: { theta: [0, TAU], phi: [0, Math.PI] },
    },
  ],
  vector: [
    {
      id: 'electric-bloom', name: 'Rising vortex', mode: 'vector', formula: FIELD_FORMULA,
      defs: { a: def(0.4, 2.4, 0.05, 1.4), b: def(0.4, 2.2, 0.05, 1.3), c: def(0.8, 4.2, 0.1, 2.2), d: def(0, 1.2, 0.05, 0.45) },
      params: P(1.4, 1.3, 2.2, 0.45), ranges: { x: [-2.6, 2.6], z: [-2.6, 2.6] },
    },
    {
      id: 'radial-pulse', name: 'Radial pulse', mode: 'vector', formula: '[a * x / (hypot(x, z) + 0.35), b * cos(c * hypot(x, z)) + d, a * z / (hypot(x, z) + 0.35)]',
      defs: { a: def(0.3, 1.8, 0.05, 0.9), b: def(0.3, 1.8, 0.05, 0.9), c: def(0.8, 4, 0.1, 2.3), d: def(0, 1, 0.05, 0.2) },
      params: P(0.9, 0.9, 2.3, 0.2), ranges: { x: [-2.6, 2.6], z: [-2.6, 2.6] },
    },
    {
      id: 'shear-waves', name: 'Shear waves', mode: 'vector', formula: '[a + b * sin(c * z), b * cos(c * x) + d, a * 0.5 + b * sin(c * x + z)]',
      defs: { a: def(0.2, 1.8, 0.05, 0.8), b: def(0.3, 1.8, 0.05, 1.1), c: def(0.5, 3, 0.1, 1.5), d: def(0, 1, 0.05, 0.2) },
      params: P(0.8, 1.1, 1.5, 0.2), ranges: { x: [-2.6, 2.6], z: [-2.6, 2.6] },
    },
  ],
  dots: [
    {
      id: 'pearl-lattice', name: 'Ripple lattice', mode: 'dots', formula: LATTICE_FORMULA,
      defs: { a: def(0.5, 2.4, 0.05, 1.3), b: def(0.5, 2.4, 0.05, 1.25), c: def(0.1, 0.8, 0.02, 0.32), d: def(1.2, 4.4, 0.1, 2.6) },
      params: P(1.3, 1.25, 0.32, 2.6), ranges: { x: [-3.2, 3.2], z: [-3.2, 3.2] },
    },
    {
      id: 'egg-carton', name: 'Egg carton', mode: 'dots', formula: 'a * sin(b * x) * sin(c * z) + d',
      defs: { a: def(0.2, 1.2, 0.05, 0.7), b: def(0.5, 2.4, 0.05, 1.4), c: def(0.5, 2.4, 0.05, 1.3), d: def(-1, 1, 0.05, 0) },
      params: P(0.7, 1.4, 1.3, 0), ranges: { x: [-3.2, 3.2], z: [-3.2, 3.2] },
    },
    {
      id: 'radial-drops', name: 'Radial drops', mode: 'dots', formula: 'a * cos(b * hypot(x, z)) + c * exp(-d * (x*x + z*z))',
      defs: { a: def(0.2, 0.9, 0.05, 0.6), b: def(0.8, 4, 0.1, 2.2), c: def(0.2, 1.4, 0.05, 0.9), d: def(0.15, 1.4, 0.05, 0.55) },
      params: P(0.6, 2.2, 0.9, 0.55), ranges: { x: [-3.2, 3.2], z: [-3.2, 3.2] },
    },
  ],
}

export const ALL_EXAMPLES: Example[] = Object.values(EXAMPLES).flat()

export function exampleDefs(example: Example): ParamDefs {
  return { ...example.defs }
}
