import { DataTexture, FloatType, RGBAFormat } from 'three/webgpu'
import {
  cameraPosition,
  ivec2,
  mix,
  modelWorldMatrix,
  modelWorldMatrixInverse,
  positionLocal,
  positionWorld,
  smoothstep,
  textureLoad,
  vec3,
  vec4,
} from 'three/tsl'
import { bearing } from './route.js'

export function course() {
  const radius = 48
  const count = 2 * radius + 1
  const samples = new Float32Array(4 * count)
  const frames = new DataTexture(samples, count, 1, RGBAFormat, FloatType)
  const world = modelWorldMatrix.mul(vec4(positionLocal, 1))
  const u = world.x.add(radius).clamp(0, count - 1)
  const index = u.floor().min(count - 2)
  const a = textureLoad(frames, ivec2(index, 0))
  const b = textureLoad(frames, ivec2(index.add(1), 0))
  const frame = mix(a, b, u.sub(index))
  const offset = frame.xy.add(frame.zw.mul(world.z)).sub(world.xz)
  const deformed = positionLocal.add(modelWorldMatrixInverse.mul(vec4(offset.x, 0, offset.y, 0)).xyz)
  const aboveRoad = cameraPosition.y.greaterThan(0).or(positionWorld.y.greaterThan(0.005))
  function apply(root) {
    root.traverse((o) => {
      const mat = o.material
      if (!mat?.isNodeMaterial || mat.pen === undefined || mat.pen >= 0) return
      o.layers.enable(1)
      mat.positionNode = deformed
      mat.maskNode = aboveRoad
    })
  }
  function update(s) {
    const base = bearing(s)
    samples[4 * radius + 3] = 1
    for (const sign of [-1, 1]) {
      let x = 0,
        z = 0
      for (let j = 1; j <= radius; j++) {
        const i = 4 * (radius + sign * j)
        const angle = bearing(s + sign * j) - base
        const cos = Math.cos(angle),
          sin = Math.sin(angle)
        x += sign * 0.5 * (cos + samples[i - 4 * sign + 3])
        z += sign * 0.5 * (sin - samples[i - 4 * sign + 2])
        samples[i] = x
        samples[i + 1] = z
        samples[i + 2] = -sin
        samples[i + 3] = cos
      }
    }
    frames.needsUpdate = true
  }
  function place(point, station = point.x) {
    const u = station + radius
    const i = Math.min(Math.floor(u), count - 2)
    const f = u - i
    const sample = (k) => samples[i * 4 + k] * (1 - f) + samples[i * 4 + k + 4] * f
    const nx = sample(2),
      nz = sample(3)
    const dx = point.x - station
    return point.set(sample(0) + point.z * nx + dx * nz, point.y, sample(1) + point.z * nz - dx * nx)
  }
  return { apply, deformed, update, place, dispose: () => frames.dispose() }
}

export function ridingPose(posture) {
  const p = positionLocal
  const { x, y, z } = p
  const hips = posture.x
  const roll = posture.y
  const tuck = posture.z
  const lift = posture.w
  const above = smoothstep(0, 0.443, y.add(0.055))
  const gloves = smoothstep(0.337, 0.581, x).mul(smoothstep(0.049, 0.145, y))
  const torso = above.mul(gloves.oneMinus())
  const leg = smoothstep(-0.493, -0.192, y).mul(above.oneMinus())
  const knee = leg.mul(smoothstep(0.002, 0.115, z.mul(hips)))
  const pelvis = hips.mul(0.043).mul(leg)
  const side = roll.mul(torso).add(pelvis).add(knee.mul(hips).mul(0.045))
  const dy = lift.sub(z.mul(roll).mul(1.28)).sub(tuck.mul(0.031)).mul(torso)
  const dx = tuck.mul(0.029).add(roll.mul(z).mul(0.45)).mul(torso)
  return p.add(vec3(dx, dy, side))
}
