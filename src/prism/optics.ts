/**
 * 2D optics on the plane through the middle of the glass (screen px, y down).
 * A white beam is traced per wavelength through a triangular prism with
 * Cauchy dispersion, Snell refraction, unpolarised Fresnel and total internal
 * reflection. Segments are grouped by path so neighbouring wavelengths can be
 * filled into one continuous band of colour.
 *
 * The glass look follows vercel-labs/vgpu's prism background
 * (apps/docs/app/[lang]/(home)/components/prism-background), MIT License,
 * Copyright (c) Vercel, Inc. Ported to TypeScript, three.js and Canvas 2D.
 */

export type V2 = [number, number]

export interface Tri {
  pts: [V2, V2, V2] // top, right, left
  /** Outward unit normals of edges 0 (right face), 1 (base), 2 (left face). */
  normals: [V2, V2, V2]
  side: number
  cx: number
  cy: number
}

export function triangle(cx: number, cy: number, side: number): Tri {
  const R = side / Math.sqrt(3)
  const top: V2 = [cx, cy - R]
  const right: V2 = [cx + side / 2, cy + R / 2]
  const left: V2 = [cx - side / 2, cy + R / 2]
  const pts: [V2, V2, V2] = [top, right, left]
  const normals = [0, 1, 2].map((i) => {
    const a = pts[i]
    const b = pts[(i + 1) % 3]
    let n: V2 = [b[1] - a[1], -(b[0] - a[0])]
    const len = Math.hypot(n[0], n[1])
    n = [n[0] / len, n[1] / len]
    const mid: V2 = [(a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cy]
    if (n[0] * mid[0] + n[1] * mid[1] < 0) n = [-n[0], -n[1]]
    return n
  }) as [V2, V2, V2]
  return { pts, normals, side, cx, cy }
}

// ---- spectrum -----------------------------------------------------------------

export interface Band {
  nm: number
  ior: number
  /** Saturated colour for the fills (0..1). */
  vivid: [number, number, number]
  /** White-balanced colour (max channel 1) and its weight: all bands add to white. */
  core: [number, number, number]
  weight: number
}

function wavelengthRGB(nm: number): [number, number, number] {
  let r = 0, g = 0, b = 0
  if (nm < 440) [r, g, b] = [-(nm - 440) / 60, 0, 1]
  else if (nm < 490) [r, g, b] = [0, (nm - 440) / 50, 1]
  else if (nm < 510) [r, g, b] = [0, 1, -(nm - 510) / 20]
  else if (nm < 580) [r, g, b] = [(nm - 510) / 70, 1, 0]
  else if (nm < 645) [r, g, b] = [1, -(nm - 645) / 65, 0]
  else [r, g, b] = [1, 0, 0]
  // Fade the ends of the visible range.
  const f = nm < 420 ? 0.35 + (0.65 * (nm - 380)) / 40 : nm > 680 ? 0.35 + (0.65 * (700 - nm)) / 20 : 1
  return [r * f, g * f, b * f]
}

export function spectrum(count = 72, from = 410, to = 695): Band[] {
  const raw = Array.from({ length: count }, (_, i) => {
    const nm = from + ((to - from) * i) / (count - 1)
    const um = nm / 1000
    return { nm, ior: 1.2 + 0.1 / (um * um), vivid: wavelengthRGB(nm) }
  })
  const sum = raw.reduce((s, b) => [s[0] + b.vivid[0], s[1] + b.vivid[1], s[2] + b.vivid[2]], [0, 0, 0])
  return raw.map((b) => {
    const bal: [number, number, number] = [b.vivid[0] / sum[0], b.vivid[1] / sum[1], b.vivid[2] / sum[2]]
    const m = Math.max(...bal, 1e-6)
    return { ...b, core: [bal[0] / m, bal[1] / m, bal[2] / m], weight: m }
  })
}

// ---- tracing ------------------------------------------------------------------

export interface Segment {
  key: string
  a: V2
  b: V2
  energy: number
  inside: boolean
  /** Ray leaving the glass into the room. */
  outgoing: boolean
  /** Face index the segment ends on (-1 when it leaves the scene). */
  face: number
}

const cross = (a: V2, b: V2) => a[0] * b[1] - a[1] * b[0]

function hitEdge(tri: Tri, o: V2, d: V2, skip: number): { t: number; edge: number } | null {
  let best: { t: number; edge: number } | null = null
  for (let i = 0; i < 3; i++) {
    if (i === skip) continue
    const a = tri.pts[i]
    const b = tri.pts[(i + 1) % 3]
    const e: V2 = [b[0] - a[0], b[1] - a[1]]
    const den = cross(d, e)
    if (Math.abs(den) < 1e-9) continue
    const ao: V2 = [a[0] - o[0], a[1] - o[1]]
    const t = cross(ao, e) / den
    const u = cross(ao, d) / den
    if (t > 1e-6 && u >= -1e-6 && u <= 1 + 1e-6 && (!best || t < best.t)) best = { t, edge: i }
  }
  return best
}

export function trace(tri: Tri, band: Band, origin: V2, dir: V2, far: number): Segment[] {
  const out: Segment[] = []
  const go = (o: V2, d: V2, energy: number, inside: boolean, depth: number, key: string, from: number) => {
    const hit = depth < 7 ? hitEdge(tri, o, d, from) : null
    if (!hit) {
      if (!inside) out.push({ key, a: o, b: [o[0] + d[0] * far, o[1] + d[1] * far], energy, inside, outgoing: key !== '', face: -1 })
      return
    }
    const p: V2 = [o[0] + d[0] * hit.t, o[1] + d[1] * hit.t]
    out.push({ key, a: o, b: p, energy, inside, outgoing: false, face: hit.edge })
    const n = tri.normals[hit.edge]
    const N: V2 = d[0] * n[0] + d[1] * n[1] < 0 ? n : [-n[0], -n[1]]
    const n1 = inside ? band.ior : 1
    const n2 = inside ? 1 : band.ior
    const cosi = -(N[0] * d[0] + N[1] * d[1])
    const eta = n1 / n2
    const k = 1 - eta * eta * (1 - cosi * cosi)
    const R: V2 = [d[0] + 2 * cosi * N[0], d[1] + 2 * cosi * N[1]]
    if (k < 0) {
      if (energy > 0.12) go(p, R, energy, inside, depth + 1, `${key}R${hit.edge}`, hit.edge)
      return
    }
    const cost = Math.sqrt(k)
    const T: V2 = [eta * d[0] + (eta * cosi - cost) * N[0], eta * d[1] + (eta * cosi - cost) * N[1]]
    const rs = ((n1 * cosi - n2 * cost) / (n1 * cosi + n2 * cost)) ** 2
    const rp = ((n1 * cost - n2 * cosi) / (n1 * cost + n2 * cosi)) ** 2
    const F = (rs + rp) / 2
    const et = energy * (1 - F)
    const er = energy * F
    if (et > 0.08) go(p, T, et, !inside, depth + 1, `${key}T${hit.edge}`, hit.edge)
    if (er > 0.12) go(p, R, er, inside, depth + 1, `${key}R${hit.edge}`, hit.edge)
  }
  go(origin, dir, 1, false, 0, '', -1)
  return out
}

/**
 * The lamp always shines from the right onto the right face (edge 0).
 * aimY (0..1) sets the angle of incidence, aimX (0..1) where on the face it lands.
 */
export function lamp(tri: Tri, aimY: number, aimX: number, far: number) {
  const deg = aimY < 0.5 ? -35 + (95 * aimY) / 0.5 : 60 + (15 * (aimY - 0.5)) / 0.5
  const a = (deg * Math.PI) / 180
  const n = tri.normals[0]
  const inward: V2 = [-n[0], -n[1]]
  const dir: V2 = [inward[0] * Math.cos(a) - inward[1] * Math.sin(a), inward[0] * Math.sin(a) + inward[1] * Math.cos(a)]
  const t = 0.08 + 0.84 * aimX
  const [top, right] = [tri.pts[0], tri.pts[1]]
  const entry: V2 = [top[0] + (right[0] - top[0]) * t, top[1] + (right[1] - top[1]) * t]
  const source: V2 = [entry[0] - dir[0] * far, entry[1] - dir[1] * far]
  return { entry, dir, source }
}
