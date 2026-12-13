import { DataTexture, FloatType, RGBAFormat, Matrix4, Vector3 } from 'three/webgpu'
import { speed, curvature, distance, thrust } from './route.js'
import {
  Fn,
  uniform,
  positionLocal,
  normalLocal,
  uv,
  vec3,
  ivec2,
  textureLoad,
  dot,
  floor,
  sin as sinTSL,
  cos as cosTSL,
} from 'three/tsl'
import guides from '../model/guides.json'

const hz = 120
const dt = 1 / hz
const omega = Math.PI / 30
const { sin, cos } = Math

function strand(points, id) {
  const main = id < 27
  const side = main ? ((id % 9) - 4) / 4 : Math.sign(points[0][2])
  const phase = (id * 17.1) % 6.283
  const chain = points.map((xyz, i) => {
    const rest = new Vector3(...xyz)
    const u = i / (points.length - 1)
    return {
      rest,
      u,
      length: i ? rest.distanceTo(new Vector3(...points[i - 1])) : 0,
      stiffness: main ? 33 + 588 * (1 - u) ** 4 : 216 + 1040 * (1 - u) ** 3,
      p: rest.clone(),
      prev: rest.clone(),
      velocity: new Vector3(),
      correction: new Vector3(),
      delta: new Vector3(),
    }
  })
  return { chain, main, side, phase }
}

const target = new Vector3()
const relative = new Vector3()
const prediction = new Vector3()
function integrate(strand, bind, pose, angle, reset, forces) {
  const { main, side, phase, chain } = strand
  const root = chain[0]
  root.prev.copy(root.p)
  root.p.copy(root.rest).applyMatrix4(bind)
  if (reset) root.prev.copy(root.p)
  const wave = angle * 19 + side * 0.71
  const pulse = angle * 37 + side * 1.26
  const turbulence = angle * 73 + phase
  const wind = forces.wind + 3.5 * sin(angle * 24 + phase)
  const air = main ? 1 : 0.29
  for (let i = 1; i < chain.length; i++) {
    const { rest, u, p, prev, velocity, correction, stiffness, length } = chain[i]
    target.copy(rest).applyMatrix4(bind)
    relative.copy(rest).applyMatrix4(pose)
    target.lerp(relative, Math.min(u * 1.33, 0.89))
    if (reset) {
      p.copy(target)
      prev.copy(p)
      velocity.set(0, 0, 0)
      continue
    }
    const lift =
      air * (10.9 + 5.6 * sin(wave - 5.2 * u) + 4.5 * sin(pulse - 7.6 * u) + 3.8 * sin(turbulence - 11 * u))
    const lateral =
      air *
      (8.1 * cos(angle * 13 - 4 * u) +
        5.1 * sin(angle * 29 - 6.2 * u + side) +
        4.3 * sin(turbulence - 9 * u) +
        side * 2.6)
    prev.copy(p)
    prediction.subVectors(target, p).multiplyScalar(stiffness)
    prediction.x += air * wind
    prediction.y += lift - 9.81 - forces.y * air * u * 0.46
    prediction.z += lateral - forces.side * (0.31 + 0.69 * u) * air
    prediction
      .multiplyScalar(dt * dt)
      .addScaledVector(velocity, dt * (main ? 0.953 : 0.904))
      .add(p)
    const anchor = chain[i - 1].p
    p.subVectors(prediction, anchor).setLength(length)
    if (main && Math.abs(rest.z) < 0.158 && rest.x > -0.57 && rest.x < 0.034) {
      const floor = relative.y - 0.039 - 0.205 * u * u
      if (anchor.y + p.y < floor) {
        const y = Math.min(length * 0.76, floor - anchor.y)
        p.y = 0
        p.setLength(Math.sqrt(length * length - y * y))
        p.y = y
      }
    }
    p.add(anchor)
    correction.subVectors(p, prediction)
  }
  if (reset) return
  for (let i = 1; i < chain.length; i++) {
    const { velocity, p, prev } = chain[i]
    velocity.subVectors(p, prev)
    if (i + 1 < chain.length) velocity.addScaledVector(chain[i + 1].correction, -0.76)
    velocity.multiplyScalar(hz).clampLength(0, 7.6)
  }
}

