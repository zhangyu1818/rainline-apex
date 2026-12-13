import { curvature, distance } from './route'
import * as T from 'three/webgpu'
import { rng, paint } from './paint'

function streaks(scene, count, color, opacity) {
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(count * 6), 3)
  positions.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', positions)
  const material = new T.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const mesh = new T.LineSegments(geometry, material)
  mesh.frustumCulled = false
  scene.add(mesh)
  return { positions, mesh }
}

function ribbon(scene, side, width, color, alpha) {
  const geo = new T.BufferGeometry(),
    n = 36
  const pos = new T.BufferAttribute(new Float32Array((n + 1) * 6), 3)
  const index = [],
    colors = []
  for (let i = 0; i <= n; i++) {
    const k = i * 2,
      f = (1 - i / n) ** 2
    if (i > 0) index.push(k - 2, k - 1, k, k, k - 1, k + 1)
    colors.push(f, f, f, f, f, f)
  }
  geo.setAttribute('position', pos)
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(index)
  const mat = new T.MeshBasicMaterial({
    color,
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    opacity: alpha,
    blending: T.AdditiveBlending,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  scene.add(mesh)
  return function (history) {
    for (let j = 0; j <= n; j++) {
      const p = j / n
      const pt = history[j]
      const z = pt.z + side * 0.096
      const y = pt.y + side * 0.004
      const h = width * (1 - p)
      pos.setXYZ(j * 2, pt.x, y - h, z)
      pos.setXYZ(j * 2 + 1, pt.x, y + h, z)
    }
    pos.needsUpdate = true
  }
}

function velocityStrokes(scene, rand) {
  const n = 95
  const geometry = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(9 * n), 3)
  const colors = []
  const specs = []
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1
    const z = side * (1.7 + rand() * 2.5)
    const y = rand() ** 3 * 1.03 + 0.015
    const c = new T.Color(i % 7 === 0 ? 0xffac69 : i % 4 === 0 ? 0xe67e98 : 0x74ccff)
    const amp = 0.21 + rand() ** 2 * 0.97
    colors.push(
      ...c.clone().multiplyScalar(amp).toArray(),
      0,
      0,
      0,
      ...c
        .clone()
        .multiplyScalar(amp * 0.07)
        .toArray(),
    )
    specs.push([rand(), z, y, 0.24 + rand() ** 2 * 2.45, 0.003 + rand() * 0.012])
  }
  position.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', position)
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const material = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.63,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  scene.add(mesh)
  return (d, speed) => {
    for (let i = 0; i < n; i++) {
      const [offset, z, y, len, h] = specs[i]
      const x = T.MathUtils.euclideanModulo(24 * offset - d, 24) - 12
      const width = (len * speed) / 29
      position.setXYZ(3 * i, x, y, z)
      position.setXYZ(3 * i + 1, x - width, y, z)
      position.setXYZ(3 * i + 2, x - 0.13 * width, y + h, z + h * 0.88)
    }
    position.needsUpdate = true
  }
}

function puddleSpray(scene, pits) {
  const rand = rng(4471)
  const { mesh, positions } = streaks(scene, 126, 0xade7ff, 0.728)
  const drops = Array.from({ length: 126 }, (_, i) => ({
    axle: i % 2 ? 0.77625 : -0.7575,
    offset: (rand() - 0.5) * 0.74,
    side: (i % 4 < 2 ? 1 : -1) * (0.48 + rand() * 3.58),
    rise: 0.43 + rand() ** 2 * 2.57,
    drag: 0.63 + rand() * 4.41,
    length: 0.002 + rand() ** 2 * 0.015,
  }))
  return (d, speed) => {
    const hit = pits.find((p) => d - p.s > -1.6 && d - p.s < 14)
    mesh.visible = Boolean(hit)
    if (!hit) return
    for (let j = 0; j < drops.length; j++) {
      const drop = drops[j]
      const dx = hit.s - d + drop.offset
      const age = (drop.axle - dx) / speed
      const y = age * (drop.rise - 4.905 * age)
      if (age < 0 || y < 0) {
        positions.setXYZ(j * 2, 0, -2, 0)
        positions.setXYZ(j * 2 + 1, 0, -2, 0)
        continue
      }
      const x = dx - drop.drag * age
      const z = hit.z + drop.side * (age + 0.014)
      const dt = drop.length
      positions.setXYZ(j * 2, x, y + 0.022, z)
      positions.setXYZ(
        j * 2 + 1,
        x + drop.drag * dt,
        y + 0.022 - (drop.rise - 9.81 * age) * dt,
        z - drop.side * dt,
      )
    }
    positions.needsUpdate = true
  }
}

