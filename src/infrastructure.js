import { kit, finishes, sheet, rounded } from './kit'
import { rng } from './paint'

const { sin, cos, PI } = Math
const blue = 0x36718f,
  dark = 0x142239,
  ink = 0x0f1028,
  grey = 0x546888,
  chrome = 0x899cb2,
  cream = 0xffefc1,
  gold = 0xffab53,
  vermilion = 0xb34338,
  sky = 0x79d9ff,
  mint = 0x63ffb3
const handrail = rounded(1.17, 0.814, 0.098)
const hatch = rounded(1.649, 2.19, 0.147)

function graphics(normal) {
  return sheet(normal, 4, 3, (add) => {
    for (const [id, title, sub, color, bg] of [
      ['train', '北線  02 →', 'NORTH LINE     4–6', '#afffc6', '#103636'],
      ['bay', '入 江', 'I R I E    /    04', '#deedff', '#184b72'],
      ['gate', '←  出口', 'EXIT     A  /  B', '#283451', '#ffd663'],
      ['tunnel', '海底隧道', 'UNDERSEA    2.4', '#ffeba7', '#934021'],
      ['safe', '←  180 m', 'E M E R G E N C Y', '#abffd4', '#075645'],
      ['harbor', '港   06', 'KIRI   •   DOCKS', '#ffe2b3', '#252455'],
      ['loop', '環線 07', 'C I T Y   •   LOOP', '#6aebff', '#133550'],
      ['exit', '出口 →', 'EXIT     2B', '#fffbc4', '#106859'],
      ['line', 'E  15', 'EAST   /   RAMP', '#efca93', '#343157'],
    ]) {
      add(id, (c) => {
        c.fillStyle = bg
        c.fillRect(0, 0, 512, 256)
        c.strokeStyle = c.fillStyle = color
        c.lineWidth = 5
        c.strokeRect(13, 15, 486, 226)
        c.textAlign = 'center'
        c.font = 'bold 114px "Hiragino Sans GB",sans-serif'
        c.fillText(title, 256, 149, 437)
        c.font = 'bold 36px monospace'
        c.fillText(sub, 256, 210, 445)
      })
    }
    for (let j = 0; j < 3; j++)
      add('ad' + j, (c) => {
        c.fillStyle = ['#c65338', '#215679', '#046769'][j]
        c.fillRect(0, 0, 512, 256)
        c.fillStyle = '#ffdfad'
        c.beginPath()
        c.arc(156, 109, 76, 0, PI * 2)
        c.fill()
        for (let n = 0; n < 5; n++) {
          c.beginPath()
          c.moveTo(0, 90 + n * 16)
          for (let i = 0; i <= 512; i += 4)
            c.lineTo(i, 116 + n * 24 + 27 * cos((2 * PI * i) / 352 + n * 0.69))
          c.lineTo(512, 256)
          c.lineTo(0, 256)
          c.fillStyle = ['#81344a', '#913a57', '#2a5177', '#243455', '#172740'][n]
          c.fill()
        }
        c.fillStyle = '#fff0cd'
        c.font = '900 81px serif'
        c.fillText(['旅 路', '初 夏', '海 風'][j], 279, 112, 189)
        c.font = 'bold 26px monospace'
        c.fillText('KIRI   COAST', 281, 156)
      })
  })
}

function board(k, id, x, y, z, w, h, light = 1) {
  k.box(x, y, z - 0.033, w + 0.115, h + 0.123, 0.146, dark)
  k.box(x, y, z, w + 0.063, h + 0.048, 0.114, grey)
  k.sign(id, x, y, z + 0.063, w, h, light)
}
function sideDeck(k) {
  const { box, beam, drum } = k
  box(0, -0.613, 4.196, 12, 0.265, 0.515, dark)
  for (const y of [-0.455, -0.796, -1.61]) box(0, y, 4.453, 12, 0.048, 0.134, grey)
  for (const y of [-0.936, -1.101]) beam([-6, y, 4.393], [6, y, 4.393], 0.127, 0x263750)
  for (let i = 0; i < 4; i++) {
    const x = -4.5 + i * 3
    box(x, -1.129, 4.24, 2.986, 1.266, 0.309, 0x1d2b46, 'base')
    box(x - 1.415, -1.113, 4.447, 0.065, 1.233, 0.171, grey)
    box(x - 1.415, -1.119, 4.535, 0.214, 1.206, 0.039, 0x354562)
    for (const y of [-0.671, -0.995, -1.499])
      drum(x - 1.418, y, 4.567, 0.047, 0.05, 0.047, chrome, 0, PI / 2)
    box(x - 0.971, -0.701, 4.443, 0.496, 0.084, 0.04, i % 2 ? blue : 0x98634f, 0.368)
    for (const s of [-1, 1]) box(x + s * 0.911, -1.014, 4.485, 0.047, 0.421, 0.051, grey)
  }
}

