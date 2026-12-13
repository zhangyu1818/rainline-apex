import { market } from './market'
import { guardrails } from './guardrail'
import { uniform } from 'three/tsl'
import { structures } from './infrastructure'
import { backdrop, architecture } from './drawing'
import * as T from 'three/webgpu'
import { express } from './express'
import { rng } from './paint'

import { length, districtSpan } from './route'
const streetScale = 6.5 / 7.6
const tint = (hex, f = 1) => new T.Color(hex).multiplyScalar(f)
const cyan = 0x62eaff,
  sun = 0xffaa44,
  peach = 0xffdfa0
const dark = 0x111338,
  black = 0x0b0921,
  rail = 0x443969,
  steel = 0x536498,
  pale = 0x93c1d3
const shades = [
  [0x4adfff, 0x463ea2],
  [0xffcc67, 0x4255ab],
  [0xff9c37, 0x8f3735],
  [0xff3678, 0x9e318e],
  [0x66e8fd, 0x0c8b96],
  [0xffae6a, 0x4c46ba],
].map((group) => group.map((h) => tint(h)))
const blockGeo = new T.BoxGeometry()
let paintMat, glowMat
const facets = []
for (let i = 0; i < blockGeo.attributes.normal.count; i++) {
  const n = blockGeo.attributes.normal
  const value =
    0.79 *
    (n.getY(i) > 0.5
      ? 1.04
      : n.getY(i) < -0.5
        ? 0.28
        : n.getX(i) > 0.5
          ? 0.56
          : n.getX(i) < -0.5
            ? 0.77
            : 0.88)
  facets.push(value * 0.91, value * 0.97, value)
}
blockGeo.setAttribute('color', new T.Float32BufferAttribute(facets, 3))
const lightGeo = new T.BoxGeometry()

const dummy = new T.Object3D()
function parts(root) {
  const boxes = [[], []]
  function box(x, y, z, a, b, c, color, lit = 0, rot = 0, twist = 0, tilt = 0) {
    dummy.position.set(x, y, z)
    dummy.scale.set(a, b, c)
    dummy.rotation.set(tilt, twist, rot)
    dummy.updateMatrix()
    boxes[lit ? 1 : 0].push([dummy.matrix.clone(), tint(color, lit || 1)])
  }
  function finish() {
    for (let i = 0; i < 2; i++) {
      if (!boxes[i].length) continue
      const mesh = new T.InstancedMesh(i ? lightGeo : blockGeo, i ? glowMat : paintMat, boxes[i].length)
      boxes[i].forEach(([matrix, color], j) => {
        mesh.setMatrixAt(j, matrix)
        mesh.setColorAt(j, color)
      })
      if (i) mesh.layers.enable(1)
      root.add(mesh)
    }
  }
  return [box, finish]
}

function tower(box, rand, x, y, z, w, d) {
  const face = z + d / 2
  const col = rand() > 0.43 ? 0x10243e : 0x142f4d
  box(x, y - 6, z, w, 12, d, col)
  box(x, y, z, w + 0.1, 0.165, d + 0.13, 0x2c4e6b)
  box(x, y + 0.2, z, w * 0.7, 0.47, d * 0.6, dark)
  const cols = Math.floor(w / 0.65)
  for (let j = 0; j < 6; j++) {
    const h = y - 0.975 - j * 2.84
    box(x, h, face, w - 0.22, 0.74, 0.08, black)
    box(x, h - 0.39, face, w, 0.078, 0.105, 0x2c4c6e)
    for (let k = 0; k < cols; k++) {
      const on = rand() > 0.35,
        palette = [0x69acc4, 0x42cfea, 0xffae56, 0xa4dbee, 0x387ea0, 0x5087d6]
      const c = on ? palette[Math.floor(rand() * palette.length)] : 0x0d243d
      const t = x - w / 2 + 0.43 + (k * (w - 0.28)) / cols
      box(t, h, face + 0.052, 0.48, 1.11, 0.03, c, on ? 0.2 + rand() * 0.75 : 0.7)
      if (on && rand() > 0.73) box(t, h - 0.126, face + 0.08, 0.47, 0.043, 0.03, dark)
    }
  }
}

const graphite = 0x375371

