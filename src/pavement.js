import * as T from 'three/webgpu'
import { length, path, distance, speed } from './route.js'
import { rng } from './paint.js'

const { sin, cos, exp, abs, min, max, sqrt, floor } = Math
const span = 12,
  width = 6.5,
  density = 24
const columns = span * density,
  rows = width * density
const count = length / span
const smooth = (x) => {
  const u = min(1, max(0, x))
  return u * u * (3 - 2 * u)
}

function panel(id, defect) {
  const rand = rng((id + 1) * 15647)
  const geometry = new T.PlaneGeometry(span, width, columns, rows)
  geometry.rotateX(-Math.PI / 2)
  const p = geometry.getAttribute('position')
  const wear = new Float32Array(p.count * 3)
  const wave = 0.006 * rand() + 0.003
  const slope = rand() - 0.5
  const cutX = 1.8 + rand() * 8.3,
    cutZ = (id % 2 ? 1 : -1) * (rand() * 1.87 + 0.59)
  const dx = 0.54 + rand() * 1.01,
    dz = 0.35 + rand() * 0.48
  const repaired = id % 4 === 0 || id % 7 === 2
  const pits = defect ? [defect] : []
  if (id % 3 === 2) {
    pits.push({
      x: 1.24 + rand() * 2.04,
      z: (id % 2 ? 1 : -1) * (1.81 + rand() * 0.91),
      rx: 0.27 + rand() * 0.45,
      rz: 0.22 + rand() * 0.264,
      depth: 0.017 + rand() * 0.014,
    })
  }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + span / 2,
      z = p.getZ(i)
    const edge = min(x, span - x)
    const fade = smooth(edge * 1.8)
    const joint = exp(-((edge / 0.052) ** 2))
    const crown = 0.009 - 0.00252 * z * z - 0.0069 * exp(-(((abs(z) - 1.54) / 0.28) ** 2))
    const roll =
      sin(x * 0.843 + z * 0.893 + id) * wave +
      0.0029 * sin(3.18 * x + z * 3.014) +
      0.00136 * sin(7.1 * x - z * 1.42)
    let h = crown - 0.0056 * joint + fade * roll
    let patch = 0,
      broken = 0,
      lip = 0
    if (repaired) {
      const a = max(abs((x + z * slope * 0.23 - cutX) / dx), abs((z - cutZ) / dz))
      const q = a + 0.018 * sin(x * 15 + z * 5) + 0.019 * sin(z * 32 + x * 13)
      patch = smooth((1.054 - q) * 12) * fade
      lip = max(0, 1 - abs(1 - q) * 19) * fade
      h += 0.009 * patch - 0.006 * lip
    }
    for (const { x: cx, z: cz, rx, rz, depth } of pits) {
      const a = (x - cx) / rx,
        b = (z - cz) / rz
      if (abs(a) > 3.2 || abs(b) > 2.7) continue
      const d = sqrt(a * a + b * b)
      const tooth =
        0.082 * sin(10 * x + 13 * z) + 0.051 * sin(24 * z - 16 * x) + 0.047 * cos(31 * x + 9 * z)
      const r = d + tooth
      const bowl = smooth((1.045 - r) * 2.3)
      const rim = max(0, 1 - abs(1.016 - r) * 6.7)
      const sag = exp(-a * a * 0.53 - b * b * 0.79)
      h += fade * (rim * 0.0044 - depth * (0.58 * bowl + 0.42 * sag) + bowl * rand() * 0.0024)
      broken = max(broken, bowl)
      lip = max(lip, rim)
    }
    p.setY(i, h)
    wear[i * 3] = patch
    wear[i * 3 + 1] = broken
    wear[i * 3 + 2] = lip
  }
  geometry.setAttribute('wear', new T.BufferAttribute(wear, 3))
  geometry.computeVertexNormals()
  return geometry
}

export function pavement() {
  const ordinary = Array.from({ length: 11 }, (_, i) => panel(i))
  const tiles = Array.from({ length: count }, (_, i) => ordinary[(i * 7 + floor(i / 6)) % ordinary.length])
  const pits = []
  const rand = rng(2558)
  for (const i of [
    2, 9, 18, 23, 32, 38, 46, 52, 61, 67, 76, 83, 90, 96, 102, 109, 116, 121, 130, 138, 145, 152, 161, 169,
    176, 185,
  ]) {
    const x = 4.71 + rand() * 2.71
    const d = i * span + x
    let t = (d * 60) / length
    for (let k = 0; k < 5; k++) t -= (distance(t) - d) / speed(t)
    const z = path(t) + (rand() - 0.5) * 0.17
    const defect = {
      x,
      z,
      rx: 0.47 + rand() * 0.45,
      rz: 0.27 + rand() * 0.25,
      depth: 0.026 + rand() * 0.019,
    }
    tiles[i] = panel(i + 20, defect)
    pits.push({ s: d, t, ...defect })
  }
  function heightAt(s, z) {
    const k = floor(s / span)
    const p = tiles[((k % count) + count) % count].attributes.position.array
    const u = (s - k * span) * density,
      v = max(0, min(rows, (z + width / 2) * density))
    const i = min(columns - 1, floor(u)),
      j = min(rows - 1, floor(v))
    const a = u - i,
      b = v - j
    const idx = 3 * ((columns + 1) * j + i) + 1,
      next = idx + 3 * (columns + 1)
    if (a + b <= 1) return (1 - a - b) * p[idx] + a * p[idx + 3] + b * p[next]
    return (a + b - 1) * p[next + 3] + (1 - a) * p[next] + (1 - b) * p[idx + 3]
  }
  function road(material) {
    const group = new T.Group()
    group.name = 'Patched asphalt'
    const pieces = tiles.map((geometry) => {
      const tile = new T.Mesh(geometry, material)
      group.add(tile)
      return tile
    })
    function advance(d) {
      for (let i = 0; i < pieces.length; i++) {
        const offset = (i + 0.5) * span - d
        const x = offset - length * Math.round(offset / length)
        pieces[i].visible = abs(x) < 32
        pieces[i].position.x = x
      }
    }
    return { group, advance }
  }
  return { heightAt, road, pits }
}
