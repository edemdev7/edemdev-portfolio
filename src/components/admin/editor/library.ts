"use client";
import { createContext, useContext, useSyncExternalStore } from "react";
import type { MediaItem } from "@/lib/blog/queries";

/** Images of this article, and those on their way, for the blocks inside the editor. */
export function createLibrary(first: MediaItem[]) {
  let known = new Map(first.map((m) => [m.id, m])), sending = new Map<string, { preview: string; share: number }>();
  const ears = new Set<() => void>(), tell = () => ears.forEach((f) => f());
  let list = first;
  return {
    listen: (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; },
    known: () => known, sending: () => sending, list: () => list,
    add(...items: MediaItem[]) { known = new Map(known); for (const m of items) known.set(m.id, m); list = [...known.values()]; tell(); },
    progress(key: string, value: { preview: string; share: number } | null) { sending = new Map(sending); if (value) sending.set(key, value); else sending.delete(key); tell(); },
  };
}
export type LibraryStore = ReturnType<typeof createLibrary>;
export const LibraryContext = createContext<LibraryStore | null>(null);
const empty = () => () => {};
const none = new Map<string, never>();
export function useMedia(id: string | null) { const l = useContext(LibraryContext); return useSyncExternalStore(l?.listen ?? empty, l?.known ?? (() => none as ReadonlyMap<string, MediaItem>), () => none as ReadonlyMap<string, MediaItem>).get(id ?? ""); }
export function useSending(key: string | null) { const l = useContext(LibraryContext); return useSyncExternalStore(l?.listen ?? empty, l?.sending ?? (() => none as ReadonlyMap<string, { preview: string; share: number }>), () => none as ReadonlyMap<string, { preview: string; share: number }>).get(key ?? ""); }