function subway(box) {
  box(0, -1.03, -8.908, 12, 1.728, 0.854, 0x26314a)
  box(0, -1.46, -6.53, 12, 0.39, 3.96, rail)
  box(0, -1.24, -6.53, 12, 0.13, 3.96, dark)
  for (const s of [-1, 1]) box(0, -1.066, -6.53 + s * 0.824, 12, 0.114, 0.111, pale)
  for (let i = -5.947; i < 6; i += 0.5) box(i, -1.143, -6.53, 0.172, 0.072, 2.04, steel)
  box(0, 0.052, -4.66, 12, 0.118, 0.084, 0x8cc8de)
  box(0, 0.16, -4.623, 12, 0.049, 0.029, peach, 1.6)
  for (const i of [-5, 1]) {
    box(i, 1.36, -8.72, 0.15, 5.07, 0.197, steel)
    box(i, 3.87, -7.46, 0.125, 0.092, 2.68, pale)
    box(i + 0.1, 2.917, -8.72, 0.23, 0.21, 0.31, coalBlue)
  }
  box(0, 3.85, -6.53, 12, 0.018, 0.024, dark)
  box(0, 3.625, -6.53, 12, 0.013, 0.017, dark)
}
const coalBlue = 0x193d5b

function tunnel(box) {
  box(0, 1.84, -4.44, 12, 4.94, 0.38, 0x393048)
  for (let i = -6; i < 6; i += 1.5) {
    box(i + 0.745, 1.939, -4.21, 1.471, 3.96, 0.166, 0x62444a)
    box(i + 0.745, 1.73, -4.102, 1.487, 0.46, 0.07, 0x35253a)
    box(i + 0.745, 0.999, -4.103, 1.487, 0.63, 0.061, 0x956046)
    box(i + 0.745, 2.553, -4.109, 1.457, 0.283, 0.08, 0xffca6a, 2.85)
    box(i + 0.745, 2.048, -4.093, 1.457, 0.065, 0.092, 0xfb6328, 1.58)
    for (let j = 0; j < 6; j++)
      box(i + 0.192 + j * 0.211, 1.712, -4.049, 0.099, 0.246, 0.029, 0xff913d, 0.86, 0.4)
  }
  for (let i = -6; i < 6; i += 4) {
    box(i, 1.84, -4.069, 0.284, 4, 0.34, 0x2a2737)
    box(i, 3.39, -3.681, 0.352, 1.693, 0.33, 0x493b45, 0, 0, 0, 0.68)
    box(i, 3.94, -2.378, 0.385, 0.31, 2.169, dark)
    box(i, 3.764, -2.298, 0.243, 0.087, 1.841, peach, 3)
    box(i, 1.821, -3.85, 0.13, 1.811, 0.08, sun, 2.13)
    box(i + 0.48, 1.561, -3.991, 0.441, 0.68, 0.231, 0xac3028)
    box(i + 0.48, 1.778, -3.838, 0.298, 0.083, 0.057, 0xffeba4, 2)
  }
  box(0, 3.056, -3.919, 12, 0.153, 0.331, 0x101d31)
  box(0, 0.758, 5.228, 12, 0.092, 0.35, 0x543639)
  box(0, 0.809, 5.228, 12, 0.039, 0.24, sun, 0.74)
}

function wharf(box, rand) {
  for (let s of [-1, 1]) {
    box(0, -2.71, 10 * s, 12, 0.12, 14, 0x0d314c)
    for (let i = 0; i < 92; i++) {
      const z = rand() * 10
      box(
        rand() * 12 - 6,
        -2.61,
        s * (4.21 + z),
        rand() * 1.36 + 0.1,
        0.012,
        0.063,
        rand() > 0.87 ? 0xffc977 : 0x3eb3cc,
        rand() * 0.5,
      )
    }
  }
}

function flyover(box) {
  box(0, 1.099, -6.941, 12, 0.83, 3.25, 0x2e3c53)
  box(0, 1.635, -5.36, 12, 0.311, 0.26, steel)
  box(0, 1.758, -5.191, 12, 0.047, 0.063, sun, 1.9)
  box(0, 0.646, -5.321, 12, 0.097, 0.385, 0x164567)
  for (let i = -6; i < 6; i += 1.5) {
    box(i, 1.993, -5.347, 0.114, 0.541, 0.09, pale)
    box(i + 0.75, 2.063, -5.347, 1.5, 0.061, 0.066, rail)
    box(i + 0.75, 1.034, -5.29, 1.388, 0.083, 0.089, 0x4286b3, 0.92)
    box(i, 0.041, -6.66, 0.53, 1.82, 0.56, 0x353951, 0, 0.702)
    box(i + 0.812, 0.041, -6.66, 0.53, 1.82, 0.56, 0x262438, 0, -0.702)
    box(i + 0.11, -0.465, -6.334, 0.116, 1.36, 0.23, peach, 1.82, 1.092)
  }
  for (let i of [-5, 1]) {
    box(i, 0.98, -4.68, 0.285, 4.5, 0.396, graphite)
    box(i, 1.597, -4.426, 0.169, 1.423, 0.155, sun, 2.42)
    box(i, 2.996, -4.38, 0.423, 0.421, 0.661, 0x1c253a)
    box(i - 0.127, 1.561, -4.445, 0.032, 2.817, 0.032, 0xf9521b, 1.267)
  }
}

