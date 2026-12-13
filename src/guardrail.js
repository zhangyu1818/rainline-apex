import * as T from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { texture, normalWorldGeometry, positionWorld, vec2, vec3, dot, mix, abs, fract } from 'three/tsl'
import { cut, steps } from './bands'
import { fascia } from './drawing'
import { curvature } from './route'
import { paint } from './paint'

function finish(map, progress, steel) {
  const material = new T.MeshBasicNodeMaterial({ vertexColors: true })
  material.pen = steel ? -0.674 : -0.795
  material.name = steel ? 'Pressed zinc' : 'Cast parapet'
  const x = positionWorld.x.add(progress)
  const n = normalWorldGeometry
  const y = positionWorld.y,
    z = positionWorld.z
  const coords = vec2(x.add(z.mul(0.32)), y.add(z.mul(0.73))).div(steel ? 1.5 : 3)
  const data = texture(map, coords)
  const micro = data.xy.mul(2).sub(1)
  const grade = dot(n, vec3(-0.31, 0.89, 0.326))
    .add(micro.x.mul(0.19))
    .add(micro.y.mul(0.25))
  const light = steps(
    grade,
    vec3(0.247, 0.238, 0.452),
    vec3(0.704, 0.84, 1.064),
    vec3(1.43, 1.516, 1.656),
    0.16,
    0.823,
  )
  const weather = data.b
    .sub(0.5)
    .mul(steel ? 0.99 : 1.24)
    .add(1)
  const drip = texture(map, coords.mul(vec2(3, 0.4))).b
  const soiled = mix(
    vec3(0.47, 0.39, 0.51),
    vec3(1),
    cut(y.add(drip.mul(0.184)), steel ? 0.426 : 0.204, 0.034),
  )
  const base = light.mul(soiled).mul(weather)
  if (steel) {
    const gloss = cut(grade.sub(0.497).abs(), 0.045).oneMinus().mul(data.a.oneMinus())
    const sheen = cut(n.y, 0.858).mul(data.b).mul(0.082)
    material.colorNode = base.add(vec3(0.33, 0.47, 0.7).mul(gloss.add(sheen)))
  } else {
    const line = abs(fract(x.add(3.7).div(3).add(0.5)).sub(0.5))
    material.colorNode = base.mul(cut(line, 0.004).mul(0.59).add(0.41))
  }
  return material
}

function chevron(direction) {
  const map = paint(384, 256, (c, w, h) => {
    c.fillStyle = '#32435e'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#e7e8cf'
    c.beginPath()
    c.roundRect(5, 5, w - 10, h - 10, 15)
    c.fill()
    c.fillStyle = '#141c33'
    c.beginPath()
    c.roundRect(12, 12, w - 24, h - 24, 10)
    c.fill()
    c.translate(w / 2, h / 2)
    c.scale(direction, 1)
    c.fillStyle = '#ffb52d'
    for (const x of [-157, -9]) {
      c.beginPath()
      c.moveTo(x, -97)
      c.lineTo(x + 86, -97)
      c.lineTo(x + 169, 0)
      c.lineTo(x + 86, 97)
      c.lineTo(x, 97)
      c.lineTo(x + 84, 0)
      c.fill()
    }
    c.fillStyle = '#c8cfcd'
    for (const x of [-165, 165])
      for (const y of [-102, 102]) {
        c.beginPath()
        c.arc(x, y, 5, 0, Math.PI * 2)
        c.fill()
      }
  })
  const sign = new T.MeshBasicNodeMaterial({ map })
  sign.pen = -0.39
  sign.colorNode = texture(map).rgb.mul(1.43)
  const backing = new T.MeshBasicNodeMaterial({ color: 0x384b62 })
  backing.pen = -0.772
  const mount = new T.Group()
  mount.add(new T.Mesh(new T.BoxGeometry(0.067, 0.56, 0.061), backing))
  const plate = new T.Mesh(new T.BoxGeometry(0.747, 0.498, 0.048), backing)
  plate.rotation.set(-0.215, -1.176, 0, 'YXZ')
  plate.position.set(-0.048, 0.206, 0.013)
  const face = new T.Mesh(new T.PlaneGeometry(0.74, 0.491), sign)
  face.position.z = 0.025
  plate.add(face)
  mount.add(plate)
  return mount
}