export function motion(scene, pits, tailAt) {
  const history = Array.from({ length: 37 }, () => new T.Vector3())
  const splash = puddleSpray(scene, pits)
  const rand = rng(321)
  const streak = velocityStrokes(scene, rng(725))
  const { positions: rain, mesh: fall } = streaks(scene, 940, 0x94c9f3, 0.168)
  const { positions: spray } = streaks(scene, 260, 0xb8dcff, 0.47)
  const specs = Array.from({ length: rain.count / 2 }, () => [rand(), rand(), rand(), rand()])
  const ribbons = [-1, 1].flatMap((s) => [
    ribbon(scene, s, 0.013, new T.Color(5, 0.12, 0.019), 0.96),
    ribbon(scene, s, 0.065, new T.Color(1, 0.008, 0.005), 0.388),
  ])
  const glow = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [k, v] of [
      [0, 1],
      [0.12, 0.76],
      [0.35, 0.28],
      [0.6, 0.075],
      [1, 0],
    ])
      g.addColorStop(k, 'rgba(255,255,255,' + v + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  function lamp(color, x, y, map = glow) {
    const material = new T.SpriteMaterial({
      color,
      map,
      depthWrite: false,
      blending: T.AdditiveBlending,
      transparent: true,
    })
    const sprite = new T.Sprite(material)
    sprite.scale.set(x, y, 1)
    scene.add(sprite)
    return sprite
  }
  const rear = lamp(new T.Color(2, 0.039, 0.018), 1.088, 0.486)
  const front = lamp(new T.Color(0.26, 0.738, 1.13), 0.786, 0.564)
  const flares = paint(256, 256, (c) => {
    c.fillStyle = '#ffffff'
    c.translate(128, 128)
    for (let i = 0; i < 4; i++) {
      c.beginPath()
      c.moveTo(-9, 0)
      c.quadraticCurveTo(-2, 6, 0, i % 2 ? 126 : 63)
      c.quadraticCurveTo(2, 6, 9, 0)
      c.closePath()
      c.fill()
      c.rotate(Math.PI * 0.5)
    }
  })
  const star = lamp(new T.Color(1, 1.7, 2.09), 0.84, 0.74, flares)
  star.material.rotation = 0.24
  const ruby = lamp(new T.Color(2.14, 0.82, 0.43), 0.51, 0.42, flares)
  ruby.material.rotation = -0.36
  const mist = lamp(new T.Color(0.19, 0.085, 0.09), 1.46, 0.361)
  const fract = (x) => x - Math.floor(x)
  return function (t, d, model, path, velocity) {
    streak(d, velocity)
    splash(d, velocity)
    const cover = T.MathUtils.smoothstep(d, 659, 666) - T.MathUtils.smoothstep(d, 1043, 1050)
    fall.material.opacity = 0.24 * (1 - cover)
    const tail = rear.position.set(-1.131, 0.906, 0).applyMatrix4(model.matrixWorld)
    front.position.set(1.146, 0.794, 0.061).applyMatrix4(model.matrixWorld)
    star.position.copy(front.position)
    ruby.position.copy(tail)
    star.material.opacity = 0.63 + 0.25 * Math.sin(((t * Math.PI) / 30) * 23)
    ruby.material.opacity = 0.45 + 0.26 * Math.cos(((t * Math.PI) / 30) * 43)
    mist.position.set(-1.161, 0.115, 0.04).applyMatrix4(model.matrixWorld)
    history[0].copy(tail)
    const bend = curvature(d) * 0.5
    for (let j = 1; j < history.length; j++) {
      const past = t - (j / 36) * (0.16 + 4.4 / velocity)
      const shift = d - distance(past)
      const p = tailAt(past, history[j])
      p.x -= shift
      p.z += bend * shift * (shift + 2.262)
    }
    for (const r of ribbons) r(history)
    for (let i = 0; i < specs.length; i++) {
      const [a, b, c, q] = specs[i]
      const x = fract(a - d / 24) * 24 - 12
      const y = fract(b - t * (q > 0.5 ? 1.2 : 1.45)) * 9 - 0.15
      const z = c * 18 - 9
      const len = ((0.146 + q * 0.462) * velocity) / 28.8
      rain.setXYZ(i * 2, x, y, z)
      rain.setXYZ(i * 2 + 1, x + len, y + len * 0.357, z)
      if (i < spray.count / 2) {
        const age = fract(b + t * (3 + (i % 4) * 0.45))
        const travel = age * (1.04 + 2.89 * c)
        const xx = -0.795 - travel
        const yy = 0.018 + (1 - age) * age * (0.14 + 1.21 * q)
        const zz = path(t - travel / velocity) + (a - 0.5) * (0.252 + travel * 0.519)
        spray.setXYZ(i * 2, xx, yy, zz)
        spray.setXYZ(i * 2 + 1, xx + 0.115 * q, yy + 0.016 * (age - 0.5), zz)
      }
    }
    rain.needsUpdate = true
    spray.needsUpdate = true
  }
}
