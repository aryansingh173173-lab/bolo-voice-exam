import { spectrum, trace, lamp, type Tri, type V2, type Segment, type Band } from './optics'

/**
 * Draws the beam, dust and the rainbow into an offscreen canvas (additive),
 * then blooms it into the visible/texture canvas with three soft passes.
 */

const BANDS: Band[] = spectrum()
const rgba = (c: number[], a: number) => `rgba(${(c[0] * 255) | 0},${(c[1] * 255) | 0},${(c[2] * 255) | 0},${Math.max(0, Math.min(1, a))})`

interface Mote { u: number; off: number; r: number; tw: number; ph: number; speed: number }

export class LightPainter {
  readonly out: HTMLCanvasElement
  private light = document.createElement('canvas')
  private small1 = document.createElement('canvas')
  private small2 = document.createElement('canvas')
  private half = document.createElement('canvas')
  private motes: Mote[] = Array.from({ length: 70 }, () => ({
    u: Math.random(), off: Math.random() * 2 - 1, r: 0.5 + Math.random() * 1.1,
    tw: 0.6 + Math.random() * 2.4, ph: Math.random() * 6.28, speed: 0.012 + Math.random() * 0.03,
  }))
  private filters: boolean
  private W = 1
  private H = 1
  private dpr = 1
  mobile = false

  constructor(out: HTMLCanvasElement) {
    this.out = out
    const probe = document.createElement('canvas').getContext('2d')!
    this.filters = typeof probe.filter === 'string'
  }

  resize(W: number, H: number, dpr: number) {
    this.W = W
    this.H = H
    this.dpr = dpr
    const set = (c: HTMLCanvasElement, s: number) => {
      c.width = Math.max(1, Math.round(W * dpr * s))
      c.height = Math.max(1, Math.round(H * dpr * s))
    }
    set(this.light, 1)
    set(this.out, 1)
    set(this.small1, 1 / 4)
    set(this.small2, 1 / 2)
    set(this.half, 1 / 2)
  }

  /**
   * @param tri   prism on the light plane (CSS px)
   * @param aim   [incidence 0..1, entry 0..1]
   * @param map   plane point -> screen point (parallax through the 3D camera)
   * @param dt    seconds since last frame
   */
  draw(tri: Tri, aim: [number, number], map: (p: V2) => V2, dt: number, time: number) {
    const { W, H, dpr } = this
    const ctx = this.light.getContext('2d')!
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, this.light.width, this.light.height)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.globalCompositeOperation = 'lighter'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    const far = 1.5 * Math.hypot(W, H)
    const { entry, dir, source } = lamp(tri, aim[0], aim[1], far)
    const paths = BANDS.map((b) => trace(tri, b, source, dir, far))

    // Incoming white beam.
    const s0 = map(source)
    const e0 = map(entry)
    const k = this.mobile ? 0.8 : 1
    for (const [w, a] of [[12, 0.3], [4.5, 1]] as const) {
      ctx.strokeStyle = `rgba(255,255,255,${a})`
      ctx.lineWidth = w * k
      ctx.beginPath()
      ctx.moveTo(s0[0], s0[1])
      ctx.lineTo(e0[0], e0[1])
      ctx.stroke()
    }

    // Dust drifting along the beam towards the glass.
    const len = Math.min(far, Math.hypot(W, H))
    const perp: V2 = [-dir[1], dir[0]]
    for (const m of this.motes) {
      m.u -= m.speed * dt
      if (m.u < 0) m.u += 1
      const d = m.u * len
      const spread = 6 + m.u * 46
      const p: V2 = [entry[0] - dir[0] * d + perp[0] * m.off * spread, entry[1] - dir[1] * d + perp[1] * m.off * spread]
      const q = map(p)
      const a = (0.3 + 0.7 * (0.5 + 0.5 * Math.sin(time * m.tw + m.ph))) * 0.75
      ctx.fillStyle = `rgba(255,255,255,${a})`
      ctx.beginPath()
      ctx.arc(q[0], q[1], m.r, 0, Math.PI * 2)
      ctx.fill()
    }

    // Group segments by path key, wavelength order kept.
    const groups = new Map<string, (Segment | undefined)[]>()
    paths.forEach((segs, wi) => {
      for (const s of segs) {
        if (s.key === '') continue
        let g = groups.get(s.key)
        if (!g) groups.set(s.key, (g = new Array(BANDS.length)))
        g[wi] = s
      }
    })

