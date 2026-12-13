import { TextureLoader, RepeatWrapping } from 'three/webgpu'
import asphalt from '../model/asphalt.png?url'
import cement from '../model/cement.png?url'
import zinc from '../model/zinc.png?url'

export async function streetMaterials() {
  const loader = new TextureLoader()
  const load = async (url) => {
    const map = await loader.loadAsync(url)
    map.wrapS = map.wrapT = RepeatWrapping
    map.anisotropy = 8
    return map
  }
  const [road, concrete, metal] = await Promise.all([asphalt, cement, zinc].map(load))
  return { road, concrete, metal }
}
