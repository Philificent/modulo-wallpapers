import { FALLBACK_DEF, MODES, PARAM_NAMES } from './catalog'
import type { ModeId, ParamDef, ParamDefs, ParamName, Params, Ranges } from './types'

const BUILTINS = [
  'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'sinh', 'cosh', 'tanh',
  'abs', 'sign', 'sqrt', 'cbrt', 'exp', 'log', 'log2', 'log10', 'pow', 'min', 'max',
  'floor', 'ceil', 'round', 'trunc', 'hypot', 'clamp', 'lerp', 'mix', 'fract', 'mod',
  'step', 'smoothstep', 'gauss', 'noise', 'PI', 'TAU', 'E',
]

const BLOCKED = [
  'window', 'document', 'globalThis', 'self', 'top', 'parent', 'frames', 'fetch', 'XMLHttpRequest',
  'WebSocket', 'EventSource', 'importScripts', 'require', 'process', 'Deno', 'Bun', 'Function',
  'AsyncFunction', 'GeneratorFunction', 'constructor', 'prototype', '__proto__', 'localStorage',
  'sessionStorage', 'indexedDB', 'location', 'navigator', 'history', 'alert', 'confirm', 'prompt',
  'setTimeout', 'setInterval', 'postMessage', 'Worker', 'SharedWorker', 'Object', 'Reflect', 'Proxy',
  'Array', 'String', 'Number', 'Boolean', 'Date', 'RegExp', 'JSON', 'Math', 'Intl', 'Promise', 'Symbol',
  'URL', 'Blob', 'atob', 'btoa', 'open', 'close', 'print', 'Image', 'Audio', 'Option', 'performance',
]

const FORBIDDEN = new RegExp(`\\b(?:${[
  'window', 'document', 'globalThis', 'self', 'top', 'parent', 'frames', 'fetch', 'XMLHttpRequest',
  'WebSocket', 'EventSource', 'import', 'require', 'process', 'Deno', 'Bun', 'eval', 'Function',
  'AsyncFunction', 'GeneratorFunction', 'constructor', 'prototype', '__proto__', 'localStorage',
  'sessionStorage', 'indexedDB', 'location', 'navigator', 'history', 'alert', 'confirm', 'prompt',
  'setTimeout', 'setInterval', 'postMessage', 'Worker', 'SharedWorker', 'this', 'new', 'class', 'function',
  'return', 'throw', 'try', 'catch', 'finally', 'while', 'for', 'do', 'switch', 'case', 'break', 'continue',
  'delete', 'typeof', 'void', 'yield', 'await', 'async', 'instanceof', 'with', 'debugger', 'export',
  'extends', 'super', 'static', 'arguments', 'caller', 'callee',
].join('|')})\\b`)

const LHS = /^\s*(?:\[\s*(?:v?x|y|z|r)\s*,\s*(?:v?x|y|z|r)\s*,\s*(?:v?x|y|z|r)\s*\]|\(\s*(?:x|y|z)\s*,\s*(?:x|y|z)\s*,\s*(?:x|y|z)\s*\)|(?:y|r|v?x|vz))\s*=\s*/

function hash(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123
  return s - Math.floor(s)
}

/** Smooth value noise, 0 to 1. Deterministic, so previews and exports agree. */
function noise(x: number, z: number): number {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const fx = x - ix
  const fz = z - iz
  const ux = fx * fx * (3 - 2 * fx)
  const uz = fz * fz * (3 - 2 * fz)
  const a = hash(ix, iz)
  const b = hash(ix + 1, iz)
  const c = hash(ix, iz + 1)
  const d = hash(ix + 1, iz + 1)
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz
}

const HELPERS: Record<string, unknown> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan,
  asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  abs: Math.abs, sign: Math.sign, sqrt: Math.sqrt, cbrt: Math.cbrt,
  exp: Math.exp, log: Math.log, log2: Math.log2, log10: Math.log10,
  pow: Math.pow, min: Math.min, max: Math.max,
  floor: Math.floor, ceil: Math.ceil, round: Math.round, trunc: Math.trunc,
  hypot: Math.hypot,
  clamp: (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v)),
  lerp: (a: number, b: number, t: number) => a + (b - a) * t,
  mix: (a: number, b: number, t: number) => a + (b - a) * t,
  fract: (v: number) => v - Math.floor(v),
  mod: (v: number, m: number) => ((v % m) + m) % m,
  step: (edge: number, v: number) => (v < edge ? 0 : 1),
  smoothstep: (a: number, b: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a || 1e-12)))
    return t * t * (3 - 2 * t)
  },
  gauss: (v: number) => Math.exp(-v * v),
  noise,
  PI: Math.PI, TAU: Math.PI * 2, E: Math.E,
}

