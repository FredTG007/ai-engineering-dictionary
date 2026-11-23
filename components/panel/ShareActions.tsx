"use client";

import { useEffect, useState } from "react";
import { shareOnXUrl, shareUrl } from "@/lib/routing/termUrl";

const COPIED_MS = 2000;

/** "Copy link" and "Share on X" for a term; both use the term's own page, which carries its card. */
export function ShareActions({ slug, title }: { slug: string; title: string }) {
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
  const [origin, setOrigin] = useState("");

  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => {
    if (copied === "idle") return;
    const timer = window.setTimeout(() => setCopied("idle"), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const link = shareUrl(origin, slug);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl(window.location.origin, slug));
      setCopied("copied");
    } catch {
      setCopied("failed");
    }
  };

  return (
    <div className="share-actions">
      <button type="button" className="share-actions__btn" onClick={copy}>
        {copied === "copied" ? "Link copied" : copied === "failed" ? "Couldn’t copy" : "Copy link"}
      </button>
      <a className="share-actions__btn" href={shareOnXUrl(title, link)} target="_blank" rel="noopener noreferrer">
        Share on X
      </a>
      <span className="visually-hidden" role="status">
        {copied === "copied" ? "Link copied to the clipboard" : ""}
      </span>
    </div>
  );
}
