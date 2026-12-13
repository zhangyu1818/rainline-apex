import * as T from 'three/webgpu'
import { uniform } from 'three/tsl'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { streetMaterials } from '../src/materials'
import { express } from '../src/express'
import { market } from '../src/market'

export async function prepare() {
  const textures = await streetMaterials()
  const { scene } = await new GLTFLoader().loadAsync('/model/Rainline-07.glb')
  const surfaces = {}
  scene.traverse((obj) => {
    if (obj.material) surfaces[obj.material.name] = obj.material.normalMap
  })
  const train = express(surfaces, textures)
  train.position.x = 20
  const shops = new T.Group()
  shops.name = 'Fog Harbour'
  const place = market(surfaces, textures, uniform(0))
  for (let i = 0; i < 4; i++) {
    const block = new T.Group()
    block.name = 'Arcade ' + (i + 1)
    place(block, i, 0)
    block.position.set(12 * i - 18, 0.93, 5.2)
    block.scale.z = 6.5 / 7.6
    shops.add(block)
  }
  const exporter = new GLTFExporter()
  return async (name) => {
    const root = name === 'Train' ? train : shops
    const finishes = new Map()
    root.traverse((obj) => {
      if (!obj.isMesh) return
      const source = obj.material
      const kind = obj.name.split(' / ').at(-1)
      if (!finishes.has(source)) {
        const material = new T.MeshStandardMaterial({
          name: name + ' / ' + kind,
          vertexColors: true,
          metalness: kind === 'steel' ? 0.3 : 0.041,
          roughness: kind === 'base' ? 0.85 : 0.46,
          map: source.map,
          normalMap: source.normalMap,
          normalScale: new T.Vector2(0.18, 0.18),
          side: source.side,
        })
        finishes.set(source, material)
      }
      obj.material = finishes.get(source)
      obj.geometry = mergeVertices(obj.geometry, 0.000001)
    })
    const data = new Uint8Array(await exporter.parseAsync(root, { binary: true, trs: true }))
    let binary = ''
    for (let i = 0; i < data.length; i += 16384)
      binary += String.fromCharCode(...data.subarray(i, i + 16384))
    return btoa(binary)
  }
}
