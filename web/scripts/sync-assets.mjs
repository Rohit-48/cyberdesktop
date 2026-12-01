// Copies the Blender export (Phase 1) and the Draco decoder into the web app.
//   npm run sync-assets
import { copyFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const exp = join(root, '..', 'blender', 'export')
const copy = (from, to) => {
  mkdirSync(dirname(to), { recursive: true })
  copyFileSync(from, to)
  console.log('  ', from.replace(root, '.'), '->', to.replace(root, '.'))
}

if (!existsSync(join(exp, 'room-opt.glb'))) {
  console.error('Missing ../blender/export/room-opt.glb - run the Blender bake/export first.')
  process.exit(1)
}
copy(join(exp, 'room-opt.glb'), join(root, 'public/models/room-opt.glb'))
for (const f of ['baked_room.jpg', 'baked_computer.jpg', 'baked_props.jpg', 'window_city.png', 'handheld_screen.png'])
  copy(join(exp, f), join(root, 'public/textures', f))
copy(join(exp, 'camera.json'), join(root, 'src/assets/camera.json'))

const draco = join(root, 'node_modules/three/examples/jsm/libs/draco/gltf')
for (const f of readdirSync(draco)) copy(join(draco, f), join(root, 'public/draco', f))
