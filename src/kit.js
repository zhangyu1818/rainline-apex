import * as T from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { texture, positionLocal, vec2, vec3, normalWorldGeometry } from 'three/tsl'
import { backdrop } from './drawing'
import { paint } from './paint'
import { cut } from './bands'

const cube = new T.BoxGeometry()
const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const globe = new T.SphereGeometry(0.5, 14, 10)
const ring = new T.TorusGeometry(0.474, 0.026, 6, 40)
const flat = new T.PlaneGeometry()
const axis = new T.Vector3(0, 1, 0)
const vector = (v) => new T.Vector3(...v)

export function sheet(normal, cols, rows, draw) {
  const slots = {}
  const atlas = paint(cols * 512, rows * 256, (c) => {
    let index = 0
    draw((name, art) => {
      if (index >= cols * rows) throw Error('No space on sheet')
      const x = index % cols,
        y = Math.floor(index / cols)
      slots[name] = [(x + 0.01) / cols, 1 - (y + 0.981) / rows, 0.98 / cols, 0.962 / rows]
      c.save()
      c.translate(x * 512, y * 256)
      c.beginPath()
      c.rect(0, 0, 512, 256)
      c.clip()
      art(c)
      c.restore()
      index++
    })
  })
  const label = backdrop('Screen print', normal, true)
  label.map = atlas
  label.vertexColors = true
  label.colorNode = label.colorNode.mul(texture(atlas).rgb)
  label.side = T.DoubleSide
  return { label, slots }
}

export function finishes(surfaces, textures, progress, graphics, train = false) {
  const normal = surfaces['Machined alloy']
  const steel = backdrop('Cold rolled steel', normal, false, train ? null : textures.metal, progress)
  const base = backdrop('Stucco', surfaces.Gunmetal, false, textures.concrete, progress)
  const light = backdrop('Lacquer', surfaces['Polar visor'], true)
  if (train) {
    const p = positionLocal
    const detail = texture(textures.metal, vec2(p.x.add(p.z.mul(0.35)), p.y.add(p.z)).mul(0.49))
    const sky = normalWorldGeometry.y.add(detail.g.sub(0.5).mul(0.078))
    const stripe = cut(sky.sub(0.515).abs(), 0.089).oneMinus()
    steel.colorNode = steel.colorNode
      .mul(detail.b.mul(0.4).add(0.78))
      .add(vec3(0.75, 1.05, 1.4).mul(stripe.mul(0.53)))
  }
  steel.vertexColors = base.vertexColors = light.vertexColors = true
  steel.pen = -0.712
  base.pen = -0.684
  return { steel, light, base, ...graphics }
}

export function grid(cols, rows, at, flip = false) {
  const p = [],
    uv = [],
    indices = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        v = j / rows
      p.push(...at(u, v, i, j))
      uv.push(u, v)
      if (i === cols || j === rows) continue
      const a = i + j * (cols + 1),
        b = a + 1,
        c = a + cols + 1,
        d = c + 1
      if (flip) indices.push(a, c, b, b, c, d)
      else indices.push(a, b, c, b, d, c)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function silhouette(points) {
  const shape = new T.Shape(points.map((p) => new T.Vector2(...p)))
  return new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)
}

export function rounded(w, h, r = 0.08) {
  const points = []
  const x = w / 2 - r,
    y = h / 2 - r
  for (let i = 0; i < 4; i++)
    for (let j = 0; j <= 6; j++) {
      const a = ((i + j / 6) * Math.PI) / 2
      points.push([(i === 0 || i === 3 ? x : -x) + r * Math.cos(a), (i < 2 ? y : -y) + r * Math.sin(a)])
    }
  return silhouette(points)
}

export function kit(materials, name) {
  const batches = new Map()
  const dummy = new T.Object3D()
  const group = new T.Group()
  group.name = name
  const put = (geo, x, y, z, w, h, d, color, lit = 0, rx = 0, ry = 0, rz = 0, slot) => {
    const finish = slot !== undefined ? 'label' : lit === 'base' ? 'base' : lit ? 'light' : 'steel'
    const geometry = geo.index ? geo.toNonIndexed() : geo.clone()
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    if (rx?.isQuaternion) dummy.quaternion.copy(rx)
    else dummy.rotation.set(rx, ry, rz)
    dummy.updateMatrix()
    geometry.applyMatrix4(dummy.matrix)
    const uv = geometry.attributes.uv
    if (slot !== undefined) {
      const [a, b, s, t] = materials.slots[slot]
      for (let i = 0; i < uv.count; i++) uv.setXY(i, a + uv.getX(i) * s, b + uv.getY(i) * t)
    }
    const paint = new T.Color(color).multiplyScalar(typeof lit === 'number' && lit > 0 ? lit : 1)
    const rgb = new Float32Array(uv.count * 3)
    for (let i = 0; i < uv.count; i++) paint.toArray(rgb, i * 3)
    geometry.setAttribute('color', new T.BufferAttribute(rgb, 3))
    if (!batches.has(finish)) batches.set(finish, [])
    batches.get(finish).push(geometry)
  }
  const box = (...args) => put(cube, ...args)
  const drum = (...args) => put(cylinder, ...args)
  const oval = (...args) => put(globe, ...args)
  const rim = (...args) => put(ring, ...args)
  const sign = (slot, x, y, z, w, h, lit = 1, rx = 0, ry = 0, rz = 0) =>
    put(flat, x, y, z, w, h, 1, 0xffffff, lit, rx, ry, rz, slot)
  const beam = (a, b, d, color, lit = 0, rect = false) => {
    const start = vector(a),
      end = vector(b),
      mid = start.clone().lerp(end, 0.5)
    const dir = end.sub(start)
    const q = new T.Quaternion().setFromUnitVectors(axis, dir.clone().normalize())
    put(rect ? cube : cylinder, ...mid.toArray(), d, dir.length(), d, color, lit, q)
  }
  const wire = (points, d, color, lit = 0) => {
    const line = new T.CatmullRomCurve3(points.map(vector))
    put(new T.TubeGeometry(line, points.length * 5, d * 0.5, 7, false), 0, 0, 0, 1, 1, 1, color, lit)
  }
  function finish() {
    for (const [kind, parts] of batches) {
      const model = new T.Mesh(mergeGeometries(parts), materials[kind])
      if (kind === 'label' || kind === 'light') model.layers.enable(1)
      model.name = name + ' / ' + kind
      group.add(model)
    }
    batches.clear()
    return group
  }
  return { box, drum, oval, rim, sign, put, beam, wire, finish }
}
