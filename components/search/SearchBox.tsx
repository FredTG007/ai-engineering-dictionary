"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { SearchHit, TermSearch } from "@/lib/search/termSearch";
import { useCoarsePointer } from "@/hooks/useCoarsePointer";
import { useSlashShortcut } from "./useSlashShortcut";

interface SearchBoxProps {
  search: TermSearch;
  onSelect: (slug: string) => void;
}

export function SearchBox({ search, onSelect }: SearchBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const hits = query.trim() ? search(query) : [];
  useSlashShortcut(inputRef);
  /** The "/" shortcut is for keyboards; on a phone it only crowds a narrow field. */
  const placeholder = useCoarsePointer() ? "Search terms…" : "Search terms…  /";

  useEffect(() => setActiveIndex(0), [query]);

  const choose = (hit: SearchHit) => {
    onSelect(hit.slug);
    setQuery("");
    inputRef.current?.blur();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => wrapIndex(index + (event.key === "ArrowDown" ? 1 : -1), hits.length));
    } else if (event.key === "Enter" && hits[activeIndex]) {
      choose(hits[activeIndex]);
    } else if (event.key === "Escape") {
      setQuery("");
      inputRef.current?.blur();
    }
  };

  return (
    <div className="search" role="combobox" aria-expanded={hits.length > 0} aria-haspopup="listbox">
      <input
        ref={inputRef}
        className="search__input"
        type="search"
        placeholder={placeholder}
        aria-label="Search terms"
        aria-controls="search-results"
        aria-activedescendant={hits[activeIndex] ? `hit-${hits[activeIndex].slug}` : undefined}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      {hits.length > 0 && (
        <ul id="search-results" className="search__results" role="listbox">
          {hits.map((hit, index) => (
            <li
              key={hit.slug}
              id={`hit-${hit.slug}`}
              role="option"
              aria-selected={index === activeIndex}
              className="search__hit"
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(event) => {
                event.preventDefault();
                choose(hit);
              }}
            >
              <span className="search__hit-title">{hit.title}</span>
              <span className="search__hit-description">{hit.description}</span>
            </li>
          ))}
        </ul>
      )}
      {query.trim() && hits.length === 0 && <p className="search__empty">No terms match “{query}”.</p>}
    </div>
  );
}

function wrapIndex(index: number, length: number): number {
  return length === 0 ? 0 : (index + length) % length;
}