function platform(k, n) {
  const { box, drum, oval, beam } = k
  const rand = rng(n + 321)
  box(0, -0.226, -9.989, 12, 0.642, 2.815, grey, 'base')
  box(0, 0.118, -9.191, 12, 0.036, 0.302, gold, 0.673)
  box(0, 0.109, -8.813, 12, 0.048, 0.058, cream, 0.925)
  box(0, 1.53, -10.86, 12, 3.042, 0.357, 0x426884, 'base')
  box(0, 1.464, -10.614, 12, 2.476, 0.198, ink)
  for (let j = 0; j < 10; j++) {
    const x = -5.4 + j * 1.2
    box(x, 1.562, -10.488, 1.147, 2.103, 0.088, rand() > 0.426 ? 0x497493 : 0x27537b, 0.575)
    box(x - 0.594, 1.575, -10.36, 0.053, 2.652, 0.173, chrome)
    box(x, 0.838, -10.382, 1.2, 0.031, 0.076, grey)
    box(x, 0.264, -8.645, 1.17, 0.058, 0.11, dark)
    box(x, 1.144, -8.645, 1.18, 0.061, 0.08, chrome)
    box(x - 0.543, 0.699, -8.639, 0.069, 1.166, 0.093, grey)
    if (j % 3 !== 0) box(x, 1.188, -8.566, 0.79, 0.033, 0.051, sky, 0.712)
    box(x, 2.829, -9.029, 0.067, 0.178, 2.535, grey)
  }
  for (let j = 0; j < 24; j++) {
    for (const s of [-1, 1]) {
      const x = -5.947 + j * 0.5,
        z = -6.53 + s * 0.824
      box(x, -1.108, z, 0.232, 0.043, 0.379, 0x242d49)
      for (const d of [-1, 1]) box(x, -1.073, z + d * 0.118, 0.084, 0.059, 0.057, 0x765359)
    }
  }
  for (const x of [-4.16, 0.51, 4.15]) {
    box(x, 1.428, -9.745, 0.108, 2.68, 0.251, blue)
    box(x, 0.487, -9.736, 0.157, 0.779, 0.351, grey)
    beam([x, 2.197, -9.643], [x, 2.813, -8.312], 0.085, grey, 0, true)
  }
  for (const x of [-4.1, 0, 4.1]) {
    box(x, 2.666, -9.165, 3.468, 0.19, 0.299, dark)
    box(x, 2.561, -9.119, 3.283, 0.069, 0.153, cream, 1.946)
  }
  for (const x of [-2.793, 2.562]) {
    if (n === 0 || x > 0) {
      board(k, 'ad' + (x > 0 ? n : (n + 1) % 3), x, 1.525, -10.277, 2.069, 1.333, 0.932)
    } else {
      for (let j = -2; j <= 2; j++) {
        const a = x + j * 0.492
        box(a, 0.496, -9.672, 0.452, 0.098, 0.57, n === 1 ? blue : vermilion, 0, 0.073)
        box(a, 0.758, -9.929, 0.451, 0.537, 0.089, n === 1 ? blue : vermilion, 0, -0.125)
        box(a, 0.322, -9.695, 0.063, 0.391, 0.073, grey)
      }
    }
  }
  const x = n === 1 ? -1.816 : 2.8
  board(k, ['train', 'gate', 'bay'][n], x, 1.917, -8.829, 2.203, 0.71, 1.189)
  for (const a of [-0.803, 0.803]) drum(x + a, 2.543, -8.954, 0.042, 0.662, 0.042, chrome)
  for (let j = 0; j < 2 + n; j++) {
    const x = -4.83 + rand() * 9.14
    const y = 1.337 + rand() * 0.156
    const col = rand() > 0.484 ? 0x273554 : 0x784248
    for (const s of [-1, 1])
      beam([x + s * 0.117, 0.157, -9.16], [x + s * 0.096, 0.973, -9.235], 0.142, dark)
    oval(x, 1.095, -9.23, 0.452, 0.814, 0.335, col)
    oval(x, y + 0.152, -9.274, 0.277, 0.319, 0.297, 0xa77a62)
    oval(x, y + 0.232, -9.314, 0.295, 0.26, 0.319, ink)
    beam([x - 0.202, y, -9.242], [x - 0.273, 0.825, -9.136], 0.114, col)
    beam([x + 0.2, y, -9.211], [x + 0.259, 0.857, -9.097], 0.119, col)
    box(x + 0.283, 0.883, -9.185, 0.184, 0.333, 0.177, 0x81504c)
  }
}