function skin(mesh, map, time) {
  const fine = mesh.material.name.endsWith('silk')
  mesh.frustumCulled = false
  mesh.material.positionNode = Fn(() => {
    const id = floor(uv().y.oneMinus().mul(0.5))
    const sample = (i) => textureLoad(map, ivec2(i, id))
    const end = sample(0).w
    const u = uv().x.clamp()
    const x = end.mul(u)
    const k = floor(x).min(end.sub(1))
    const t = x.sub(k)
    const w = t.mul(t.oneMinus()).mul(0.5)
    const a = sample(k.sub(1).max(0))
    const b = sample(k)
    const c = sample(k.add(1))
    const d = sample(k.add(2).min(end))
    const slope = c.xyz.sub(b.xyz).mul(c.w)
    const delta = b.xyz
      .mul(t.oneMinus())
      .add(c.xyz.mul(t))
      .add(
        b.xyz
          .mul(t.mul(-3).add(2))
          .add(c.xyz.mul(t.mul(3).sub(1)))
          .sub(a.xyz.mul(t.oneMinus()))
          .sub(d.xyz.mul(t))
          .mul(w),
      )
    const bend = id.lessThan(27).select(dot(slope, normalLocal), 0)
    normalLocal.assign(normalLocal.add(vec3(bend, 0, 0)).normalize())
    if (!fine) return positionLocal.add(delta)
    const phase = id.mul(2.1).add(mesh.material.name.length * 0.85)
    const lift = sinTSL(time.mul(103).add(phase).sub(u.mul(9))).mul(0.009)
    const sweep = cosTSL(time.mul(83).add(phase).sub(u.mul(6))).mul(0.012)
    return positionLocal.add(delta).add(vec3(0, lift, sweep).mul(u.pow2()))
  })()
}

export function hairMotion(model, helmet, pose) {
  const hair = model.getObjectByName('Hair')
  const curves = guides.map(strand)
  const width = Math.max(...guides.map((g) => g.length))
  const pixels = new Float32Array(width * guides.length * 4)
  const map = new DataTexture(pixels, width, guides.length, RGBAFormat, FloatType)
  const timeNode = uniform(0)
  for (const mesh of hair.children) skin(mesh, map, timeNode)
  for (const [id, { chain }] of curves.entries()) {
    for (const [i, point] of chain.entries()) {
      point.index = 4 * (id * width + i)
      pixels[point.index + 3] = i === 0 ? chain.length - 1 : 1 / point.length
    }
  }
  const inverseRest = helmet.matrixWorld.clone().invert()
  const bind = new Matrix4(),
    inverse = new Matrix4()
  const forces = { wind: 0, y: 0, side: 0 }
  let tick = NaN
  function step(frame, reset = false) {
    const t = frame * dt
    const v = speed(t)
    forces.y = pose(t)
    forces.wind = -33 * (v / 38.4) ** 1.42 + 4.8 * sin(t * omega * 11) - thrust(t)
    forces.side = v * v * curvature(distance(t))
    helmet.updateWorldMatrix(true, false)
    bind.multiplyMatrices(helmet.matrixWorld, inverseRest)
    for (const curve of curves) integrate(curve, bind, model.matrixWorld, omega * t, reset, forces)
  }
  function advance(t) {
    const time = t * hz
    const end = Math.floor(time) + 1
    if (tick - end > 59 * hz) tick -= 60 * hz
    if (!Number.isFinite(tick) || tick > end || end - tick > hz * 0.5) {
      tick = end - hz * 3
      step(tick, true)
    }
    while (tick < end) step(++tick)
    pose(t)
    model.updateMatrixWorld(true)
    inverse.copy(model.matrixWorld).invert()
    const alpha = time - Math.floor(time)
    for (const { chain } of curves) {
      for (const { p, prev, rest, delta, index } of chain) {
        delta.lerpVectors(prev, p, alpha).applyMatrix4(inverse).sub(rest).toArray(pixels, index)
      }
    }
    timeNode.value = omega * t
    map.needsUpdate = true
  }
  advance.dispose = () => map.dispose()
  return advance
}
