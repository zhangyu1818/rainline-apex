import {
  modelWorldMatrix,
  modelWorldMatrixInverse,
  positionLocal,
  smoothstep,
  vec3,
  vec4,
  uniform,
} from 'three/tsl'

export function course() {
  const bend = uniform(0)
  const world = modelWorldMatrix.mul(vec4(positionLocal, 1))
  const offset = vec4(0, 0, world.x.pow2().mul(bend), 0)
  const deformed = positionLocal.add(modelWorldMatrixInverse.mul(offset).xyz)
  function apply(root) {
    root.traverse((o) => {
      if (o.material?.isNodeMaterial && o.material.pen < 0) o.material.positionNode = deformed
    })
  }
  return { apply, deformed, bend }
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
