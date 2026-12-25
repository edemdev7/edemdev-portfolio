import { sectionOf } from "@/data/sections";
import type { Lens } from "./camera";

/**
 * What the current page change looks like. Kept outside React, because the page that arrives reads it while mounting to
 * start its own camera where the transition left it.
 *
 *   horizon  the camera crosses the horizon      road   it travels sideways, towards Story mode
 *   dawn     a wave of colour, towards Contact   slide  from one mission to the next
 *   open     a clicked poster grows into the header of its mission
 *   back     arrival only, moving backwards: the browser has already changed the page
 */
export type Kind = "horizon" | "road" | "dawn" | "slide" | "open" | "back";
let current: Kind | null = null;
export const setPassage = (kind: Kind | null) => { current = kind; };

/** Missions and articles both open from their picture. */
const isMission = (path: string) => /^\/[a-z]{2}\/projects\/[^/]+$/.test(path), isArticle = (path: string) => /^\/[a-z]{2}\/blog\/[^/]+$/.test(path);
export function kindOf(from: string, to: string, framed: boolean): Kind {
  if (framed && (isMission(to) || isArticle(to))) return "open";
  if ((isMission(from) && isMission(to)) || (isArticle(from) && isArticle(to))) return "slide";
  const id = sectionOf(to).id;
  return id === "experience" ? "road" : id === "contact" ? "dawn" : "horizon";
}

/** How far the camera has pushed in when the pages change hands. The sky behind (Passage.tsx) ends on the same value. */
export const PUSH = 1.34;
const start: Record<Kind, Partial<Lens>> = {
  // Far things settle back while near ones keep coming: the camera slows down on the other side.
  horizon: { z: -38, fov: PUSH }, dawn: { z: -38, fov: PUSH }, slide: { z: -38, fov: PUSH }, open: { z: -38, fov: PUSH },
  road: { x: -21, z: -10, fov: PUSH },
  back: { z: 26, y: 1 },
};
/** Camera pose of the page that arrives, or null when nothing is in progress. */
export const arrivalLens = () => (current ? start[current] : null);
