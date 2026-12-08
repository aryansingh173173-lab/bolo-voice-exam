import {
  BackSide, BufferGeometry, CanvasTexture, CustomBlending, FrontSide, HalfFloatType, InterleavedBuffer,
  InterleavedBufferAttribute, LinearFilter, LinearSRGBColorSpace, Matrix4, Mesh, NoColorSpace, NoToneMapping,
  OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial,
  Vector3, Vector4, WebGLRenderTarget, WebGLRenderer, BufferAttribute,
} from 'three'

/**
 * Real-time glass prism: a rounded triangular prism rendered with analytic
 * refraction (two passes: back faces, then front faces sampling the scene).
 * Shading approach after vercel-labs/vgpu (MIT License, Copyright (c) Vercel, Inc.).
 */

const BG = [0x15 / 255, 0x15 / 255, 0x17 / 255]

/** Rounded triangle prism: apex up, centred at the origin, z in [-depth/2, depth/2]. */
function prismGeometry(side: number, depth: number, fillet: number) {
  const R = side / Math.sqrt(3)
  const corners: [number, number][] = [[0, R], [-side / 2, -R / 2], [side / 2, -R / 2]] // CCW from +z
  const cornerSegs = 4
  const bevelSegs = 4
  // Contour: tangent arcs around each corner.
  const contour: { p: [number, number]; n: [number, number] }[] = []
  for (let c = 0; c < 3; c++) {
    const v = corners[c]
    const prev = corners[(c + 2) % 3]
    const next = corners[(c + 1) % 3]
    const inPrev = Math.hypot(prev[0] - v[0], prev[1] - v[1])
    const inNext = Math.hypot(next[0] - v[0], next[1] - v[1])
    const bis = [(prev[0] - v[0]) / inPrev + (next[0] - v[0]) / inNext, (prev[1] - v[1]) / inPrev + (next[1] - v[1]) / inNext]
    const bl = Math.hypot(bis[0], bis[1])
    const centre = [v[0] + (bis[0] / bl) * fillet * 2, v[1] + (bis[1] / bl) * fillet * 2] // 1/sin(30°) = 2
    // Outward normals of the edges meeting here.
    const nIn = [prev[1] - v[1], -(prev[0] - v[0])].map((x) => -x / inPrev) as [number, number]
    const nOut = [next[1] - v[1], -(next[0] - v[0])].map((x) => x / inNext) as [number, number]
    let a0 = Math.atan2(nIn[1], nIn[0])
    let a1 = Math.atan2(nOut[1], nOut[0])
    while (a1 < a0) a1 += Math.PI * 2
    if (a1 - a0 > Math.PI) [a0, a1] = [a1 - Math.PI * 2, a0]
    for (let i = 0; i <= cornerSegs; i++) {
      const a = a0 + ((a1 - a0) * i) / cornerSegs
      const n: [number, number] = [Math.cos(a), Math.sin(a)]
      contour.push({ p: [centre[0] + n[0] * fillet, centre[1] + n[1] * fillet], n })
    }
  }
  // Rings: quarter-round from the back cap to the side wall, then to the front cap.
  const rings: { inset: number; z: number; nxy: number; nz: number }[] = []
  const half = depth / 2
  for (let j = 0; j <= bevelSegs; j++) {
    const th = ((Math.PI / 2 - 0.06) * j) / bevelSegs
    rings.push({ inset: fillet * (1 - Math.sin(th)), z: -(half - fillet) - fillet * Math.cos(th), nxy: Math.sin(th), nz: -Math.cos(th) })
  }
  for (let j = bevelSegs; j >= 0; j--) {
    const th = ((Math.PI / 2 - 0.06) * j) / bevelSegs
    rings.push({ inset: fillet * (1 - Math.sin(th)), z: half - fillet + fillet * Math.cos(th), nxy: Math.sin(th), nz: Math.cos(th) })
  }
  const data: number[] = []
  const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
    const l = Math.hypot(nx, ny, nz) || 1
    data.push(x, y, z, nx / l, ny / l, nz / l)
    return data.length / 6 - 1
  }
  const N = contour.length
  const ringStart: number[] = []
  for (const r of rings) {
    ringStart.push(data.length / 6)
    for (const c of contour) push(c.p[0] - c.n[0] * r.inset, c.p[1] - c.n[1] * r.inset, r.z, c.n[0] * r.nxy, c.n[1] * r.nxy, r.nz)
  }
  const idx: number[] = []
  const pos = (i: number) => new Vector3(data[i * 6], data[i * 6 + 1], data[i * 6 + 2])
  const nrm = (i: number) => new Vector3(data[i * 6 + 3], data[i * 6 + 4], data[i * 6 + 5])
  const tri = (a: number, b: number, c: number) => {
    // Wind every triangle so it faces along its normal.
    const f = pos(b).sub(pos(a)).cross(pos(c).sub(pos(a)))
    const n = nrm(a).add(nrm(b)).add(nrm(c))
    if (f.dot(n) >= 0) idx.push(a, b, c)
    else idx.push(a, c, b)
  }
  for (let j = 0; j < rings.length - 1; j++) {
    for (let k = 0; k < N; k++) {
      const a = ringStart[j] + k, b = ringStart[j] + ((k + 1) % N)
      const c = ringStart[j + 1] + k, d = ringStart[j + 1] + ((k + 1) % N)
      tri(a, b, d)
      tri(a, d, c)
    }
  }
  // Caps (flat normals).
  for (const [ring, z, nz] of [[0, -half, -1], [rings.length - 1, half, 1]] as const) {
    const centre = push(0, 0, z, 0, 0, nz)
    const start = data.length / 6
    for (let k = 0; k < N; k++) {
      const s = ringStart[ring] + k
      push(data[s * 6], data[s * 6 + 1], z, 0, 0, nz)
    }
    for (let k = 0; k < N; k++) tri(centre, start + k, start + ((k + 1) % N))
  }
  const geo = new BufferGeometry()
  const ib = new InterleavedBuffer(new Float32Array(data), 6)
  geo.setAttribute('position', new InterleavedBufferAttribute(ib, 3, 0))
  geo.setAttribute('normal', new InterleavedBufferAttribute(ib, 3, 3))
  geo.setIndex(new BufferAttribute(new Uint16Array(idx), 1))
  return geo
}

