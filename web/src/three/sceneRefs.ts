import { Mesh, Vector3 } from 'three'

/** Scene handles read inside useFrame (non-reactive). */
export const sceneRefs = {
  screen: null as null | { mesh: Mesh; center: Vector3; width: number; height: number },
}
