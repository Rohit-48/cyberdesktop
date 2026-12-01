import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing'

/**
 * Bloom by brightness: only toneMapped={false} materials with colour > 1 (neon, bulb, CRT, cubes,
 * clouds, clock, window) pass luminanceThreshold={1}.
 */
export function Effects({ high }: { high: boolean }) {
  return (
    <EffectComposer multisampling={high ? 4 : 0}>
      <Bloom mipmapBlur luminanceThreshold={1} intensity={1.2} />
      <Vignette offset={0.3} darkness={0.55} />
      <Noise opacity={0.03} />
    </EffectComposer>
  )
}
