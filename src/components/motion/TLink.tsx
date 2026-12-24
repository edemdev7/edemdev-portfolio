"use client";
import Link from "next/link";
import type { ComponentProps } from "react";
import { useGo } from "./Providers";

/** next/link with the page transitions. `poster` is the picture of the mission it leads to: it grows from its
 * card (data-frame, inside data-mission) or slides in from the next page. New tabs, middle clicks and downloads stay native. */
export function TLink({ onClick, href, poster, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string; poster?: string }) {
  const go = useGo();
  return (
    <Link href={href} {...rest} onClick={(e) => {
      onClick?.(e);
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      go(href, poster, e.currentTarget.closest("[data-mission]")?.querySelector("[data-frame]"));
    }} />
  );
}