const COMMON = /* glsl */ `
uniform vec4 uPlanes[5];
uniform float uIor;
uniform float uF0;
uniform float uReflect;

vec3 srgbToLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 linearToSrgb(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }

float panel(vec3 d, vec3 c, vec2 size, float feather) {
  c = normalize(c);
  float f = dot(d, c);
  if (f <= 0.0) return 0.0;
  vec3 up = abs(c.y) > 0.99 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 t = normalize(cross(up, c));
  vec3 b = cross(c, t);
  vec2 p = abs(vec2(dot(d, t), dot(d, b)) / f) / size;
  float mx = 1.0 - smoothstep(1.0 - feather, 1.0 + feather, p.x);
  float my = 1.0 - smoothstep(1.0 - feather, 1.0 + feather, p.y);
  return mx * my;
}

// Analytic studio: dark room, darker back wall, lighter floor, three soft panels.
vec3 studio(vec3 d) {
  vec3 c = vec3(0.010);
  c = mix(c, vec3(0.004), smoothstep(0.0, -0.8, d.z));
  c = mix(c, vec3(0.022), smoothstep(0.0, -0.6, d.y));
  c += panel(d, vec3(-0.82, 0.08, 0.57), vec2(1.35, 1.1), 0.22) * vec3(0.82, 0.84, 0.88) * 0.011;
  c += panel(d, vec3(0.0, -0.707, 0.707), vec2(0.38, 0.62), 0.18) * vec3(1.0, 0.97, 0.91) * 0.22;
  c += panel(d, vec3(0.612, 0.354, 0.707), vec2(0.5, 0.16), 0.035) * vec3(0.76, 0.88, 1.0) * 20.0;
  c = c / (1.0 + c);
  c = pow(c, vec3(1.0 / 2.2));
  return srgbToLinear(c) * 2.3;
}

float fresnel(float cosi) { return uF0 + (1.0 - uF0) * pow(1.0 - clamp(cosi, 0.0, 1.0), 5.0); }

// Nearest ideal plane hit from p along d (inside the glass), skipping one plane.
float nextPlane(vec3 p, vec3 d, int skip, out int hitIdx) {
  float tmin = 1e9;
  hitIdx = -1;
  for (int i = 0; i < 5; i++) {
    if (i == skip) continue;
    float dn = dot(d, uPlanes[i].xyz);
    if (dn > 1e-4) {
      float t = (uPlanes[i].w - dot(p, uPlanes[i].xyz)) / dn;
      if (t > 0.0 && t < tmin) { tmin = t; hitIdx = i; }
    }
  }
  return tmin;
}

int planeOf(vec3 n) {
  int best = 0; float bd = -2.0;
  for (int i = 0; i < 5; i++) { float d = dot(n, uPlanes[i].xyz); if (d > bd) { bd = d; best = i; } }
  return best;
}
`

const VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`

const BACK_FRAG = /* glsl */ `
${COMMON}
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  vec3 V = normalize(vWorld - cameraPosition);
  vec3 N = normalize(vNormal);           // outward; faces away from the camera here
  float cosi = clamp(dot(V, N), 0.0, 1.0);
  vec3 T = refract(V, -N, uIor);
  bool tir = dot(T, T) < 1e-6;
  float w = tir ? 1.0 : fresnel(cosi);
  // Follow the inner reflection until it escapes the glass.
  vec3 dir = reflect(V, -N);
  vec3 p = vWorld;
  int skip = planeOf(N);
  vec3 col = vec3(0.0);
  for (int b = 0; b < 3; b++) {
    int idx;
    float t = nextPlane(p, dir, skip, idx);
    if (idx < 0) break;
    vec3 n = uPlanes[idx].xyz;
    p += dir * t;
    vec3 o = refract(dir, -n, uIor);
    if (dot(o, o) > 1e-6) { col = studio(normalize(o)) * (1.0 - fresnel(dot(dir, n))); break; }
    dir = reflect(dir, -n);
    skip = idx;
  }
  gl_FragColor = vec4(col * uReflect * w, w);
}`

const FRONT_FRAG = /* glsl */ `
${COMMON}
uniform sampler2D uScene;
uniform mat4 uViewProj;
uniform vec3 uAbsorb;
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  vec3 V = normalize(vWorld - cameraPosition);
  vec3 N = normalize(vNormal);
  float facing = clamp(dot(-V, N), 0.0, 1.0);
  float F = fresnel(facing);
  vec3 env = studio(reflect(V, N));
  vec3 T = refract(V, N, 1.0 / uIor);
  int idx;
  float t = nextPlane(vWorld, T, planeOf(N), idx);
  t = idx < 0 ? 0.0 : t;
  vec3 exitP = vWorld + T * t;
  vec4 clip = uViewProj * vec4(exitP, 1.0);
  vec2 uv = clamp(clip.xy / clip.w * 0.5 + 0.5, 0.001, 0.999);
  vec3 trans = texture(uScene, uv).rgb * exp(-uAbsorb * t);
  float lum = dot(env, vec3(0.2126, 0.7152, 0.0722));
  vec3 hl = vec3(smoothstep(0.5, 0.82, lum) * clamp(uReflect * 0.4, 0.0, 0.7) * (0.65 + 0.35 * pow(1.0 - facing, 1.5)));
  vec3 col = trans * (1.0 - F) + env * uReflect * F + hl;
  // Soft shoulder above 0.8 instead of a filmic curve.
  col = mix(col, 0.8 + 0.2 * (1.0 - exp(-(col - 0.8) / 0.2)), step(0.8, col));
  gl_FragColor = vec4(linearToSrgb(col), 1.0);
}`

const QUAD_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`

const BG_FRAG = /* glsl */ `
uniform sampler2D uLight;
uniform vec3 uBg;
varying vec2 vUv;
vec3 srgbToLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
void main() {
  vec4 l = texture(uLight, vUv);
  vec3 light = srgbToLinear(l.rgb) * l.a;
  vec3 bg = srgbToLinear(uBg);
  gl_FragColor = vec4(1.0 - (1.0 - bg) * (1.0 - light), 1.0);
}`

const COPY_FRAG = /* glsl */ `
uniform sampler2D uScene;
varying vec2 vUv;
vec3 linearToSrgb(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main() { gl_FragColor = vec4(linearToSrgb(texture(uScene, vUv).rgb), 1.0); }`

export class Glass {
  private renderer: WebGLRenderer
  private rt: WebGLRenderTarget
  private camera = new PerspectiveCamera(48, 1, 1, 10000)
  private quadCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private bgScene = new Scene()
  private copyScene = new Scene()
  private backScene = new Scene()
  private frontScene = new Scene()
  private lightTex: CanvasTexture
  private back: ShaderMaterial
  private front: ShaderMaterial
  private mesh: Mesh | null = null
  private backMesh: Mesh | null = null
  private viewProj = new Matrix4()
  private size = { W: 1, H: 1, cx: 0, cy: 0, S: 1 }

  static supported() {
    try {
      return !!document.createElement('canvas').getContext('webgl2')
    } catch {
      return false
    }
  }

