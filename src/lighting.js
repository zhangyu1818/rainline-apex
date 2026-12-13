import * as T from 'three/webgpu'
import { Fn, If, Loop, dot, exp, float, mix, screenUV, smoothstep, uniform, vec2, vec3 } from 'three/tsl'
import { curvature, thrust } from './route.js'

export function lighting(bend) {
  const vector = () => uniform(new T.Vector3())
  const head = vector(),
    tail = vector(),
    forward = vector()
  const street = [vector(), vector(), vector()]
  const tailMount = new T.Vector3(-1.131, 0.906, 0)
  const brake = uniform(0)
  const start = vector(),
    across = vector(),
    up = vector(),
    viewRay = vector()
  const cool = vec3(0.225, 0.665, 1)
  const ruby = vec3(1, 0.023, 0.012).mul(brake.mul(1.16).add(1))
  const side = vec2(forward.z.negate(), forward.x)
  function cone(p) {
    const q = p.sub(head)
    const r = dot(q.xz, forward.xz)
    const x = dot(q.xz, side)
    const y = q.y.sub(r.mul(forward.y))
    const w = x.div(r.max(0).mul(0.187).add(0.134))
    const h = y.div(r.max(0).mul(0.091).add(0.082))
    const radius = w.pow2().add(h.pow2())
    const falloff = smoothstep(-0.065, 0.073, r).mul(smoothstep(4.8, 8.6, r).oneMinus())
    return { r, radius, falloff }
  }
  function road(p, detail) {
    const { r, radius, falloff } = cone(p)
    const projection = exp(radius.mul(-0.53))
      .mul(falloff)
      .mul(smoothstep(0.36, 2.49, r))
    const center = exp(radius.mul(-1.77))
    const beam = mix(cool, vec3(0.61, 0.89, 1), center)
      .mul(projection)
      .mul(center.mul(0.352).add(0.248))
    const q = p.sub(tail)
    const back = dot(q.xz, forward.xz).negate()
    const dx = dot(q.xz, side)
    const spill = exp(
      dx.div(back.max(0).mul(0.234).add(0.31)).pow2().add(back.sub(0.51).div(1.18).pow2()).negate(),
    )
    const red = ruby
      .mul(spill)
      .mul(smoothstep(-0.39, 0.35, back))
      .mul(0.34)
    return beam.add(red).mul(detail)
  }
  function streetLight(p, source) {
    const q = p.sub(source)
    const drop = q.y.negate().max(0)
    const x = q.x.div(drop.mul(0.39).add(0.188))
    const z = q.z.sub(drop.mul(0.475)).div(drop.mul(0.57).add(0.42))
    const radius = x.pow2().add(z.pow2())
    return exp(radius.mul(-1.56)).mul(smoothstep(1.65, 2.5, radius).oneMinus())
  }
  function pool(p) {
    return street.map((lamp) => streetLight(p, lamp)).reduce((a, b) => a.add(b))
  }
  function rain(p) {
    const { radius, falloff } = cone(p)
    const sparkle = exp(radius.mul(-0.65)).mul(falloff).mul(5.6)
    const glint = pool(p)
      .mul(smoothstep(0, 4.11, p.y).oneMinus())
      .mul(1.32)
    return vec3(0.296, 0.584, 0.897).add(cool.mul(sparkle.add(glint)))
  }
  function volume(depth) {
    const surface = start
      .add(across.mul(screenUV.x.sub(0.5)))
      .add(up.mul(screenUV.y.oneMinus().sub(0.5)))
      .sub(viewRay.mul(depth))
    const slope = viewRay.div(viewRay.y)
    const ground = surface.sub(slope.mul(surface.y))
    const low = surface.y.max(0)
    const step = float(1.49).sub(low).max(0).div(12)
    return Fn(() => {
      const haze = vec3(0).toVar()
      const front = ground.x.sub(head.x)
      const rear = tail.x.sub(ground.x)
      const nearby = ground.z.sub(head.z).abs().lessThan(4.6).and(low.lessThan(1.49))
      If(nearby.and(front.greaterThan(-0.14)).and(front.lessThan(9.8)), () => {
        Loop(12, ({ i }) => {
          const y = low.add(float(i).add(0.5).mul(step))
          const { r, radius, falloff } = cone(ground.add(slope.mul(y)))
          const core = exp(radius.mul(-1.32))
          const glow = exp(radius.mul(-0.337))
          const density = core
            .mul(4.7)
            .add(glow.mul(0.59))
            .mul(falloff)
            .div(r.max(0).mul(1.32).add(1).pow2())
          haze.addAssign(cool.mul(density))
        })
      }).ElseIf(nearby.and(rear.greaterThan(-1.6)).and(rear.lessThan(3.6)), () => {
        Loop(12, ({ i }) => {
          const y = low.add(float(i).add(0.5).mul(step))
          const q = ground.add(slope.mul(y)).sub(tail)
          const r = dot(q.xz, forward.xz).negate()
          const w = r.max(0).mul(0.291).add(0.167)
          const radius = dot(q.xz, side)
            .pow2()
            .add(q.y.add(r.mul(0.23)).pow2().mul(1.65))
            .div(w.pow2())
          const density = exp(radius.negate())
            .mul(smoothstep(-0.07, 0.085, r))
            .mul(smoothstep(1.5, 3.5, r).oneMinus())
          haze.addAssign(ruby.mul(density).mul(0.81).div(r.max(0).mul(1.56).add(1).pow2()))
        })
      })
      haze.mulAssign(step)
      for (const source of street) {
        const height = source.y.sub(low)
        const dx = ground.x.sub(source.x)
        const dz = ground.z.sub(source.z)
        const visible = dx.abs().lessThan(6).and(dz.abs().lessThan(6)).and(height.greaterThan(0))
        If(visible, () => {
          const sum = float(0).toVar()
          const dy = height.div(12)
          Loop(12, ({ i }) => {
            const drop = float(i).add(0.5).mul(dy)
            const p = ground.add(slope.mul(source.y.sub(drop)))
            sum.addAssign(streetLight(p, source).div(drop.mul(0.88).add(1).pow2()))
          })
          haze.addAssign(vec3(0.274, 0.697, 1).mul(sum).mul(dy).mul(0.355))
        })
      }
      return haze.div(viewRay.y)
    })()
  }
  function update(t, d, model, camera, width, height, lamps) {
    for (const [i, source] of street.entries()) {
      if (i < lamps.length) bend.place(source.value.set(lamps[i], 4.11, -2.78))
      else source.value.set(100, 0, 100)
    }
    head.value.set(1.135, 0.774, 0).applyMatrix4(model.matrixWorld)
    tail.value.copy(tailMount).applyMatrix4(model.matrixWorld)
    brake.value = T.MathUtils.smoothstep(-thrust(t), 0.8, 4.85)
    const aim = -model.rotation.y + curvature(d) * 5.35
    forward.value.set(Math.cos(aim), model.rotation.z - 0.132, Math.sin(aim))
    start.value.copy(camera.position)
    across.value.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(width)
    up.value.setFromMatrixColumn(camera.matrixWorld, 1).multiplyScalar(height)
    viewRay.value.setFromMatrixColumn(camera.matrixWorld, 2)
  }
  return { head, tail, tailMount, brake, road, rain, volume, pool, update }
}
