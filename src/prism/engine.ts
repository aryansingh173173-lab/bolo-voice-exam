import { triangle, type V2 } from './optics'
import { LightPainter } from './light'
import { Glass } from './glass'

/**
 * Hero light show: a white beam steered by the pointer refracts through a
 * glass prism into a rainbow. Returns a cleanup function.
 */
export function startPrism(opts: {
  stage: HTMLElement
  gl: HTMLCanvasElement
  fx: HTMLCanvasElement
  /** Bottom of the hero copy, in stage px (used to place the prism on phones). */
  copyBottom: () => number
}) {
  const { stage, gl, fx } = opts
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const painter = new LightPainter(fx)
  let glass: Glass | null = null
  try {
    if (Glass.supported()) glass = new Glass(gl, fx)
  } catch {
    glass = null
  }
  gl.style.display = glass ? 'block' : 'none'
  fx.style.display = glass ? 'none' : 'block'

  let W = 1, H = 1, mobile = false
  let tri = triangle(0, 0, 1)

  const layout = () => {
    W = Math.max(1, stage.clientWidth)
    H = Math.max(1, stage.clientHeight)
    const dpr = Math.min(devicePixelRatio || 1, 2)
    mobile = W < 820
    painter.mobile = mobile
    painter.resize(W, H, mobile ? Math.min(dpr, 1.5) : dpr)
    let S: number, cx: number, cy: number
    if (!mobile) {
      S = Math.min(W * 0.36, H * 0.62)
      cx = W * 0.66
      cy = H * 0.53
    } else {
      S = Math.min(W * 0.72, H * 0.4, 400)
      cx = W / 2
      const cb = opts.copyBottom()
      cy = Math.max(cb + 30 + S * 0.62, (cb + 30 + H) / 2)
    }
    tri = triangle(cx, cy, S)
    // Phones: render the glass at up to 1.5x, not 2x; it looks the same and costs about half the GPU work.
    glass?.layout(W, H, mobile ? Math.min(dpr, 1.5) : dpr, cx, cy, S)
  }

  // ---- pointer ----------------------------------------------------------------
  const target = { x: 0.5, y: 0.5 }
  const orbitTarget = { x: 0, y: 0 }
  const aim: [number, number] = [0.5, 0.5]
  const orbit = { x: 0, y: 0 }
  let lastMove = -1e9

  const fromClient = (cx: number, cy: number) => {
    const r = stage.getBoundingClientRect()
    target.x = Math.min(1, Math.max(0, (cx - r.left) / r.width))
    target.y = Math.min(1, Math.max(0, (cy - r.top) / r.height))
    lastMove = performance.now()
    if (!mobile) {
      orbitTarget.x = target.x * 2 - 1
      orbitTarget.y = target.y * 2 - 1
    }
  }
  const onMove = (e: PointerEvent) => {
    if (e.isPrimary) fromClient(e.clientX, e.clientY)
  }
  const onTouch = (e: TouchEvent) => {
    const t = e.touches[0]
    if (t) fromClient(t.clientX, t.clientY)
  }
  const onLeave = (e: PointerEvent) => {
    if (!e.relatedTarget) {
      orbitTarget.x = 0
      orbitTarget.y = 0
    }
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerdown', onMove)
  window.addEventListener('touchmove', onTouch, { passive: true })
  document.addEventListener('pointerout', onLeave)

  // ---- loop -------------------------------------------------------------------
  let raf = 0
  let visible = true
  let last = performance.now()
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible) kick()
  })
  io.observe(stage)

  const frame = (now: number) => {
    raf = 0
    if (!visible || document.hidden) return
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    const t = now / 1000
    // Idle desktops and phones: a virtual pointer circles slowly.
    if (!reduced && (mobile || now - lastMove > 6000)) {
      const a = (t / 18) * Math.PI * 2
      target.x = 0.5 + 0.34 * Math.cos(a)
      target.y = 0.5 + 0.34 * Math.sin(a)
      if (!mobile && now - lastMove > 6000) {
        orbitTarget.x *= 0.98
        orbitTarget.y *= 0.98
      }
    }
    const ease = (k: number) => 1 - Math.pow(1 - k, dt * 60)
    aim[0] += (target.y - aim[0]) * ease(0.12)
    aim[1] += (target.x - aim[1]) * ease(0.12)
    orbit.x += (orbitTarget.x - orbit.x) * ease(0.08)
    orbit.y += (orbitTarget.y - orbit.y) * ease(0.08)

    const deg = Math.PI / 180
    const map = glass ? glass.aim(orbit.x * 3.5 * deg, -orbit.y * 3.5 * deg) : (p: V2) => p
    painter.draw(tri, aim, map, reduced ? 0 : dt, reduced ? 0 : t)
    if (glass) glass.render()
    else outline()
    raf = requestAnimationFrame(frame)
  }
  const kick = () => {
    if (!raf) {
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }
  const outline = () => {
    const c = fx.getContext('2d')!
    const s = fx.width / W
    c.setTransform(s, 0, 0, s, 0, 0)
    c.globalCompositeOperation = 'source-over'
    c.strokeStyle = 'rgba(255,255,255,0.35)'
    c.lineWidth = 1
    c.beginPath()
    tri.pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])))
    c.closePath()
    c.stroke()
  }

  let resizeTimer: ReturnType<typeof setTimeout> | undefined
  const ro = new ResizeObserver(() => {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(() => {
      layout()
      kick()
    }, 60)
  })
  ro.observe(stage)
  const onVis = () => kick()
  document.addEventListener('visibilitychange', onVis)
  layout()
  void document.fonts?.ready.then(() => {
    layout()
    kick()
  })
  kick()

  return () => {
    cancelAnimationFrame(raf)
    io.disconnect()
    ro.disconnect()
    clearTimeout(resizeTimer)
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerdown', onMove)
    window.removeEventListener('touchmove', onTouch)
    document.removeEventListener('pointerout', onLeave)
    document.removeEventListener('visibilitychange', onVis)
    glass?.dispose()
  }
}
