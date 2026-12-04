"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useCoarsePointer } from "@/hooks/useCoarsePointer";
import { useSemanticSearch } from "@/hooks/useSemanticSearch";
import { hybridHits, type ResultHit } from "@/lib/search/hybridSearch";
import type { TermSearch } from "@/lib/search/termSearch";
import { SearchStatus } from "./SearchStatus";
import { useSlashShortcut } from "./useSlashShortcut";

interface SearchBoxProps {
  search: TermSearch;
  onSelect: (slug: string) => void;
  /** Called on first focus, so the full definition text can be fetched for keyword search. */
  onActivate?: () => void;
}

export function SearchBox({ search, onSelect, onActivate }: SearchBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const { status, start, meaningSlugs } = useSemanticSearch(query);
  const hasQuery = query.trim() !== "";
  const hits = hasQuery ? hybridHits(search, query, meaningSlugs) : [];
  const listShown = hits.length > 0;
  useSlashShortcut(inputRef);
  /** The "/" shortcut is for keyboards; on a phone it only crowds a narrow field. */
  const placeholder = useCoarsePointer() ? "Search terms…" : "Search terms…  /";

  useEffect(() => setActiveIndex(0), [query, meaningSlugs]);

  const activate = () => {
    start();
    onActivate?.();
  };

  const choose = (hit: ResultHit) => {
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
    <div className="search" role="search">
      <input
        ref={inputRef}
        className="search__input"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        placeholder={placeholder}
        aria-label="Search terms"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={listShown}
        aria-controls={listShown ? listId : undefined}
        aria-activedescendant={listShown && hits[activeIndex] ? `hit-${hits[activeIndex].slug}` : undefined}
        value={query}
        onFocus={activate}
        onChange={(event) => {
          activate();
          setQuery(event.target.value);
        }}
        onKeyDown={handleKeyDown}
      />
      {hasQuery && (
        <div className="search__dropdown">
          {listShown ? (
            <ul id={listId} className="search__results" role="listbox" aria-label="Matching terms">
              {hits.map((hit, index) => (
                <li
                  key={hit.slug}
                  id={`hit-${hit.slug}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  className="search__hit"
                  onMouseEnter={() => setActiveIndex(index)}
                  // Keeps the caret in the field while the pointer is down; the tap or click that follows does the choosing.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(hit)}
                >
                  <span className="search__hit-title">
                    {hit.title}
                    {hit.foundBy === "meaning" && <span className="search__meaning-tag">by meaning</span>}
                  </span>
                  <span className="search__hit-description">{hit.description}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="search__empty" role="status">
              No terms match “{query}”.
            </p>
          )}
          <SearchStatus status={status} />
        </div>
      )}
    </div>
  );
}

function wrapIndex(index: number, length: number): number {
  return length === 0 ? 0 : (index + length) % length;
}
