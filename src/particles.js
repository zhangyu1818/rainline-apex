import { positionWorld } from 'three/tsl'
import { distance, path } from './route'
import * as T from 'three/webgpu'
import { rng, paint } from './paint'

function writer(buffer, bend) {
  const p = new T.Vector3()
  return (i, x, y, z) => {
    bend.place(p.set(x, y, z))
    buffer.setXYZ(i, p.x, p.y, p.z)
  }
}

function streaks(scene, count, color, opacity, lighting) {
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(count * 6), 3)
  positions.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', positions)
  const material = new T.LineBasicNodeMaterial({
    color,
    transparent: true,
    opacity,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  if (lighting) material.colorNode = lighting(positionWorld)
  const mesh = new T.LineSegments(geometry, material)
  mesh.frustumCulled = false
  scene.add(mesh)
  return { positions, mesh }
}

function ribbon(scene, side, width, color, alpha, brake) {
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
    mat.opacity = alpha * (0.72 + 0.48 * brake.value)
    for (let j = 0; j <= n; j++) {
      const p = j / n
      const { x, y, z } = history[j][side]
      const h = width * (1 - p)
      pos.setXYZ(j * 2, x, y - h, z)
      pos.setXYZ(j * 2 + 1, x, y + h, z)
    }
    pos.needsUpdate = true
  }
}

function velocityStrokes(scene, rand, bend) {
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
  const write = writer(position, bend)
  return (d, speed) => {
    for (let i = 0; i < n; i++) {
      const [offset, z, y, len, h] = specs[i]
      const x = T.MathUtils.euclideanModulo(24 * offset - d, 24) - 12
      const width = (len * speed) / 29
      write(3 * i, x, y, z)
      write(3 * i + 1, x - width, y, z)
      write(3 * i + 2, x - 0.13 * width, y + h, z + h * 0.88)
    }
    position.needsUpdate = true
  }
}

function puddleSpray(scene, pits, bend) {
  const rand = rng(4471)
  const { mesh, positions } = streaks(scene, 126, 0xade7ff, 0.728)
  const write = writer(positions, bend)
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
        write(j * 2, 0, -2, 0)
        write(j * 2 + 1, 0, -2, 0)
        continue
      }
      const x = dx - drop.drag * age
      const z = hit.z + drop.side * (age + 0.014)
      const dt = drop.length
      write(j * 2, x, y + 0.022, z)
      write(j * 2 + 1, x + drop.drag * dt, y + 0.022 - (drop.rise - 9.81 * age) * dt, z - drop.side * dt)
    }
    positions.needsUpdate = true
  }
}

export function motion(scene, pits, chassisAt, bend, lights) {
  const history = Array.from({ length: 37 }, () => [new T.Vector3(), new T.Vector3()])
  const splash = puddleSpray(scene, pits, bend)
  const rand = rng(321)
  const streak = velocityStrokes(scene, rng(725), bend)
  const { positions: rain, mesh: fall } = streaks(scene, 1150, 0x94c9f3, 0.168, lights.rain)
  const { positions: spray, mesh: plume } = streaks(scene, 260, 0xb8dcff, 0.47)
  const write = writer(spray, bend)
  const specs = Array.from({ length: rain.count / 2 }, () => [rand(), rand(), rand(), rand()])
  const ribbons = [0, 1].flatMap((s) => [
    ribbon(scene, s, 0.009, new T.Color(3.87, 0.116, 0.089), 0.93, lights.brake),
    ribbon(scene, s, 0.047, new T.Color(1, 0.01, 0.026), 0.42, lights.brake),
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
  function lamp(color, x, y) {
    const material = new T.SpriteMaterial({
      color,
      map: glow,
      depthWrite: false,
      blending: T.AdditiveBlending,
      transparent: true,
    })
    const sprite = new T.Sprite(material)
    sprite.scale.set(x, y, 1)
    scene.add(sprite)
    return sprite
  }
  const rear = lamp(new T.Color(1.45, 0.022, 0.017), 0.91, 0.66)
  const front = lamp(new T.Color(0.325, 0.718, 1.18), 0.682, 0.518)
  const star = lamp(new T.Color(0.64, 1.14, 1.69), 1.17, 0.056)
  const ruby = lamp(new T.Color(2.03, 0.099, 0.078), 0.97, 0.058)
  const mist = lamp(new T.Color(0.227, 0.038, 0.056), 1.1, 0.349)
  const fract = (x) => x - Math.floor(x)
  return function (t, d, model, velocity) {
    streak(d, velocity)
    splash(d, velocity)
    const cover = T.MathUtils.smoothstep(d, 659, 666) - T.MathUtils.smoothstep(d, 1043, 1050)
    fall.material.opacity = 0.24 * (1 - cover)
    const brake = lights.brake.value
    rear.position.copy(lights.tail.value)
    front.position.copy(lights.head.value)
    star.position.copy(front.position)
    ruby.position.copy(rear.position)
    star.material.opacity = 0.693
    ruby.material.opacity = 0.45 + 0.5 * brake
    rear.material.opacity = 0.685 + 0.315 * brake
    mist.position.set(-1.296, 0.154, 0.04).applyMatrix4(model.matrixWorld)
    mist.material.opacity = 0.55 + 0.42 * brake
    plume.material.color.setRGB(1.52 + brake, 0.31, 0.475)
    for (let j = 0; j < history.length; j++) {
      const past = t - (j / (history.length - 1)) * (0.106 + 1.55 / velocity)
      const shift = d - distance(past)
      const matrix = j === 0 ? model.matrixWorld : chassisAt(past)
      for (let side = 0; side < 2; side++) {
        const p = history[j][side].copy(lights.tailMount)
        p.z = side === 0 ? -0.105 : 0.105
        p.applyMatrix4(matrix)
        p.x -= shift
        bend.place(p, -shift)
      }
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
        write(i * 2, xx, yy, zz)
        write(i * 2 + 1, xx + 0.115 * q, yy + 0.016 * (age - 0.5), zz)
      }
    }
    rain.needsUpdate = true
    spray.needsUpdate = true
  }
}
