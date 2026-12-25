import type { FormatDef, MaterialDef, ModeDef, ModeId, Palette, ParamDef, ParamName } from './types'

export const TAU = Math.PI * 2

export const PARAM_NAMES: ParamName[] = ['a', 'b', 'c', 'd']

export const FALLBACK_DEF: ParamDef = { min: -3, max: 3, step: 0.05, value: 1 }

export const MODE_IDS: ModeId[] = ['surface', 'param', 'curve', 'polar', 'spherical', 'vector', 'dots']

export const MODES: Record<ModeId, ModeDef> = {
  surface: {
    id: 'surface',
    label: 'Surface',
    hint: 'Height over x and z. Use x and z, plus any sliders in your formula.',
    lhs: 'y =',
    args: ['x', 'z'],
    righthand: 'y = f(x, z)',
    defaults: { x: [-3.2, 3.2], z: [-3.2, 3.2] },
    colorField: 'y',
    framePadding: 0.12,
  },
  param: {
    id: 'param',
    label: 'Parametric surface',
    hint: 'A point in space for u and v. Return [x, y, z].',
    lhs: '[x, y, z] =',
    args: ['u', 'v'],
    righthand: '[x, y, z] = f(u, v)',
    defaults: { u: [0, TAU], v: [0, TAU] },
    colorField: 'y',
    framePadding: 0.12,
  },
  curve: {
    id: 'curve',
    label: 'Space curve',
    hint: 'A path through space for t. Return [x, y, z].',
    lhs: '[x, y, z] =',
    args: ['t'],
    righthand: '[x, y, z] = f(t)',
    defaults: { t: [0, TAU] },
    colorField: 't',
    framePadding: 0.16,
  },
  polar: {
    id: 'polar',
    label: 'Polar curve',
    hint: 'A radius for each angle theta. Negative radii draw through the center.',
    lhs: 'r =',
    args: ['theta'],
    righthand: 'r = f(theta)',
    defaults: { theta: [0, 2 * TAU] },
    colorField: 'theta',
    framePadding: 0.1,
  },
  spherical: {
    id: 'spherical',
    label: 'Spherical form',
    hint: 'A radius for theta (around) and phi (top to bottom).',
    lhs: 'r =',
    args: ['theta', 'phi'],
    righthand: 'r = f(theta, phi)',
    defaults: { theta: [0, TAU], phi: [0, Math.PI] },
    colorField: 'r',
    framePadding: 0.08,
  },
  vector: {
    id: 'vector',
    label: 'Vector field',
    hint: 'An arrow [vx, vy, vz] at each point. x and z lay the grid, y starts at 0. Lengths auto-fit.',
    lhs: '[vx, vy, vz] =',
    args: ['x', 'y', 'z'],
    righthand: '[vx, vy, vz] = f(x, y, z)',
    defaults: { x: [-2.5, 2.5], z: [-2.5, 2.5] },
    colorField: 'magnitude',
    // A flat arrow sheet swings toward the camera as it turns; extra room keeps the near row whole.
    framePadding: 0.32,
  },
  dots: {
    id: 'dots',
    label: 'Dot lattice',
    hint: 'A field of dots at height y over x and z. Use x and z.',
    lhs: 'y =',
    args: ['x', 'z'],
    righthand: 'y = f(x, z)',
    defaults: { x: [-3.4, 3.4], z: [-3.4, 3.4] },
    colorField: 'y',
    framePadding: 0.22,
  },
}