export function districts(scene, post, surfaces, textures) {
  const progress = uniform(0)
  const rails = guardrails(textures, progress, streetScale)
  const normalMap = surfaces['Polar visor']
  paintMat = backdrop('Night indigo', surfaces.Gunmetal, false, textures.concrete, progress)
  paintMat.vertexColors = true
  glowMat = backdrop('Enamel signs', normalMap, true)
  const architectural = backdrop('Painted steel', surfaces.Gunmetal, false, textures.metal, progress)
  const tiles = []
  const pylons = []
  const lamps = []
  const detail = structures(surfaces, textures, progress)
  const train = express(surfaces, textures)
  scene.add(train)
  const shops = market(surfaces, textures, progress)
  const layouts = [null, subway, tunnel, null, wharf, flyover]
  const tileCount = length / 12
  for (let i = 0; i < tileCount; i++) {
    const group = new T.Group(),
      rand = rng(3811 + i * 19319)
    const zone = Math.floor(((i + 8) % tileCount) / (districtSpan / 12))
    const setting = new T.Group()
    group.add(setting)
    const [box, finish] = parts(setting)
    if (zone === 2) setting.position.z = -1.018
    rails(group, zone, 12 * i - 3.7)
    detail(group, setting, i, zone)
    architecture(setting, i, zone, architectural, glowMat)
    if (zone !== 2 && zone !== 4 && (zone !== 1 || i % 2 === 0)) {
      pylons.push(group)
      const p = post.clone()
      p.position.set(0, 0.241, -4.56)
      box(0, 0.083, -4.558, 0.52, 0.319, 0.592, steel)
      p.traverse((obj) => obj.layers.enable(1))
      group.add(p)
    }
    if (zone === 0 || zone === 3) shops(group, i, zone)
    else layouts[zone](box, rand)
    if (zone !== 2 && zone !== 4) {
      for (let j = 0; j < 3; j++) {
        const x = j * 4 - 4
        tower(box, rand, x, rand() * 4 + 1.439, zone === 1 ? -13.21 : -10.78, 3.946, 3.37)
        tower(box, rand, x, rand() * 6 + 0.85, zone === 1 ? -17.1 : -14.832, 3.84, 3.432)
      }
    }
    if (zone !== 4 && zone !== 2) {
      for (let j = 0; j < 3; j++) {
        const x = j * 4 - 4
        tower(box, rand, x, -0.61 - rand() * 2.26, 7.816, 3.875, 3.331)
      }
      box(0, -4.162, 7.01, 12, 0.16, 8.6, 0x0d293d)
      for (let j = 0; j < 8; j++) {
        box(j * 1.5 - 6, -4.031, 4.93, 1.01, 0.13, 0.135, cyan, 0.88)
        box(j * 1.5 - 6, -4.031, 5.92, 0.72, 0.13, 0.176, sun, 1.276)
      }
    }
    finish()
    group.scale.z = streetScale
    scene.add(group)
    tiles.push(group)
  }
  const accent = new T.Color(),
    sky = new T.Color()
  return function drive(distance) {
    progress.value = distance % 12
    for (let i = 0; i < tileCount; i++) {
      const x = T.MathUtils.euclideanModulo(12 * i - 3.7 - distance + length / 2, length) - length / 2
      tiles[i].position.x = x
      tiles[i].visible = Math.abs(x) < 30
    }
    const station = ((distance + 105.7) % length) / districtSpan
    const zone = Math.floor(station)
    const a = shades[zone],
      b = shades[(zone + 1) % 6]
    const t = T.MathUtils.smoothstep(station - zone, 0.84, 1)
    accent.lerpColors(a[0], b[0], t)
    sky.lerpColors(a[1], b[1], t)
    train.position.set(40 - (distance - 366) * 0.228, -1.009, -5.58)
    train.visible = Math.abs(train.position.x - 20) < 35
    lamps.length = 0
    for (const tile of pylons) if (Math.abs(tile.position.x) < 18) lamps.push(tile.position.x)
    return { accent, sky, zone, lamps }
  }
}
