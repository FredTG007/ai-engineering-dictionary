"use client";

import type { TermSearch } from "@/lib/search/termSearch";

interface MissingTermNoticeProps {
  slug: string;
  search: TermSearch;
  onSelect: (slug: string) => void;
  onDismiss: () => void;
}

/** Shown when a link names a term that doesn't exist, with the closest matches instead of a silent home page. */
export function MissingTermNotice({ slug, search, onSelect, onDismiss }: MissingTermNoticeProps) {
  const guesses = search
    .keywordSlugs(slug.replace(/-/g, " "), 3)
    .flatMap((guess) => search.hitFor(guess) ?? []);
  return (
    <section className="missing-term" role="alert" aria-labelledby="missing-term-title">
      <h2 id="missing-term-title" className="missing-term__title">
        No such term: “{slug}”
      </h2>
      <p className="missing-term__text">
        {guesses.length ? "Did you mean one of these? Or search above." : "Try the search box above."}
      </p>
      {guesses.length > 0 && (
        <ul className="missing-term__list">
          {guesses.map((hit) => (
            <li key={hit.slug}>
              <button type="button" className="chip" onClick={() => onSelect(hit.slug)}>
                {hit.title}
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="ink-button ink-button--label" onClick={onDismiss}>
        Dismiss
      </button>
    </section>
  );
}