  constructor(canvas: HTMLCanvasElement, light: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' })
    this.renderer.autoClear = false
    this.renderer.outputColorSpace = LinearSRGBColorSpace
    this.renderer.toneMapping = NoToneMapping
    this.renderer.setClearColor(0x151517, 1)
    this.rt = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: true, minFilter: LinearFilter, magFilter: LinearFilter })
    this.lightTex = new CanvasTexture(light)
    this.lightTex.colorSpace = NoColorSpace
    this.lightTex.minFilter = LinearFilter
    this.lightTex.generateMipmaps = false

    const planes = Array.from({ length: 5 }, () => new Vector4())
    const shared = {
      uPlanes: { value: planes },
      uIor: { value: 1.645 },
      uF0: { value: ((1.645 - 1) / (1.645 + 1)) ** 2 },
      uReflect: { value: 2.14 },
    }
    const quad = new PlaneGeometry(2, 2)
    this.bgScene.add(new Mesh(quad, new ShaderMaterial({
      vertexShader: QUAD_VERT, fragmentShader: BG_FRAG, depthTest: false, depthWrite: false,
      uniforms: { uLight: { value: this.lightTex }, uBg: { value: new Vector3(...BG) } },
    })))
    this.copyScene.add(new Mesh(quad, new ShaderMaterial({
      vertexShader: QUAD_VERT, fragmentShader: COPY_FRAG, depthTest: false, depthWrite: false,
      uniforms: { uScene: { value: this.rt.texture } },
    })))
    this.back = new ShaderMaterial({
      vertexShader: VERT, fragmentShader: BACK_FRAG, side: BackSide, transparent: true,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, depthWrite: false,
      uniforms: { ...shared },
    })
    this.front = new ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRONT_FRAG, side: FrontSide,
      uniforms: { ...shared, uScene: { value: this.rt.texture }, uViewProj: { value: this.viewProj }, uAbsorb: { value: new Vector3() } },
    })
  }

  layout(W: number, H: number, dpr: number, cx: number, cy: number, S: number) {
    const sizeChanged = W !== this.size.W || H !== this.size.H
    const prismChanged = Math.abs(S - this.size.S) > 0.5 || !this.mesh
    this.size = { W, H, cx, cy, S }
    if (sizeChanged) {
      this.renderer.setPixelRatio(dpr)
      this.renderer.setSize(W, H, false)
      this.rt.setSize(Math.round(W * dpr), Math.round(H * dpr))
    }
    if (prismChanged) {
      const geo = prismGeometry(S, (S * 0.3) / 0.57, (S * 0.008) / 0.57)
      this.mesh?.geometry.dispose()
      if (this.mesh) this.frontScene.remove(this.mesh)
      if (this.backMesh) this.backScene.remove(this.backMesh)
      this.mesh = new Mesh(geo, this.front)
      this.backMesh = new Mesh(geo, this.back)
      this.frontScene.add(this.mesh)
      this.backScene.add(this.backMesh)
      const R = S / Math.sqrt(3)
      const half = (S * 0.3) / 0.57 / 2
      const planes = this.front.uniforms.uPlanes.value as Vector4[]
      // Side faces (outward normals, inradius R/2), then front and back.
      const sides: [number, number][] = [[Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)], [0, -1], [-Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)]]
      sides.forEach(([x, y], i) => planes[i].set(x, y, 0, R / 2))
      planes[3].set(0, 0, 1, half)
      planes[4].set(0, 0, -1, half)
      const k = 0.57 / S
      ;(this.front.uniforms.uAbsorb.value as Vector3).set(1 * k, 1 * k, 0.54 * k)
    }
  }

  /** Orbit the camera by yaw/pitch (radians) and return a plane -> screen mapper. */
  aim(yaw: number, pitch: number) {
    const { W, H, cx, cy } = this.size
    const D = H / 2 / Math.tan((24 * Math.PI) / 180)
    const cam = this.camera
    cam.aspect = W / H
    cam.near = D * 0.1
    cam.far = D * 10
    cam.position.set(D * Math.sin(yaw) * Math.cos(pitch), D * Math.sin(pitch), D * Math.cos(yaw) * Math.cos(pitch))
    cam.lookAt(0, 0, 0)
    cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    this.viewProj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    const m = this.viewProj.elements
    return (p: [number, number]): [number, number] => {
      const x = p[0] - cx
      const y = -(p[1] - cy)
      const cxw = m[0] * x + m[4] * y + m[12]
      const cyw = m[1] * x + m[5] * y + m[13]
      const cw = m[3] * x + m[7] * y + m[15]
      return [((cxw / cw + 1) / 2) * W, ((1 - cyw / cw) / 2) * H]
    }
  }

  render() {
    const r = this.renderer
    this.lightTex.needsUpdate = true
    r.setRenderTarget(this.rt)
    r.clear()
    r.render(this.bgScene, this.quadCam)
    r.render(this.backScene, this.camera)
    r.setRenderTarget(null)
    r.clear()
    r.render(this.copyScene, this.quadCam)
    r.render(this.frontScene, this.camera)
  }

  dispose() {
    this.mesh?.geometry.dispose()
    this.rt.dispose()
    this.lightTex.dispose()
    this.back.dispose()
    this.front.dispose()
    this.renderer.dispose()
  }
}
