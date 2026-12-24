/* eslint-disable @next/next/no-img-element -- small static SVG layers, nothing for the image optimiser to do */
import { skyGradient, type Section } from "@/data/sections";

export function Layer({ src, className, style, depth, lazy }: { src: string; className?: string; style?: React.CSSProperties; depth?: number; lazy?: boolean }) {
  return <img src={`/scenes/${src}.svg`} alt="" className={className} style={style} data-depth={depth} loading={lazy ? "lazy" : undefined} decoding="async" />;
}

/** Sky, light, shore and sea shared by every page. Each page adds its own foreground. */
export function Backdrop({ s, night }: { s: Section; night?: boolean }) {
  return (
    <>
      <div className="sky" style={{ background: skyGradient(s) }} />
      {night && <div className="star-field" />}
      <div className={`disc ${s.light.kind}`} data-depth={0.5} style={{ left: `${s.light.x}%`, top: `${s.light.y}%`, height: `${s.light.size}%` }} />
      {!night && <Layer src="clouds" className="fill" depth={0.35} style={{ top: 0, height: "56%", opacity: 0.8 }} />}
      <Layer src={night ? "shore-night" : "shore-dusk"} className="shore" depth={0.15} />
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
        <div className="scene" aria-hidden>
          <Backdrop s={s} night />
          <Layer src="road" className="fill" style={{ ...full, objectPosition: "50% 0" }} />
          <Layer src="lamps" className="fill" depth={0.08} style={{ bottom: 0, height: "88%", objectPosition: "50% 100%" }} />
        </div>
      );
    case "skills":
      return (
        <div className="scene" aria-hidden>
          <Backdrop s={s} night />
          <Layer src="glints-cool" className="fill" style={full} />
          <Layer src="city" className="fill" depth={-0.12} style={{ bottom: "-6%", height: "96%", objectPosition: "50% 100%" }} />
        </div>
      );
    case "projects":
      return (
        <div className="scene" aria-hidden>
          <Backdrop s={s} night />
          <Layer src="glints" className="fill" style={{ ...full, opacity: 0.55 }} />
          <Layer src="stilts" className="fill" depth={-0.08} style={{ top: "50%", height: "34%" }} />
          <Layer src="palms-right" className="side-r" depth={-0.3} style={{ right: "-70px", bottom: 0, height: "104%" }} />
        </div>
      );
    case "resume":
      return (
        <div className="scene" aria-hidden>
          <Backdrop s={s} night />
          <Layer src="glints-cool" className="fill" style={{ ...full, left: "20%", opacity: 0.6 }} />
          <Layer src="pirogue" className="boat" depth={-0.18} style={{ right: "3%", top: "52%", width: "clamp(130px, 21vw, 320px)" }} />
          <Layer src="palms-left" className="side-l" depth={-0.3} style={{ left: "-150px", bottom: 0, height: "100%", opacity: 0.9 }} />
        </div>
      );
    default:
      return (
        <div className="scene" aria-hidden>
          <Backdrop s={s} />
          <Layer src="glints" className="fill" style={{ ...full, left: `${s.light.x - 50}%` }} />
          <Layer src="stilts" className="fill" depth={-0.08} style={{ top: "53%", height: "26%" }} />
          <Layer src="palms-left" className="side-l" depth={-0.3} style={{ left: "-110px", bottom: 0, height: "104%" }} />
          <Layer src="palms-right" className="side-r" depth={-0.26} style={{ right: "-120px", bottom: 0, height: "98%" }} />
        </div>
      );
  }
}
