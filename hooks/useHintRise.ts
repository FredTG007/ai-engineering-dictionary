"use client";

import { useLayoutEffect, useState, type RefObject } from "react";
import { UNMEASURED_HINT_RISE, hintRise } from "@/lib/layout/chromeLayout";

const HINT_SELECTOR = ".move-hint";

/**
 * How far the move hint's top stands above the foot of the dock it sits in,
 * measured on the page and kept up to date as the dock or the hint change
 * size (a narrower window wraps the words, an open term adds the "Lines"
 * tab). Null while the hint is not showing. A hint hidden by the stylesheet
 * (behind an expanded sheet) keeps its last measurement, which is where it
 * comes back to.
 */
export function useHintRise(dock: RefObject<HTMLElement | null>, showing: boolean): number | null {
  const [rise, setRise] = useState<number | null>(UNMEASURED_HINT_RISE);

  useLayoutEffect(() => {
    const element = dock.current;
    if (!showing || !element) return;
    const measure = () => {
      const hint = element.querySelector(HINT_SELECTOR);
      const box = hint?.getBoundingClientRect();
      setRise(box && box.height > 0 ? Math.round(hintRise(box, element.getBoundingClientRect())) : null);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    const hint = element.querySelector(HINT_SELECTOR);
    if (hint) observer.observe(hint);
    return () => observer.disconnect();
  }, [dock, showing]);

  return showing ? rise : null;
}