function undersea(k, n) {
  const { box, drum, rim, wire, put } = k
  for (let j = 0; j < 8; j++) {
    const x = j * 1.5 - 5.25
    box(x, 2.594, -4.011, 1.46, 0.082, 0.204, grey)
    box(x, 2.489, -3.973, 1.447, 0.06, 0.161, dark)
    box(x, 2.557, -3.949, 1.372, 0.065, 0.051, cream, 1.771)
    for (const a of [-0.672, 0.672]) box(x + a, 2.551, -3.921, 0.033, 0.22, 0.167, grey)
    for (let v = 0; v < 4; v++) box(x, 1.087 + v * 0.202, -4.048, 1.48, 0.011, 0.04, 0x44334b)
  }
  for (const x of [-5.818, -1.832, 2.163]) {
    wire(
      [
        [x, 0.33, -3.858],
        [x, 0.863, -3.875],
        [x + 0.568, 1.229, -3.842],
        [x + 0.586, 1.661, -3.937],
      ],
      0.037,
      chrome,
    )
    box(x + 0.321, 1.494, -3.856, 0.214, 0.374, 0.064, vermilion)
    box(x + 0.321, 1.558, -3.807, 0.126, 0.048, 0.049, cream, 0.944)
    put(handrail, x - 0.29, 2.284, -3.904, 0.118, 0.114, 0.146, gold, 1.087)
  }
  if (n === 1) {
    put(hatch, 0, 1.264, -3.913, 1, 1, 0.245, 0x284b59)
    put(hatch, 0, 1.238, -3.771, 0.896, 0.931, 0.145, 0x47767a)
    box(0, 1.243, -3.699, 0.043, 1.984, 0.061, ink)
    for (const s of [-1, 1]) {
      box(s * 0.345, 1.456, -3.693, 0.503, 0.516, 0.069, ink)
      box(s * 0.345, 1.456, -3.65, 0.42, 0.408, 0.039, 0x76ffca, 0.734)
      box(s * 0.345, 0.974, -3.611, 0.487, 0.062, 0.087, chrome)
    }
    board(k, 'safe', 0, 2.19, -3.635, 1.633, 0.449)
  } else if (n === 2) {
    for (const x of [-4.102, 0, 4.101]) {
      drum(x, 1.729, -3.914, 0.938, 0.183, 0.938, ink, 0, PI / 2)
      rim(x, 1.729, -3.822, 0.88, 0.88, 0.964, grey)
      for (let j = 0; j < 9; j++) {
        const a = (j * 2 * PI) / 9
        box(
          x + 0.196 * cos(a),
          1.729 + 0.196 * sin(a),
          -3.81,
          0.313,
          0.069,
          0.032,
          chrome,
          0,
          0,
          0,
          a + 0.438,
        )
      }
      drum(x, 1.729, -3.773, 0.212, 0.123, 0.212, dark, 0, PI / 2)
      for (let j = -4; j <= 4; j++)
        box(
          x,
          1.729 + 0.091 * j,
          -3.721,
          Math.sqrt(0.834 * 0.834 - (0.182 * j) ** 2),
          0.019,
          0.03,
          0x2c344a,
        )
    }
  } else if (n === 0) board(k, 'tunnel', 0, 1.495, -3.851, 2.58, 0.831)
}

