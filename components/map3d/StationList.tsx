import type { MapStation } from "@/lib/map/types";

interface StationListProps {
  stations: MapStation[];
  selectedSlug: string | null;
  learned: ReadonlySet<string>;
  onSelect: (slug: string) => void;
}

/**
 * Every station as a button, for keyboards and screen readers, which cannot
 * reach inside the canvas. Off screen until one of its buttons has focus.
 */
export function StationList({ stations, selectedSlug, learned, onSelect }: StationListProps) {
  return (
    <nav className="station-list" aria-label="Stations">
      <ul className="station-list__items">
        {stations.map(({ slug, label }) => (
          <li key={slug}>
            <button type="button" className="chip" aria-pressed={slug === selectedSlug} onClick={() => onSelect(slug)}>
              {label}
              {learned.has(slug) ? " (learned)" : ""}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
