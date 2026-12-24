/* eslint-disable @next/next/no-img-element -- light static layers, nothing for the image optimiser to do */
import type { ReactNode } from "react";
import { skyGradient, type Section } from "@/data/sections";
import { Layer } from "@/components/scene/Scene";

const NIGHT = "linear-gradient(180deg, #070318 0%, #150a3a 45%, #35135c 78%, #6b1f6a 100%)";

/**
 * The evening on the lagoon, from the sky to the grass at the camera's feet. data-z is the distance to the camera at
 * rest, with Edem at 100. Planes with data-ref stand behind the final camera position: it only meets them in the intro.
 */
export function HomeWorld({ s, preview, character }: { s: Section; preview: ReactNode; character: ReactNode }) {
  const { x, y, size } = s.light;
  const sun = { left: `var(--sun-x, ${x}%)`, top: `${y}%` };
  return (
    <>
      <div className="far" data-z="far">
        <div className="sky" style={{ background: skyGradient(s) }} />
        {preview}
        <div className="sky night" style={{ background: NIGHT }} />
      </div>
      <div className="halo" data-z={4000} style={sun} />
      <img src="/scenes/rays.webp" alt="" className="rays" data-z={4000} data-spin={0.55} style={sun} />
      <div className="disc" data-z={4000} style={{ ...sun, height: `${size}%` }}><div className="disc-lift sun" /></div>
      <Layer src="clouds" className="fill" z={1700} drift={3} style={{ top: 0, height: "56%", opacity: 0.75 }} />
      <Layer src="clouds" className="fill cloud-front" z={1050} drift={-4} style={{ top: "9%", height: "50%", opacity: 0.45 }} />
      <Layer src="shore-dusk" className="shore" z={900} />
      <div className="haze haze-far" data-z={860} data-drift={5} />
      <div className="far" data-z="far"><div className="sea" style={{ background: `linear-gradient(${s.sea[0]}, ${s.sea[1]} 46%)` }} /></div>
      <canvas className="water" />
      <Layer src="stilts" className="fill" z={430} style={{ top: "54%", height: "25%" }} />
      <div className="haze haze-mid" data-z={330} data-drift={-7} />
      <Layer src="pirogue" className="lagoon-boat" z={260} drift={9} bob={1.6} />
      <Layer src="grove-right" className="palm-r" z={150} sway={0.32} />
      <div className="streak" data-z={3000} style={sun} />
      {character}
      <div className="haze haze-near" data-z={84} data-drift={10} />
      <Layer src="grove-left" className="palm-l" z={66} sway={0.42} />
      <div className="dune" data-z={56} />
      <img src="/scenes/near-low.webp" alt="" className="near near-low" data-z={-38} data-ref={56} />
      <img src="/scenes/near-left.webp" alt="" className="near near-r" data-z={-92} data-ref={60} />
      <img src="/scenes/near-left.webp" alt="" className="near near-l" data-z={-150} data-ref={62} />
      <canvas className="dust" />
    </>
  );
}