function crossing(k, n) {
  const { box, wire, beam, drum, rim } = k
  const x0 = n * 12 - 24
  const y = (x) => 0.991 + 0.00757 * (x + x0 + 6) ** 2
  const z = -4.873
  for (const s of [-1, 1]) {
    const points = Array.from({ length: 9 }, (_, j) => [j * 1.5 - 6, y(j * 1.5 - 6), z + s * 0.135])
    wire(points, 0.121, dark)
    wire(
      points.map(([x, h, z]) => [x, h + 0.031, z + 0.043]),
      0.029,
      sky,
      1.795,
    )
  }
  for (let i = 0; i < 5; i++) {
    const x = -5.852 + i * 2.4
    for (const side of [-1, 1]) {
      const zz = z + side * 0.117
      beam([x, 0.251, zz], [x, y(x), zz], 0.048, chrome)
      drum(x, 0.501, zz, 0.106, 0.325, 0.106, grey)
      box(x, y(x), zz, 0.164, 0.172, 0.204, vermilion)
      box(x, 0.193, zz, 0.265, 0.236, 0.332, grey)
      box(x, 0.47, zz, 0.144, 0.054, 0.125, sky, 0.852)
    }
    for (const j of [-1, 1]) box(x, 0.213, z + j * 0.351, 0.084, 0.114, 0.276, grey)
  }
  if (n === 0) {
    const x = -5.634
    for (const s of [-1, 1]) {
      box(x, 1.463, z + s * 0.387, 0.475, 8.756, 0.176, vermilion)
      box(x - 0.13, 1.647, z + s * 0.488, 0.056, 8.685, 0.042, 0xeb8056)
      for (let j = 0; j < 17; j++) {
        const h = j * 0.456 - 0.911
        box(x, h, z + s * 0.492, 0.467, 0.173, 0.027, 0x833336)
        for (const u of [-1, 1]) drum(x + u * 0.146, h, z + s * 0.523, 0.05, 0.03, 0.05, chrome, 0, PI / 2)
      }
    }
    box(x, 1.461, z, 0.236, 8.44, 0.792, 0x853440)
    for (let j = 0; j < 3; j++) {
      box(x, 0.37 + j * 1.633, z, 0.739, 0.175, 1.194, vermilion)
      box(x, 0.42 + j * 1.633, z, 0.779, 0.054, 1.248, grey)
    }
    drum(x, 1.441, z + 0.603, 0.776, 0.233, 0.776, dark, 0, PI / 2)
    rim(x, 1.441, z + 0.744, 0.714, 0.714, 0.891, 0xff6942, 2.164)
    for (let j = -1; j <= 1; j++)
      box(x, 1.442 + 0.112 * j, z + 0.746, 0.447 - 0.096 * Math.abs(j), 0.043, 0.03, gold, 1.549)
  }
  if (n === 1 || n === 3) {
    const x = n === 1 ? -1.823 : 3.41
    box(x, -1.316, -8.879, 2.748, 3.316, 1.463, 0x173452, 'base')
    box(x, 0.422, -8.875, 2.974, 0.134, 1.595, blue)
    for (const s of [-1, 1]) {
      const a = x + s * 0.608
      box(a, 1.926, -8.542, 0.152, 3.125, 0.181, vermilion)
      box(a - 0.369, 1.921, -8.539, 0.116, 3.071, 0.156, 0x883340)
      for (let j = 0; j < 6; j++)
        box(
          a - 0.175,
          0.704 + j * 0.477,
          -8.413,
          0.579,
          0.079,
          0.073,
          brass,
          0,
          0,
          0,
          j % 2 ? 0.872 : -0.872,
        )
    }
    box(x + 1.28, 3.323, -8.793, 5.176, 0.294, 0.763, vermilion)
    wire(
      [
        [x - 0.822, 3.524, -8.633],
        [x + 0.072, 4.503, -8.622],
        [x + 3.782, 3.441, -8.619],
      ],
      0.04,
      grey,
    )
    box(x + 0.685, 2.847, -8.03, 1.067, 0.747, 0.856, blue)
    box(x + 0.651, 2.936, -7.582, 0.875, 0.337, 0.053, cream, 1.231)
    for (let j = 0; j < 3; j++) box(x + 0.385 + 0.242 * j, 2.903, -7.548, 0.034, 0.385, 0.048, ink)
    for (const s of [-1, 1])
      beam([x + 3.421 + s * 0.219, 3.248, -8.586], [x + 3.421 + s * 0.177, 0.574, -8.586], 0.036, steel)
    box(x + 3.421, 0.503, -8.586, 0.876, 0.154, 0.423, gold)
    drum(x + 3.421, 0.302, -8.564, 0.369, 0.154, 0.369, steel, 0, PI / 2)
    if (n === 3) board(k, 'harbor', x, 1.055, -8.055, 2.168, 0.831)
  }
  if (n === 2) {
    box(0, -2.235, -8.218, 11.212, 1.257, 2.47, 0x173452, 'base')
    for (let j = 0; j < 3; j++) {
      const x = 3.59 * j - 3.846
      box(x, -0.541, -8.195, 3.472, 2.207, 1.72, j % 2 ? 0x80404a : 0x265678, 'base')
      for (let i = 0; i < 12; i++)
        box(x - 1.541 + i * 0.28, -0.512, -7.315, 0.051, 2.131, 0.072, j % 2 ? 0x99585c : 0x397290)
      box(x, 0.621, -7.249, 3.521, 0.082, 0.131, dark)
      if (j !== 1) box(x - 0.819, 0.331, -7.231, 1.213, 0.193, 0.058, 0xb4b697, 0.812)
    }
  }
}
const steel = 0x647d93,
  brass = 0xd88c4f
