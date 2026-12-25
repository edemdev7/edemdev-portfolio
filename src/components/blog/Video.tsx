"use client";
import { Play } from "lucide-react";
import { useState } from "react";
import { VIDEOS, type Provider } from "@/lib/blog/format";

/** Nothing is asked of YouTube, Vimeo or Dailymotion before the visitor presses play: no cookie, no waiting. */
export function Video({ provider, video, title, label }: { provider: Provider; video: string; title: string; label: string }) {
  const [on, setOn] = useState(false);
  if (on) return <iframe src={VIDEOS[provider].src(video)} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-popups allow-presentation" />;
  return <button type="button" onClick={() => setOn(true)}><span className="art-play"><Play size={30} fill="currentColor" aria-hidden /></span><span>{label}</span></button>;
}