export function guardrails(textures, progress, streetScale) {
  const signs = [chevron(-1), chevron(1)]
  const blocks = [[], [], []]
  const cube = new T.BoxGeometry()
  const long = new T.BoxGeometry(1, 1, 1, 10, 1, 1)
  const barrel = new T.CylinderGeometry(0.5, 0.5, 1, 10, 10).rotateZ(Math.PI / 2)
  const bolt = new T.CylinderGeometry(0.5, 0.5, 1, 6).rotateX(Math.PI / 2)
  const cap = new T.CylinderGeometry(0.5, 0.5, 1, 16).rotateX(Math.PI / 2)
  const concrete = fascia(
    [
      [-0.292, -0.5],
      [0.309, -0.5],
      [0.309, 0.092],
      [0.259, 0.167],
      [0.233, 0.225],
      [0.208, 0.252],
      [-0.245, 0.252],
      [-0.292, 0.214],
    ],
    0.006,
  )
  const rib = [
    [-0.009, -0.162],
    [0.018, -0.147],
    [0.082, -0.081],
    [0.076, -0.048],
    [0.026, -0.018],
    [0.026, 0.018],
    [0.076, 0.048],
    [0.082, 0.081],
    [0.018, 0.147],
    [-0.009, 0.162],
  ]
  const folded = fascia([...rib, ...rib.map(([z, y]) => [z - 0.009, y]).reverse()], 0.0019)
  const flange = fascia(
    [
      [-0.113, -0.12],
      [0.099, -0.12],
      [0.104, 0.106],
      [0.071, 0.116],
      [0.071, -0.089],
      [-0.113, -0.089],
    ],
    0.003,
  )
  const dummy = new T.Object3D()
  const silver = 0x8296aa,
    iron = 0x495977,
    slate = 0x273659,
    dark = 0x16233f,
    ivory = 0xdce5dc
  for (const side of [-1, 1]) {
    function put(shape, x, y, z, w, h, d, color, group = 1, tilt = 0) {
      const geo = shape.index ? shape.toNonIndexed() : shape.clone()
      dummy.position.set(x, y, side * (3.558 - z))
      dummy.rotation.set(0, side === 1 ? Math.PI : 0, tilt)
      dummy.scale.set(w, h, d)
      dummy.updateMatrix()
      geo.applyMatrix4(dummy.matrix)
      const rgb = new T.Color(color)
      const colors = new Float32Array(geo.attributes.position.count * 3)
      for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i)
      geo.setAttribute('color', new T.BufferAttribute(colors, 3))
      blocks[group].push(geo)
    }
    for (let k = 0; k < 4; k++) {
      const x = -4.5 + 3 * k
      put(concrete, x, 0, 0, 2.981, 1, 1, k % 2 ? 0x6f7489 : 0x737a94, 0)
      put(folded, x, 0.577, 0.132, 2.993, 1, 1, k % 2 ? 0x506583 : 0x5d6e85)
      put(folded, x - 1.5, 0.577, 0.149, 0.168, 1.023, 1, iron)
      for (const dy of [-0.103, 0.104]) {
        for (const dx of [-0.045, 0.045])
          put(bolt, x - 1.5 + dx, 0.577 + dy, 0.221, 0.035, 0.035, 0.025, ivory)
      }
      put(cube, x, 0.112, 0.298, 2.872, 0.035, 0.024, 0xe6b062)
      put(cube, x, 0.098, 0.305, 2.939, 0.014, 0.016, dark)
      put(cube, x, 0.483, -0.204, 2.982, 0.2, 0.038, slate)
      put(flange, x, 0.56, -0.25, 2.967, 0.46, 0.812, iron)
      put(cube, x, 0.67, -0.144, 1.08, 0.029, 0.04, 0xffffff, 2)
      put(cube, x, 0.319, 0.163, 2.42, 0.018, 0.021, 0xffffff, 2)
      for (const s of [-1, 1]) {
        const a = x + s * 0.712
        put(cube, a, 0.448, -0.234, 0.546, 0.152, 0.042, dark)
        put(cube, a, 0.449, -0.265, 0.506, 0.121, 0.025, 0xd49948)
        for (let j = -1; j < 2; j++)
          put(cube, a + 0.14 * j, 0.45, -0.283, 0.059, 0.142, 0.012, 0x161326, 1, -0.48)
        put(cube, a, 0.573, 0.225, 0.254, 0.102, 0.027, dark)
        put(cube, a, 0.572, 0.245, 0.219, 0.072, 0.023, 0xe78936)
        put(cube, a, 0.572, 0.26, 0.172, 0.043, 0.016, 0xffffff, 2)
      }
    }
    for (const x of [-2.31, 3.69]) {
      put(cube, x, 0.003, 0.472, 0.771, 0.021, 0.148, dark)
      for (let k = 0; k < 13; k++)
        put(cube, x - 0.351 + k * 0.0585, 0.015, 0.472, 0.019, 0.014, 0.152, iron)
      for (const sign of [-1, 1]) put(cube, x, 0.02, 0.472 + sign * 0.076, 0.774, 0.013, 0.012, slate)
    }
    put(barrel, 0, 0.882, 0.018, 12, 0.084, 0.084, silver)
    put(barrel, 0, 0.777, -0.038, 12, 0.039, 0.039, iron)
    put(barrel, 0, 0.376, -0.279, 12, 0.082, 0.082, dark)
    put(barrel, 0, 0.305, -0.28, 12, 0.05, 0.05, iron)
    put(long, 0, -0.12, -0.312, 12, 0.086, 0.048, slate)
    put(long, 0, -0.187, -0.315, 12, 0.032, 0.04, iron)
    for (let i = 0; i < 8; i++) {
      const x = i * 1.5 - 6
      put(cube, x, 0.269, 0, 0.293, 0.037, 0.346, slate)
      put(cube, x, 0.58, 0.012, 0.031, 0.609, 0.146, iron)
      for (const s of [-1, 1]) {
        put(cube, x, 0.56, 0.012 + s * 0.071, 0.148, 0.565, 0.027, silver)
        put(cube, x + 0.085 * s, 0.291, -0.134, 0.044, 0.037, 0.043, silver)
      }
      put(cube, x, 0.558, 0.109, 0.145, 0.186, 0.067, slate)
      put(cube, x, 0.826, 0.012, 0.178, 0.068, 0.16, iron)
      put(barrel, x, 0.882, 0.018, 0.144, 0.114, 0.114, iron)
      put(bolt, x, 0.572, 0.17, 0.052, 0.052, 0.037, silver)
      put(cube, x, 0.515, -0.141, 0.142, 0.407, 0.189, iron)
      put(cube, x, 0.403, -0.301, 0.068, 0.254, 0.042, slate)
      put(bolt, x, 0.443, -0.329, 0.046, 0.046, 0.023, ivory)
      if (i % 2 === 0) {
        put(cube, x, 0.925, 0.022, 0.115, 0.162, 0.079, slate)
        for (const d of [1, -1]) {
          put(cap, x, 0.989, 0.022 + d * 0.048, 0.135, 0.135, 0.052, dark)
          put(cap, x, 0.989, 0.022 + d * 0.08, 0.103, 0.103, 0.023, ivory)
          put(cap, x, 0.989, 0.022 + d * 0.099, 0.081, 0.081, 0.014, 0xffffff, 2)
        }
      }
    }
  }
  const geometries = blocks.map((parts) => mergeGeometries(parts))
  const stone = finish(textures.concrete, progress, false)
  const zinc = finish(textures.metal, progress, true)
  const lamps = [0x50e0ff, 0xffbb63, 0xff752c, 0xff5183, 0x68e5ff, 0xffad4b].map((color) => {
    const m = new T.MeshBasicNodeMaterial({ color: new T.Color(color).multiplyScalar(1.26) })
    m.pen = -0.18
    return m
  })
  return function mount(group, zone, station) {
    const turn = curvature(station + 3)
    if (Math.abs(turn) > 0.00155) {
      const marker = signs[turn > 0 ? 1 : 0].clone()
      marker.position.set(3, 1.121, (-Math.sign(turn) * 3.558) / streetScale)
      marker.scale.z = 1 / streetScale
      group.add(marker)
    }
    for (const [i, material] of [stone, zinc, lamps[zone]].entries()) {
      const piece = new T.Mesh(geometries[i], material)
      piece.name = ['Parapet', 'W-beam', 'Retroreflectors'][i]
      piece.scale.z = 1 / streetScale
      if (i === 2) piece.layers.enable(1)
      group.add(piece)
    }
  }
}
