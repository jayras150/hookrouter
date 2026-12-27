
import { NoiseTexture } from "./noise-texture";

export function InteractiveParticleBackground() {
  return <div className="interactive-particle-background" aria-hidden="true"><NoiseTexture className="interactive-noise-texture" /></div>;
}