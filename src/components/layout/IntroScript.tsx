"use client";

/**
 * Decides, before first paint, whether the intro plays. Without JS or with reduced motion it never does.
 * The browser runs it from the server's HTML only. When React renders the layout again on the client
 * (changing language, for instance), the type turns it into inert data, which React accepts.
 */
const code = `try{if(/^\\/(fr|en)\\/?$/.test(location.pathname)&&!localStorage.getItem("edemdev:intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&scrollY<10)document.documentElement.dataset.intro="play"}catch(e){}`;

export function IntroScript() {
  return <script type={typeof window === "undefined" ? "text/javascript" : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: code }} />;
}
