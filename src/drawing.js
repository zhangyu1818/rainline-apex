import * as T from 'three/webgpu'
import {
  normalMap,
  texture,
  vec2,
  vec3,
  dot,
  positionLocal,
  mix,
  normalViewGeometry,
  normalWorldGeometry,
  positionWorld,
} from 'three/tsl'
import { cut, steps } from './bands'

export function backdrop(name, normal, glow = false, finish, progress) {
  const m = new T.MeshBasicNodeMaterial({ name })
  m.lights = false
  m.pen = glow ? -0.318 : -0.93
  m.normalMap = normal
  const grain = normalMap(texture(normal), vec2(0.134))
  const sun = dot(normalWorldGeometry, vec3(-0.48, 0.809, 0.326)).add(grain.y.mul(0.092))
  const overhang = cut(positionWorld.y, 0.84).oneMinus().mul(0.229)
  const planes = steps(
    sun.sub(overhang),
    vec3(0.21, 0.155, 0.43),
    vec3(0.765, 0.787, 1.053),
    vec3(1.49, 1.413, 1.431),
    0.181,
    0.717,
  )
  const bounce = dot(normalViewGeometry, vec3(0.73, 0.26, 0.56))
  const edge = cut(bounce, 0.928)
  m.colorNode = glow ? vec3(1.57).add(grain.y.mul(0.096)) : planes.add(edge.mul(0.39))
  if (finish) {
    const coords = vec2(
      positionWorld.x.add(progress).add(positionWorld.z.mul(0.314)),
      positionWorld.y.add(positionWorld.z.mul(0.91)),
    ).div(3)
    const sample = texture(finish, coords)
    const bumps = dot(sample.xy.sub(0.5), vec2(-0.81, 1.16))
    const worn = sample.b.sub(0.51).mul(0.687).add(bumps.mul(0.24)).add(0.964)
    const patina = sample.a.sub(0.6).mul(0.38).add(0.953)
    const grazing = cut(sun.add(bumps.mul(0.18)), 0.9).mul(0.093)
    m.colorNode = m.colorNode.mul(worn).mul(patina).add(grazing)
  }
  if (name === 'Enamel signs') {
    const window = positionLocal.x.add(positionLocal.y.mul(0.524))
    const sharp = cut(window.sub(0.138).abs(), 0.086).oneMinus()
    const band = cut(window.sub(0.302).abs(), 0.023).oneMinus()
    const strip = sharp.max(band).mul(cut(normalWorldGeometry.z, 0.9))
    m.colorNode = m.colorNode.mul(strip.mul(0.196).add(0.913))
  }
  return m
}

function carve(points, bevel = 0.024) {
  const path = new T.Shape(points.map((p) => new T.Vector2(...p)))
  const geometry = new T.ExtrudeGeometry(path, {
    depth: 1,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
  })
  geometry.translate(0, 0, -0.5)
  return geometry
}

function bow(a, b, c) {
  const curve = new T.QuadraticBezierCurve3(...[a, b, c].map((q) => new T.Vector3(...q)))
  return new T.TubeGeometry(curve, 30, 0.023, 8, false)
}

export function fascia(profile, bevel = 0.008) {
  return carve(profile, bevel).rotateY(-Math.PI / 2)
}

const vent = new T.BoxGeometry(1, 1, 1)
const brace = carve(
  [
    [-0.5, -0.49],
    [-0.44, 0.49],
    [0.47, 0.49],
    [0.47, 0.39],
    [-0.351, 0.39],
    [-0.402, -0.49],
  ],
  0.004,
)
const pipe = new T.CylinderGeometry(0.5, 0.5, 1, 14).rotateZ(Math.PI / 2)
const arc = Array.from({ length: 20 }, (_, j) => {
  const a = (j / 19) * Math.PI * 0.5
  return [0.92 * Math.sin(a), 0.49 * Math.cos(a)]
})
const awning = fascia([...arc, ...arc.map(([z, y]) => [z * 0.89, y * 0.81]).reverse()])
const spar = carve(
  [
    [-0.21, 0],
    [0.18, 0],
    [0.055, 0.66],
    [0.41, 1],
    [-0.025, 1],
    [-0.29, 0.68],
  ],
  0.013,
)
const beam = carve(
  [
    [-0.53, -0.4],
    [-0.24, 0.41],
    [0.53, 0.41],
    [0.24, -0.4],
  ],
  0.014,
)
const rib = fascia([
  [-0.22, -0.15],
  [0.18, -0.15],
  [0.18, 2.18],
  [0.36, 2.69],
  [0.86, 3.28],
  [1.46, 3.65],
  [2.23, 3.86],
  [2.29, 4.1],
  [1.35, 3.96],
  [0.61, 3.52],
  [0, 2.9],
  [-0.22, 2.17],
])
const wiring = bow([-6, 0, 0], [0, -1.15, 0], [6, 0, 0])
const night = 0x151330,
  steel = 0x576991,
  indigo = 0x2a3161,
  bone = 0xffebc5
