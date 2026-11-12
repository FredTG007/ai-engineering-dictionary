import { PALETTES, findPalette, nextPalette, type Palette } from "@/lib/theme/palettes";

interface PaletteSwitcherProps {
  activeId: string;
  onChange: (id: string) => void;
}

/** One swatch per paper where there is room; on a compact screen a single button that steps to the next paper. The stylesheet shows one or the other. */
export function PaletteSwitcher({ activeId, onChange }: PaletteSwitcherProps) {
  const active = findPalette(activeId);
  const next = nextPalette(activeId);
  return (
    <>
      <div className="palette-switcher" role="radiogroup" aria-label="Paper">
        {PALETTES.map((palette) => (
          <button
            key={palette.id}
            type="button"
            role="radio"
            aria-checked={palette.id === activeId}
            aria-label={palette.name}
            title={palette.name}
            className="swatch"
            style={swatchStyle(palette)}
            onClick={() => onChange(palette.id)}
          />
        ))}
      </div>
      <button type="button" className="ink-button palette-cycle" aria-label={`Paper: ${active.name}. Switch to ${next.name}`} title={`Switch to ${next.name}`} onClick={() => onChange(next.id)}>
        <span className="swatch palette-cycle__swatch" style={swatchStyle(active)} aria-hidden="true" />
      </button>
    </>
  );
}

function swatchStyle({ swatch: [page, ink] }: Palette) {
  return { background: `linear-gradient(135deg, ${page} 55%, ${ink} 55%)` };
}