export const PALETTES: Palette[] = [
  {
    id: 'citron',
    name: 'Citron Night',
    tone: 'Dark',
    bg: ['#14210f', '#090d08', '#030504'],
    stops: ['#0b3b3a', '#147d74', '#7bd88f', '#e8ff7a', '#fff8d9'],
    line: ['#5fd6ad', '#f1ff9c'],
    accent: '#dcff6b',
    ink: '#eef5d9',
    fog: '#090d08',
  },
  {
    id: 'ember',
    name: 'Ember',
    tone: 'Dark',
    bg: ['#26110b', '#100908', '#060404'],
    stops: ['#260c17', '#651a2c', '#c43b2f', '#ff9145', '#ffe2a8'],
    line: ['#ff6a3d', '#ffd08a'],
    accent: '#ff9145',
    ink: '#ffe9d2',
    fog: '#100908',
  },
  {
    id: 'glacier',
    name: 'Glacier',
    tone: 'Dark',
    bg: ['#0e2437', '#07121d', '#03070c'],
    stops: ['#072234', '#0d4e6a', '#2188ad', '#8addf7', '#f4fdff'],
    line: ['#49b6dc', '#d7f6ff'],
    accent: '#9fe6ff',
    ink: '#e8f8ff',
    fog: '#07121d',
  },
  {
    id: 'nocturne',
    name: 'Nocturne',
    tone: 'Dark',
    bg: ['#1c1a20', '#0c0b0e', '#040405'],
    stops: ['#2a2730', '#54515f', '#9a97a8', '#d8d4df', '#ffffff'],
    line: ['#8f8b9c', '#f4f0e6'],
    accent: '#f4f0e6',
    ink: '#f4f0e6',
    fog: '#0c0b0e',
  },
  {
    id: 'solstice',
    name: 'Solstice',
    tone: 'Dark',
    bg: ['#2a1d09', '#110c06', '#060503'],
    stops: ['#2b1c08', '#6f460d', '#c8891b', '#ffd35a', '#fff6d8'],
    line: ['#d08a24', '#ffe59a'],
    accent: '#ffd35a',
    ink: '#fff1cd',
    fog: '#110c06',
  },
  {
    id: 'porcelain',
    name: 'Porcelain',
    tone: 'Light',
    bg: ['#fcf7f0', '#f2e8e3', '#e4d8d5'],
    stops: ['#e58a80', '#e47f92', '#c98ad0', '#7fb1e0', '#f3e9db'],
    line: ['#bf4f58', '#5c7fb0'],
    accent: '#d05a52',
    ink: '#4d3b3d',
    fog: '#f0e6e2',
  },
  {
    id: 'matcha',
    name: 'Matcha Paper',
    tone: 'Light',
    bg: ['#f8f7ea', '#e8ecdb', '#d3decc'],
    stops: ['#41614e', '#6e8f6f', '#a8c49b', '#d7e5c1', '#f5f0dd'],
    line: ['#2f6b52', '#8ea052'],
    accent: '#2f6b52',
    ink: '#243b30',
    fog: '#e8ecdb',
  },
  {
    id: 'sorbet',
    name: 'Sorbet',
    tone: 'Light',
    bg: ['#fff6e8', '#ffe8d7', '#ffd8cc'],
    stops: ['#e8502c', '#ff8f3f', '#ffc84f', '#7fd5bd', '#7bc4ee'],
    line: ['#dd4527', '#278b99'],
    accent: '#e8502c',
    ink: '#5a2c22',
    fog: '#ffe7d6',
  },
  {
    id: 'carta',
    name: 'Carta',
    tone: 'Light',
    bg: ['#f4f1e9', '#e6e0d3', '#cfc6b4'],
    stops: ['#2c3f52', '#506f8c', '#93a8b8', '#d8c9a5', '#f6ead0'],
    line: ['#c55a2d', '#2c3f52'],
    accent: '#c55a2d',
    ink: '#2a3138',
    fog: '#e6e0d3',
  },
  {
    id: 'rosewater',
    name: 'Rosewater',
    tone: 'Light',
    bg: ['#fff5f3', '#ffe5e9', '#f3d4e2'],
    stops: ['#b93765', '#e86186', '#ff9c9a', '#ffcdaf', '#fff0db'],
    line: ['#b93765', '#e68a52'],
    accent: '#b93765',
    ink: '#5b2434',
    fog: '#ffe5e9',
  },
]

export const PALETTE_MAP: Record<string, Palette> = Object.fromEntries(PALETTES.map((p) => [p.id, p]))

export const MATERIALS: MaterialDef[] = [
  { id: 'satin', name: 'Satin', roughness: 0.4, metalness: 0.15, clearcoat: 0.15, clearcoatRoughness: 0.35, sheen: 0 },
  { id: 'matte', name: 'Matte', roughness: 0.92, metalness: 0, clearcoat: 0, clearcoatRoughness: 0.5, sheen: 0 },
  { id: 'chrome', name: 'Chrome', roughness: 0.16, metalness: 0.9, clearcoat: 0.3, clearcoatRoughness: 0.08, sheen: 0 },
  { id: 'velvet', name: 'Velvet', roughness: 0.95, metalness: 0, clearcoat: 0, clearcoatRoughness: 0.5, sheen: 1 },
  { id: 'lacquer', name: 'Lacquer', roughness: 0.14, metalness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0 },
]

export const MATERIAL_MAP: Record<string, MaterialDef> = Object.fromEntries(MATERIALS.map((m) => [m.id, m]))

export const FORMATS: FormatDef[] = [
  { id: 'landscape', label: 'Landscape', detail: '2560 × 1440', w: 2560, h: 1440 },
  { id: 'uhd', label: '4K', detail: '3840 × 2160', w: 3840, h: 2160 },
  { id: 'phone', label: 'Phone', detail: '1170 × 2532', w: 1170, h: 2532 },
  { id: 'square', label: 'Square', detail: '2048 × 2048', w: 2048, h: 2048 },
]

export const FORMAT_MAP: Record<string, FormatDef> = Object.fromEntries(FORMATS.map((f) => [f.id, f]))

export const EXPORT_REFERENCE_WIDTH = 1280
