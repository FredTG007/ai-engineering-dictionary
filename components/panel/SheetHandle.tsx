"use client";

import { useSheetDrag } from "@/hooks/useSheetDrag";
import type { SheetState } from "@/lib/layout/chromeLayout";

interface SheetHandleProps {
  sheet: SheetState;
  onChange: (sheet: SheetState) => void;
}

/** The grip along the top of the bottom sheet: drag it, or tap it, to expand the sheet for reading or fold it to a peek and see the map. Only shown where the panel is a sheet. */
export function SheetHandle({ sheet, onChange }: SheetHandleProps) {
  const handlers = useSheetDrag(sheet, onChange);
  const expanded = sheet === "expanded";
  return (
    <button type="button" className="sheet-handle" aria-expanded={expanded} aria-label={expanded ? "Fold the sheet to see the map" : "Expand the sheet to read"} {...handlers}>
      <span className="sheet-handle__grip" aria-hidden="true" />
    </button>
  );
}