const BLOCKED_VALUES = BLOCKED.map(() => undefined)

export interface CompiledFormula {
  code: string
  /** Called with the mode's numeric arguments in order, then the params object. */
  run: (...args: [...number[], Params]) => unknown
  paramsUsed: ParamName[]
  execute: (...args: number[]) => unknown
  values: Record<string, unknown>
}

export interface CompileFailure {
  ok: false
  message: string
}

export interface CompileSuccess {
  ok: true
  compiled: CompiledFormula
}

export type CompileResult = CompileSuccess | CompileFailure

/** Remove an optional left-hand side such as "y = " or "[x, y, z] = ". */
export function cleanFormula(input: string): string {
  let code = input.trim().replace(/[;]+$/, '')
  for (let i = 0; i < 2; i++) code = code.replace(LHS, '').trim()
  return code
}

export function displayFormula(formula: string, mode: ModeId): string {
  const code = cleanFormula(formula)
  return `${MODES[mode].lhs} ${code}`
}

function friendlyError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error)
  const unknown = /^(\w+) is not defined/.exec(raw)
  if (unknown) {
    const name = unknown[1]
    if (PARAM_NAMES.includes(name as ParamName)) return `The slider "${name}" has no value yet. Pick an example with sliders.`
    return `Unknown name "${name}". Check the spelling, or pick an example below.`
  }
  if (/Unexpected token ';'|Unexpected end of input|missing \) after argument list/.test(raw)) {
    return 'The formula is incomplete. Check for a missing value, operator or closing bracket.'
  }
  if (/Unexpected token|Unexpected end|Invalid or unexpected token/.test(raw)) {
    return `The formula has a syntax error. ${raw}`
  }
  return raw.length > 220 ? `${raw.slice(0, 217)}...` : raw
}

/**
 * Compile a formula in a small, strict scope: numeric helpers plus the allowed arguments and params.
 * Browser globals are shadowed with undefined, and risky syntax is refused before evaluation.
 */
export function compileFormula(input: string, mode: ModeId): CompileResult {
  const meta = MODES[mode]
  let code = cleanFormula(input)
  if (!code) return { ok: false, message: 'Type a formula to draw something.' }
  if (code.length > 600) return { ok: false, message: 'That formula is too long. Keep it under 600 characters.' }
  if (FORBIDDEN.test(code)) return { ok: false, message: 'That word is not allowed in a formula. Use math functions, the axis names and a, b, c, d.' }
  if (code.includes('=>') || code.includes(';') || code.includes('{') || code.includes('}') || code.includes('`') || code.includes('//') || code.includes('/*') || code.includes('#')) {
    return { ok: false, message: 'Keep the formula to one expression. Functions, statements and code blocks are not allowed.' }
  }
  if (/(?<![=!<>])=(?!=)/.test(code)) return { ok: false, message: 'Use = only once, at the start, as in "y = ...".' }
  code = code.replace(/\bMath\./g, '')
  const paramsUsed = PARAM_NAMES.filter((name) => new RegExp(`(^|[^\\w.])${name}(?![\\w])`).test(code))
  try {
    const factory = new Function(...BLOCKED, ...BUILTINS, ...meta.args, ...paramsUsed, `"use strict"; return (${code});`)
    const values: Record<string, unknown> = { ...HELPERS }
    const call = (...all: unknown[]) => {
      const nums = all.slice(0, meta.args.length) as number[]
      const params = all[all.length - 1] as Params
      return (factory as (...args: unknown[]) => unknown)(
        ...BLOCKED_VALUES, ...BUILTINS.map((name) => values[name]), ...nums, ...paramsUsed.map((name) => Number(params[name] ?? 0)),
      )
    }
    const execute = (...nums: number[]) => call(...nums, { a: 1, b: 1, c: 1, d: 1 } as Params)
    return {
      ok: true,
      compiled: {
        code,
        paramsUsed,
        values,
        execute,
        run: (...all) => call(...all),
      },
    }
  } catch (error) {
    return { ok: false, message: friendlyError(error) }
  }
}

