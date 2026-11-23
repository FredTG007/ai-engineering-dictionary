"use client";

import { useEffect, useState } from "react";
import { termBodyUrl, type TermBody } from "@/lib/content/termBodies";

export type TermBodyState = { kind: "ready"; html: string } | { kind: "loading" } | { kind: "failed" };

/** The term's definition HTML: inline if the page carried it, otherwise fetched once from its JSON file. */
export function useTermBody(slug: string, inlineHtml: string): TermBodyState {
  const [state, setState] = useState<TermBodyState>(inlineHtml ? { kind: "ready", html: inlineHtml } : { kind: "loading" });

  useEffect(() => {
    if (inlineHtml) return;
    let cancelled = false;
    fetch(termBodyUrl(slug))
      .then((response) => (response.ok ? (response.json() as Promise<TermBody>) : Promise.reject(new Error(String(response.status)))))
      .then((body) => !cancelled && setState({ kind: "ready", html: body.definitionHtml }))
      .catch(() => !cancelled && setState({ kind: "failed" }));
    return () => {
      cancelled = true;
    };
  }, [slug, inlineHtml]);

  return state;
}
