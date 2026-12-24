/* eslint-disable @next/next/no-img-element -- small static layers */
/**
 * The set of the page transitions: `behind` holds the next page's sky, under the current page; `before` holds what
 * passes in front of the lens. Providers.tsx animates them. Everything is hidden and still outside a transition.
 */
export function Passage() {
  return (
    <>
      <div className="behind">
        <div className="scene">
          <div className="sky" data-sky />
          <div className="star-field" />
          <div className="deep"><div className="disc" /><div className="shore" /><div className="shore" /><div className="shore" /></div>
          <div className="sea" />
          <div className="fade" />
        </div>
      </div>
      <div className="before">
        <div className="flare" />
        <img src="/scenes/near-low.webp" alt="" className="frond frond-low" loading="lazy" />
        <img src="/scenes/near-left.webp" alt="" className="frond" loading="lazy" />
        <div className="mirror"><img src="/scenes/near-left.webp" alt="" className="frond" loading="lazy" /></div>
        {[0, 1].map((i) => <div key={i} className="trail" style={{ top: `${58 + i * 13}%` }} />)}
        {[0, 1, 2].map((i) => (
          <svg key={i} className="lamp" viewBox="0 0 34 112" aria-hidden>
            <defs><radialGradient id={`lamp-${i}`}><stop stopColor="#fff2d6" /><stop offset=".22" stopColor="#ffcf8f" stopOpacity=".7" /><stop offset="1" stopColor="#ff8a3d" stopOpacity="0" /></radialGradient></defs>
            <path d="M8 112V8Q8 4 12 4H21" fill="none" stroke="#0d0420" strokeWidth="1.5" />
            <circle cx="21" cy="5.4" r="13" fill={`url(#lamp-${i})`} />
          </svg>
        ))}
        {["#d8688f", "#ff9b6a", "#ffe0a0"].map((c) => <div key={c} className="wave" style={{ background: `radial-gradient(closest-side, ${c} 62%, color-mix(in srgb, ${c} 60%, transparent) 82%, transparent)` }} />)}
        <div className="poster"><img alt="" /><div className="mission-shade absolute inset-0" /></div>
        <p className="wait"><span className="wide block text-[clamp(1.6rem,4vw,3rem)]" data-place /><span className="mt-1 block text-lg tabular-nums" data-hour /></p>
      </div>
    </>
  );
}