function pointFrom(value: unknown): [number, number, number] | null {
  if (Array.isArray(value) && value.length === 3) {
    const p = value.map(Number)
    return p.every(Number.isFinite) ? [p[0], p[1], p[2]] : null
  }
  if (value && typeof value === 'object') {
    const v = value as Record<string, unknown>
    const p = [Number(v.x), Number(v.y), Number(v.z)]
    return p.every(Number.isFinite) ? [p[0], p[1], p[2]] : null
  }
  return null
}

export interface TestResult {
  ok: boolean
  message: string
}

const fmt = (n: number) => Number(n.toFixed(2)).toString()

/** Dry-run a formula on a small grid so bad values never reach the renderer. */
export function testFormula(compiled: CompiledFormula, mode: ModeId, ranges: Ranges, params: Params): TestResult {
  const meta = MODES[mode]
  const first = ranges[meta.args[0] as keyof Ranges] ?? [0, 1]
  const second = ranges[meta.args[1] as keyof Ranges] ?? [0, 1]
  const zr = ranges.z ?? [0, 1]
  const grid = 9
  let worst = 0
  for (let j = 0; j < grid; j++) {
    const b = mode === 'vector' ? zr[0] + (zr[1] - zr[0]) * (j / (grid - 1)) : second[0] + (second[1] - second[0]) * (j / (grid - 1))
    for (let i = 0; i < grid; i++) {
      const a = first[0] + (first[1] - first[0]) * (i / (grid - 1))
      const coords = mode === 'vector' ? [a, 0, b] : meta.args.length === 1 ? [a] : [a, b]
      let value: unknown
      try {
        value = compiled.run(...coords, params)
      } catch (error) {
        return { ok: false, message: `${friendlyError(error)} At ${meta.args.map((n, k) => `${n} = ${fmt(coords[k])}`).join(', ')}.` }
      }
      if (meta.lhs === '[x, y, z] =' || meta.lhs === '[vx, vy, vz] =') {
        if (!pointFrom(value)) {
          const got = Array.isArray(value) ? `[${value.join(', ')}]` : String(value)
          return { ok: false, message: `The formula must return three finite numbers, like [x, y, z]. At ${meta.args.map((n, k) => `${n} = ${fmt(coords[k])}`).join(', ')} it gave ${got}.` }
        }
      } else {
        if (typeof value !== 'number' || !Number.isFinite(value)) {
          return { ok: false, message: `The formula must give a finite number. At ${meta.args.map((n, k) => `${n} = ${fmt(coords[k])}`).join(', ')} it gave ${String(value)}.` }
        }
        worst = Math.max(worst, Math.abs(value))
      }
    }
  }
  if (worst > 1e5) return { ok: false, message: 'The formula gives a huge value. Scale it down so the shape stays in view.' }
  return { ok: true, message: '' }
}

export function resolveParams(params: Params, paramsUsed: ParamName[]): Params {
  const out = { ...params }
  for (const name of paramsUsed) if (!Number.isFinite(out[name])) out[name] = 1
  return out
}

export function defsFor(defs: ParamDefs, paramsUsed: ParamName[]): Array<{ name: ParamName; def: ParamDef }> {
  return paramsUsed.map((name) => ({ name, def: defs[name] ?? FALLBACK_DEF }))
}

export function makeRun(compiled: CompiledFormula, mode: ModeId): (...args: [...number[], Params]) => number | [number, number, number] {
  const meta = MODES[mode]
  const vec = meta.lhs === '[x, y, z] =' || meta.lhs === '[vx, vy, vz] ='
  return (...all) => {
    const value = compiled.run(...all)
    if (vec) {
      const p = pointFrom(value)
      if (!p) throw new Error('The formula must return three finite numbers, like [x, y, z].')
      return p
    }
    const n = Number(value)
    if (!Number.isFinite(n)) throw new Error('The formula gave a value that is not a finite number.')
    return n
  }
}