    for (const g of groups.values()) {
      // Colour bands between neighbouring wavelengths.
      for (let i = 0; i < g.length - 1; i++) {
        const s = g[i]
        const t = g[i + 1]
        if (!s || !t) continue
        const a1 = map(s.a), b1 = map(s.b), a2 = map(t.a), b2 = map(t.b)
        const energy = (s.energy + t.energy) / 2
        const alpha = energy * (s.inside ? 0.38 : 0.44)
        const c = BANDS[i].vivid
        if (s.outgoing) {
          const grad = ctx.createLinearGradient(a1[0], a1[1], b1[0], b1[1])
          grad.addColorStop(0, rgba(c, alpha))
          grad.addColorStop(0.25, rgba(c, alpha * 0.6))
          grad.addColorStop(0.6, rgba(c, alpha * 0.18))
          grad.addColorStop(0.9, rgba(c, 0))
          ctx.fillStyle = grad
        } else ctx.fillStyle = rgba(c, alpha)
        ctx.beginPath()
        ctx.moveTo(a1[0], a1[1])
        ctx.lineTo(b1[0], b1[1])
        ctx.lineTo(b2[0], b2[1])
        ctx.lineTo(a2[0], a2[1])
        ctx.closePath()
        ctx.fill()
      }
      // White-balanced core lines: together they add up to white.
      for (let i = 0; i < g.length; i++) {
        const s = g[i]
        if (!s) continue
        const a = map(s.a), b = map(s.b)
        const alpha = BANDS[i].weight * s.energy * 1.7
        if (s.outgoing) {
          const grad = ctx.createLinearGradient(a[0], a[1], b[0], b[1])
          grad.addColorStop(0, rgba(BANDS[i].core, alpha))
          grad.addColorStop(0.25, rgba(BANDS[i].core, alpha * 0.6))
          grad.addColorStop(0.6, rgba(BANDS[i].core, alpha * 0.18))
          grad.addColorStop(0.9, rgba(BANDS[i].core, 0))
          ctx.strokeStyle = grad
        } else ctx.strokeStyle = rgba(BANDS[i].core, alpha)
        ctx.lineWidth = s.inside ? 4 : 3.4
        ctx.beginPath()
        ctx.moveTo(a[0], a[1])
        ctx.lineTo(b[0], b[1])
        ctx.stroke()
      }
    }

    // Glints where the middle wavelength crosses a face.
    const mid = paths[BANDS.length >> 1]
    const seen = new Set<string>()
    for (const s of mid) {
      if (s.face < 0 || s.energy < 0.15) continue
      const hit = map(s.b)
      const id = `${s.face}:${Math.round(hit[0])}:${Math.round(hit[1])}`
      if (seen.has(id)) continue
      seen.add(id)
      const fa = map(tri.pts[s.face])
      const fb = map(tri.pts[(s.face + 1) % 3])
      const rg = ctx.createRadialGradient(hit[0], hit[1], 0, hit[0], hit[1], 0.2 * tri.side)
      rg.addColorStop(0, `rgba(255,255,255,${0.9 * s.energy})`)
      rg.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.strokeStyle = rg
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(fa[0], fa[1])
      ctx.lineTo(fb[0], fb[1])
      ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,0.95)'
      ctx.beginPath()
      ctx.arc(hit[0], hit[1], 2.6, 0, Math.PI * 2)
      ctx.fill()
    }

    this.bloom()
  }

  /** Three soft passes, no sharp pass: everything glows. */
  private bloom() {
    const o = this.out.getContext('2d')!
    const { dpr } = this
    o.setTransform(1, 0, 0, 1, 0, 0)
    o.globalCompositeOperation = 'source-over'
    o.clearRect(0, 0, this.out.width, this.out.height)
    o.globalCompositeOperation = 'lighter'
    const pass = (buf: HTMLCanvasElement | null, blur: number, alpha: number) => {
      let src: HTMLCanvasElement = this.light
      if (buf) {
        const b = buf.getContext('2d')!
        b.setTransform(1, 0, 0, 1, 0, 0)
        b.globalCompositeOperation = 'copy'
        b.filter = this.filters ? `blur(${(blur * dpr * buf.width) / this.light.width}px)` : 'none'
        b.drawImage(this.light, 0, 0, buf.width, buf.height)
        b.filter = 'none'
        src = buf
      }
      o.globalAlpha = alpha
      o.filter = !buf && this.filters ? `blur(${blur * dpr}px)` : 'none'
      o.drawImage(src, 0, 0, this.out.width, this.out.height)
      o.filter = 'none'
    }
    pass(this.small1, 34, 0.5)
    pass(this.small2, 12, 0.72)
    pass(this.filters ? null : this.half, 3.2, 0.85)
    o.globalAlpha = 1
  }
}
