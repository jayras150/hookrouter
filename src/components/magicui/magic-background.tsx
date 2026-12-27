import { LightRays } from "./light-rays";

export function MagicBackground() {
  return (
    <div className="magic-background" aria-hidden="true">
      <div className="magic-light-rays"><LightRays /></div>
      <div className="magic-orb magic-orb-1" />
      <div className="magic-orb magic-orb-2" />
      <div className="magic-orb magic-orb-3" />
    </div>
  );
}