const lampColors = [0x5cdaff, 0xffc268, 0xff7135, 0xff4c86, 0x78e0f2, 0xff9b53]

export function architecture(group, index, zone, paint, glow) {
  const pieces = new Map()
  const dummy = new T.Object3D()
  const theme = lampColors[zone]
  const add = (geo, x, y, z, w, h, d, pigment, power = 0, angle = 0) => {
    let batch = pieces.get(geo)
    if (!batch) {
      batch = [[], []]
      pieces.set(geo, batch)
    }
    dummy.position.set(x, y, z)
    dummy.rotation.z = angle
    dummy.scale.set(w, h, d)
    dummy.updateMatrix()
    batch[power ? 1 : 0].push([dummy.matrix.clone(), new T.Color(pigment).multiplyScalar(power || 1)])
  }
  if (zone === 1) {
    add(wiring, 0, 4.085, -6.46, 1, 0.5, 1, night)
    add(awning, 0, 2.884, -9.806, 11.99, 1.56, 1.88, 0x786587)
    for (const side of [-1, 1]) add(spar, side * 3, -1.076, -8.527, 1, 4.27, 0.33, 0x467a93)
    add(pipe, 0, 3.046, -8.12, 12, 0.119, 0.134, bone, 1.19)
    for (let j = 0; j < 10; j++)
      add(beam, -5.45 + j * 1.2, -0.372, -4.67, 0.925, 1.11, 0.105, j % 2 ? steel : indigo)
  }
  if (zone === 2) {
    for (let i = -6; i < 6; i += 4) {
      for (let k = 0; k < 3; k++) add(pipe, i + 2, 0.446 + k * 0.14, -4.002, 4, 0.055, 0.06, indigo)
      add(rib, i, 0, -4.161, 0.373, 1, 1, 0x6a4f63)
      add(rib, i + 0.18, 0, -4.082, 0.047, 0.991, 1, theme, 1.76)
    }
    add(pipe, 0, 2.909, -3.951, 12, 0.169, 0.191, indigo)
    add(pipe, 0, 1.34, -3.954, 12, 0.104, 0.093, 0xffab4f, 1.05)
  }
  if (zone === 4) {
    for (let j = 0; j < 4; j++) {
      const a = -4.5 + 3 * j
      add(vent, a, -0.81, -5.118, 2.941, 0.234, 0.565, steel)
      for (const s of [-1, 1])
        add(vent, a + s * 0.691, -0.418, -5.083, 1.878, 0.094, 0.146, indigo, 0, s * 0.59)
    }
  }
  if (zone === 5) {
    for (const x of [-3, 3]) {
      add(spar, x, -2.05, -4.69, 1.728, 4.12, 0.38, 0x564574)
      add(beam, x + 0.073, 1.98, -4.49, 1.968, 0.704, 0.124, night)
      for (let j = -2; j <= 2; j++) add(beam, x + j * 0.28, 1.98, -4.404, 0.22, 0.54, 0.043, theme, 1.64)
    }
    add(wiring, 0, 2.986, -4.493, 1, 1, 1, night)
  }
  for (const [geometry, batches] of pieces) {
    batches.forEach((items, i) => {
      if (!items.length) return
      const mesh = new T.InstancedMesh(geometry, i ? glow : paint, items.length)
      items.forEach(([matrix, c], k) => {
        mesh.setMatrixAt(k, matrix)
        mesh.setColorAt(k, c)
      })
      if (i) mesh.layers.enable(1)
      group.add(mesh)
    })
  }
}
