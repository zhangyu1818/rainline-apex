import * as T from 'three/webgpu'

export function rng(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function paint(w, h, draw, linear = false) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  draw(ctx, w, h)
  const map = new T.CanvasTexture(canvas)
  if (!linear) map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function markings() {
  const tex = paint(
    4096,
    768,
    (c, w, h) => {
      const rand = rng(94)
      c.fillStyle = '#000'
      c.fillRect(0, 0, w, h)
      c.scale(w / 48, h / 7.6)
      c.translate(0, 3.8)
      const line = (x, y, width, height, color = '#fff') => {
        c.fillStyle = color
        c.fillRect(x, y - height * 0.5, width, height)
      }
      const cracks = rng(123)
      function split(x, z, dir, span, weight, branch) {
        c.lineJoin = 'round'
        c.strokeStyle = '#0000e8'
        c.lineWidth = weight
        c.beginPath()
        c.moveTo(x, z)
        const branches = []
        for (let i = 0; i < span; i++) {
          const angle = dir + (cracks() - 0.5) * 1.85
          const step = 0.066 + cracks() * 0.114
          x += Math.cos(angle) * step
          z += Math.sin(angle) * step
          if (branch && cracks() < 0.114) branches.push([x, z, angle + 1.26])
          c.lineTo(x, z)
        }
        c.stroke()
        for (const [a, b, q] of branches) split(a, b, q, 4 + cracks() * 7, 0.014, false)
      }
      for (let i = 0; i < 14; i++)
        split(
          2 + cracks() * 40,
          cracks() * 5.72 - 2.86,
          cracks() * 1.94 - 0.97,
          8 + cracks() * 27,
          0.014 + cracks() * 0.024,
          true,
        )
      for (const s of [-1, 1]) {
        line(0, s * 3.51, 48, 0.43, '#00009e')
        line(0, s * 3.16, 48, 0.105, s > 0 ? '#f72' : '#ddd')
        line(0, s * 3.03, 48, 0.027, s > 0 ? '#f72' : '#ddd')
        for (let i = 0; i < 48; i += 0.5) {
          line(i, 3.64 * s, 0.007, 0.235, '#6e6e6e')
          if (i % 2 === 0) line(i, s * 3.33, 0.114, 0.043, '#ddd')
        }
        for (let i = 0; i < 48; i += 6) {
          line(i + 0.07, s * 3.525, 0.72, 0.251, '#000056')
          for (let j = 0; j < 12; j++) line(i + 0.08 + j * 0.06, s * 3.53, 0.039, 0.214, '#0000ff')
        }
      }
      for (let i = 0; i < 48; i += 4) {
        line(i + 0.7, 0, 2.08, 0.122, '#e6e6e6')
        line(i + 2.89, 0, 0.08, 0.073, '#ffe7aa')
      }
      for (let i = 0; i < 48; i += 12) {
        line(i, 0, 0.028, 7.5, '#0000fa')
        line(i + 0.073, 0, 0.024, 7.5, '#000093')
        for (let j = -3; j < 4; j += 0.25) line(i + 0.03, j, 0.035, 0.05, '#00008a')
      }
      for (let i = 0; i < 17; i++) {
        c.save()
        c.translate(30.4 + i * 0.55, 2.73)
        c.rotate(-0.76)
        line(0, 0, 0.87, 0.145, '#f72')
        c.restore()
      }
      const arrow = (x, y, k = 1) => {
        c.save()
        c.translate(x, y)
        c.scale(k, k)
        c.fillStyle = '#ddd'
        c.beginPath()
        for (const [u, v] of [
          [-1.6, -0.094],
          [0.15, -0.094],
          [0.02, -0.521],
          [1.36, 0],
          [0.02, 0.521],
          [0.15, 0.094],
          [-1.6, 0.094],
        ])
          c.lineTo(u, v)
        c.closePath()
        c.fill()
        c.restore()
      }
      arrow(3.72, -2, 1.08)
      arrow(25, -2)
      arrow(26.8, 1.74, 1.18)
      function label(str, x, z, size, color, stretch) {
        c.save()
        c.translate(x, z)
        c.rotate(Math.PI / 2)
        c.scale(1, stretch)
        c.font = '900 ' + size + 'px "Arial Black", "PingFang SC", sans-serif'
        c.textBaseline = 'middle'
        c.textAlign = 'center'
        c.fillStyle = color
        c.fillText(str, 0, 0)
        c.restore()
      }
      label('07', 12.2, 1.79, 1.2, '#f72', 2.05)
      label('07', 14.1, -2, 1, '#f72', 2)
      label('环', 44, -2, 1.18, '#ccc', 1.61)
      label('线', 41.9, -2, 1.18, '#ccc', 1.61)
      for (let i = 0; i < 35000; i++) {
        const x = rand() * 48,
          y = rand() * 7.6 - 3.8
        line(x, y, 0.004 + rand() ** 6 * 0.093, 0.003 + rand() * 0.014, 'rgba(0,0,0,.66)')
      }
    },
    true,
  )
  tex.flipY = false
  tex.wrapS = T.RepeatWrapping
  return tex
}

export function grit() {
  const n = 1024,
    r = rng(8327)
  const data = new Uint8Array(n * n * 4)
  const layer = (n, m) => {
    const v = Float32Array.from({ length: n * m }, r)
    return (x, y) => {
      x *= n
      y *= m
      const i = Math.floor(x),
        j = Math.floor(y)
      const u = x - i,
        w = y - j
      const a = i % n,
        b = (i + 1) % n,
        c = (j % m) * n,
        d = ((j + 1) % m) * n
      return (v[a + c] * (1 - u) + v[b + c] * u) * (1 - w) + (v[a + d] * (1 - u) + v[b + d] * u) * w
    }
  }
  const f = [layer(5, 9), layer(11, 27), layer(36, 83), layer(115, 244), layer(18, 354)]
  for (let i = 0; i < n * n; i++) {
    const x = (i % n) / n,
      y = Math.floor(i / n) / n
    data[4 * i] = r() * 255
    data[4 * i + 1] = 255 * (0.49 * f[0](x, y) + 0.27 * f[1](x, y) + 0.16 * f[2](x, y) + 0.08 * f[3](x, y))
    data[4 * i + 2] = 255 * (0.52 * f[4](x, y) + 0.22 * f[2](x, y) + 0.26 * r())
    data[4 * i + 3] = 255
  }
  const tex = new T.DataTexture(data, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

export function puddles() {
  const map = paint(
    4096,
    1024,
    (c, w, h) => {
      c.fillStyle = '#000'
      c.fillRect(0, 0, w, h)
      c.scale(w / 24, h / 6.5)
      c.globalCompositeOperation = 'lighter'
      const rand = rng(471)
      function flick(x, y, span, rise, pigment) {
        c.fillStyle = pigment
        const bend = (rand() - 0.5) * rise * 0.61
        const tip = 0.57 + rand() * 0.35
        for (let u of [x - 24, x]) {
          c.beginPath()
          c.moveTo(u, y)
          c.lineTo(u + 0.31 * span, y - rise * 0.57)
          c.lineTo(u + tip * span, y - rise * 0.33 + bend)
          c.lineTo(u + span, y + bend)
          c.lineTo(u + span * 0.55, y + rise * 0.28)
          c.lineTo(u + span * 0.026, y + rise * 0.21)
          c.fill()
        }
      }
      for (let j = 0; j < 122; j++) {
        const x = rand() * 24,
          y = rand() * 6.5
        const span = 0.52 + rand() ** 2 * 4.7
        const rise = 0.046 + rand() ** 2 * 0.43
        flick(x, y, span, rise, '#ad0000')
        for (let k = 0; k < 6; k++)
          flick(
            x + rand() * span * 0.39,
            y + (rand() - 0.5) * rise * 1.91,
            (0.15 + rand() * 0.71) * span,
            0.008 + rand() ** 3 * 0.093,
            '#006300',
          )
      }
      for (let j = 0; j < 515; j++)
        flick(rand() * 24, rand() * 6.5, 0.066 + rand() ** 3 * 1.65, 0.004 + rand() ** 4 * 0.018, '#0000f2')
    },
    true,
  )
  map.flipY = false
  map.wrapS = T.RepeatWrapping
  return map
}
