"use client";
import Link from "next/link";
import type { ComponentProps } from "react";
import { useGo } from "./Providers";

/** next/link with the horizon transition. New tabs, middle clicks and downloads stay native. */
export function TLink({ onClick, href, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const go = useGo();
  return (
    <Link href={href} {...rest} onClick={(e) => {
      onClick?.(e);
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      go(href);
    }} />
  );
}
