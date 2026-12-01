// Click targets for objects baked into the static meshes.
// Positions: Blender (x, y, z) -> three.js Y-up (x, z, -y); see build_scene.py.
import { useMemo } from 'react'
import { player } from '../audio/player'
import { sceneActions } from '../state/bridge'
import { toast } from '../state/toast'
import { clickHandler, hitBox, hoverHandlers } from './interact'
import { toggleLamp } from './Props'

type Spot = { id: string; pos: [number, number, number]; size: [number, number, number]; yaw?: number; act: () => void }

const togglePlay = async () => {
  await player.toggle()
  const s = player.getSnapshot()
  toast(s.playing ? `♪ ${s.items[s.index]?.title}` : '♪ paused')
}

const SPOTS: Spot[] = [
  { id: 'headphones', pos: [-0.5, 0.8, 0.01], size: [0.25, 0.13, 0.15], yaw: 28, act: togglePlay },
  { id: 'controller_0', pos: [-0.2, 0.765, 0.1], size: [0.17, 0.045, 0.09], yaw: 12, act: () => sceneActions.pipJump?.() },
  { id: 'controller_1', pos: [0.27, 0.765, 0.08], size: [0.17, 0.045, 0.09], yaw: -15, act: () => sceneActions.pipJump?.() },
  {
    id: 'handheld', pos: [0.66, 0.825, -0.04], size: [0.11, 0.16, 0.06],
    act: async () => {
      if (player.getSnapshot().playing) player.next()
      else await player.play()
      const s = player.getSnapshot()
      toast(`♪ ${s.items[s.index]?.title}`)
    },
  },
  { id: 'lamp', pos: [-0.49, 1.24, -0.27], size: [0.22, 0.2, 0.2], act: toggleLamp },
  {
    id: 'pip', pos: [-0.34, 1.03, -0.32], size: [0.13, 0.18, 0.07],
    act: () => {
      sceneActions.pipJump?.()
      toast("Pip: hi! I'm the little guy on the screen too.")
    },
  },
]

export function DeskHotspots() {
  const meshes = useMemo(() => SPOTS.map((s) => hitBox(s.pos, s.size, s.yaw)), [])
  return (
    <>
      {meshes.map((m, i) => (
        <primitive key={SPOTS[i].id} object={m} {...hoverHandlers(SPOTS[i].id)} onClick={clickHandler(() => void SPOTS[i].act())} />
      ))}
    </>
  )
}