function viaduct(k, n) {
  const { box, wire, beam, drum } = k
  const shade = n % 2 ? 0x2a4961 : 0x36566c
  for (let j = 0; j < 6; j++) {
    const x = -5 + j * 2
    box(x, 2.49, -5.571, 1.966, 1.312, 0.149, shade, 'base')
    box(x, 2.702, -5.471, 1.881, 0.737, 0.074, 0x142541)
    for (let i = 0; i < 5; i++)
      box(x, 2.421 + 0.139 * i, -5.406, 1.878, 0.062, 0.092, i === 0 && n === 3 ? gold : steel, 0, 0.316)
    box(x - 0.97, 2.462, -5.417, 0.101, 1.634, 0.128, chrome)
    box(x, 3.191, -5.471, 1.991, 0.117, 0.173, steel)
    for (const a of [-0.784, 0.784]) {
      box(x + a, 1.115, -5.238, 0.095, 0.814, 0.172, ink)
      box(x + a, 1.011, -5.122, 0.169, 0.585, 0.122, 0x384559)
      for (const y of [0.855, 1.185]) drum(x + a, y, -5.045, 0.071, 0.074, 0.071, nickel, 0, PI / 2)
    }
  }
  wire(
    [
      [-6, 1.646, -5.132],
      [-2, 1.591, -5.132],
      [1, 1.508, -5.132],
      [6, 1.646, -5.132],
    ],
    0.049,
    dark,
  )
  for (const x of [-5, 1]) {
    for (const y of [0.544, 1.166, 2.474, 2.85]) box(x, y, -4.641, 0.401, 0.077, 0.561, steel)
    beam([x - 0.727, 1.376, -5.112], [x, 2.523, -4.696], 0.113, grey, 0, true)
    box(x, 0.647, -4.218, 0.425, 0.531, 0.294, grey)
    for (let j = 0; j < 5; j++) box(x, 0.476 + 0.064 * j, -4.053, 0.33, 0.022, 0.036, dark)
  }
  if (n === 0 || n === 2) {
    const x = n === 0 ? -2.211 : 3.159
    for (const s of [-1, 1]) box(x + s * 1.061, 2.352, -4.779, 0.065, 1.501, 0.293, grey)
    board(k, n === 0 ? 'loop' : 'exit', x, 2.418, -4.294, 2.923, 1.039)
  } else if (n === 1) {
    board(k, 'line', -2, 2.371, -4.278, 1.085, 0.781)
  }
}
const nickel = 0x879db2
export function structures(surfaces, textures, progress) {
  const materials = finishes(surfaces, textures, progress, graphics(surfaces['Polar visor']))
  const deck = kit(materials, 'Steel deck')
  sideDeck(deck)
  const common = deck.finish()
  const make = (fn, count) =>
    Array.from({ length: count }, (_, i) => {
      const model = kit(materials, fn.name + i)
      fn(model, i)
      return model.finish()
    })
  const variants = [null, make(platform, 3), make(undersea, 4), null, make(crossing, 4), make(viaduct, 4)]
  return (object, setting, index, zone) => {
    object.add(common.clone())
    const parts = variants[zone]
    if (parts) setting.add(parts[index % parts.length].clone())
  }
}
