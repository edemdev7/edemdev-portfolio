/* eslint-disable @next/next/no-img-element -- small static SVG layers, nothing for the image optimiser to do */
import { skyGradient, type Section } from "@/data/sections";

type LayerProps = { src: string; className?: string; style?: React.CSSProperties; lazy?: boolean; z?: number; sway?: number; drift?: number; bob?: number };

/** `z` is the distance to the camera (see lib/camera.ts). Layers without it stay fixed to the frame. */
export function Layer({ src, className, style, lazy, z, sway, drift, bob }: LayerProps) {
  return <img src={`/scenes/${src}.svg`} alt="" className={className} style={style} data-z={z} data-sway={sway} data-drift={drift} data-bob={bob} loading={lazy ? "lazy" : undefined} decoding="async" />;
}

/** Sky, light, shore and sea shared by every page. Each page adds its own foreground. */
export function Backdrop({ s, night }: { s: Section; night?: boolean }) {
  return (
    <>
      <div className="sky" style={{ background: skyGradient(s) }} />
      {night && <div className="star-field" />}
      {(s.id === "contact" || s.id === "resume") && <div className="sky before-dawn" />}
      <div className={`disc ${s.light.kind}`} data-z={4000} style={{ left: `${s.light.x}%`, top: `${s.light.y}%`, height: `${s.light.size}%` }} />
      {!night && <Layer src="clouds" className="fill" z={1500} drift={3} style={{ top: 0, height: "56%", opacity: 0.8 }} />}
      <Layer src={night ? "shore-night" : "shore-dusk"} className="shore" z={900} />
      <div className="sea" style={{ background: `linear-gradient(${s.sea[0]}, ${s.sea[1]} 80%)` }} />
    </>
  );
}

const full = { top: "62%", height: "38%" };

/** One composition per page, all on the same horizon. */
export function PageScene({ s }: { s: Section }) {
  switch (s.id) {
    case "experience":
      return (
        <div className="scene" data-id={s.id} aria-hidden>
          <Backdrop s={s} night />
          <Layer src="road" className="fill" z={210} style={{ ...full, objectPosition: "50% 0" }} />
          <Layer src="lamps" className="fill" z={150} style={{ bottom: 0, height: "88%", objectPosition: "50% 100%" }} />
        </div>
      );
    case "skills":
      return (
        <div className="scene" data-id={s.id} aria-hidden>
          <Backdrop s={s} night />
          <Layer src="glints-cool" className="fill" style={full} />
          <div className="fill city" data-z={270}>
            <img src="/scenes/city-dark.svg" alt="" decoding="async" />
            {[0, 1, 2, 3].map((i) => <img key={i} src={`/scenes/city-lights-${i}.svg`} alt="" decoding="async" data-lights style={{ "--i": i } as React.CSSProperties} />)}
          </div>
        </div>
      );
    case "projects":
      return (
        <div className="scene" data-id={s.id} aria-hidden>
          <Backdrop s={s} night />
          <Layer src="glints" className="fill" style={{ ...full, opacity: 0.55 }} />
          <Layer src="stilts" className="fill" z={430} style={{ top: "50%", height: "34%" }} />
          <Layer src="palms-right" className="side-r" z={92} sway={0.3} style={{ right: "-70px", bottom: 0, height: "104%" }} />
        </div>
      );
    case "blog":
      return (
        <div className="scene" data-id={s.id} aria-hidden>
          <Backdrop s={s} night />
          <Layer src="glints-cool" className="fill" style={{ ...full, left: "-26%", opacity: 0.45 }} />
          <Layer src="stilts" className="fill" z={430} style={{ top: "50%", height: "34%" }} />
          <div className="mast" data-z={250}><img src="/scenes/antenna.svg" alt="" decoding="async" /><span className="signal">{[0, 1, 2].map((i) => <i key={i} style={{ "--i": i } as React.CSSProperties} />)}</span></div>
          <Layer src="palms-left" className="side-l" z={84} sway={0.34} style={{ left: "-170px", bottom: 0, height: "92%" }} />
        </div>
      );
    case "resume":
      return (
        <div className="scene" data-id={s.id} aria-hidden>
          <Backdrop s={s} night />
          <Layer src="glints-cool" className="fill" style={{ ...full, left: "20%", opacity: 0.6 }} />
          <Layer src="pirogue" className="boat" z={230} drift={3} bob={1.4} style={{ right: "3%", top: "52%", width: "clamp(130px, 21vw, 320px)" }} />
          <Layer src="palms-left" className="side-l" z={84} sway={0.34} style={{ left: "-150px", bottom: 0, height: "100%", opacity: 0.9 }} />
        </div>
      );
    default:
      return (
        <div className="scene" data-id={s.id} aria-hidden>
          <Backdrop s={s} />
          <Layer src="glints" className="fill" style={{ ...full, left: `${s.light.x - 50}%` }} />
          <Layer src="stilts" className="fill" z={430} style={{ top: "53%", height: "26%" }} />
          <Layer src="palms-left" className="side-l" z={84} sway={0.34} style={{ left: "-110px", bottom: 0, height: "104%" }} />
          <Layer src="palms-right" className="side-r" z={110} sway={0.3} style={{ right: "-120px", bottom: 0, height: "98%" }} />
        </div>
      );
  }
}
