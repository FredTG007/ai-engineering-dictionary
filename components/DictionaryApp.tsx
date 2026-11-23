"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import { useFullTextSearch } from "@/hooks/useFullTextSearch";
import { useLearnedTerms } from "@/hooks/useLearnedTerms";
import { usePalette } from "@/hooks/usePalette";
import { useTermSelection } from "@/hooks/useTermSelection";
import { useUiSound } from "@/hooks/useUiSound";
import { useVisitedTerms } from "@/hooks/useVisitedTerms";
import { useView } from "@/hooks/useView";
import { useVisibleViewport } from "@/hooks/useVisibleViewport";
import { audioUrl } from "@/lib/audio/audioManifest";
import { layoutMode, type SheetState } from "@/lib/layout/chromeLayout";
import { parseLearnedSlugs, progressByTrack } from "@/lib/progress/trackProgress";
import type { ProgressSnapshot } from "@/lib/progress/progressSnapshot";
import { SITE_NAME, termPageTitle } from "@/lib/seo/siteMeta";
import type { SiteData } from "@/lib/siteData";
import { Footer } from "./chrome/Footer";
import { Header } from "./chrome/Header";
import { PaletteSwitcher } from "./chrome/PaletteSwitcher";
import { SkipLink } from "./chrome/SkipLink";
import { SoundToggle } from "./chrome/SoundToggle";
import { ViewToggle } from "./chrome/ViewToggle";
import { SubwayMapView } from "./map/SubwayMapView";
import { Subway3dView } from "./map3d/Subway3dView";
import { MissingTermNotice } from "./panel/MissingTermNotice";
import { TermPanel } from "./panel/TermPanel";
import { WelcomeCard } from "./panel/WelcomeCard";
import { ClearProgressControl } from "./progress/ClearProgressControl";
import { SearchBox } from "./search/SearchBox";
import { StudyView } from "./study/StudyView";
import { LinesCard } from "./tracks/LinesCard";
import { TrackProgressList } from "./tracks/TrackProgressList";

export const MAIN_ID = "main";

interface DictionaryAppProps extends SiteData {
  /** The term a static term page was built for; its panel is in the HTML before any script runs. */
  initialSlug?: string | null;
}

export function DictionaryApp({ terms, tracks, map, audioSlugs, initialSlug = null }: DictionaryAppProps) {
  const termsBySlug = useMemo(() => new Map(terms.map((term) => [term.slug, term])), [terms]);
  const tracksById = useMemo(() => new Map(tracks.map((track) => [track.id, track])), [tracks]);
  const orderedSlugs = useMemo(() => terms.map((term) => term.slug), [terms]);
  const narrated = useMemo(() => new Set(audioSlugs), [audioSlugs]);
  const links = useMemo(() => new Map(terms.map((term) => [term.slug, { outgoing: term.outgoingSlugs, incoming: term.incomingSlugs }])), [terms]);
  const { search, loadFullText } = useFullTextSearch(terms);
  const isKnownSlug = useCallback((slug: string) => termsBySlug.has(slug), [termsBySlug]);
  const titleOf = useCallback((slug: string) => termsBySlug.get(slug)?.title ?? slug, [termsBySlug]);
  const colourOf = useCallback((trackId: string) => tracksById.get(trackId)?.colour ?? "currentColor", [tracksById]);

  const { selectedSlug, missingSlug, selectTerm, dismissMissing } = useTermSelection(isKnownSlug, initialSlug);
  const { view, mapView, setView } = useView();
  const { palette, setPaletteId } = usePalette();
  const { muted, toggleMuted, play } = useUiSound();
  const { learned, toggleLearned, clearLearned, restoreLearned } = useLearnedTerms(isKnownSlug);
  const { visited, markVisited } = useVisitedTerms(isKnownSlug);
  const [focusedTrackId, setFocusedTrackId] = useState<string | null>(null);
  const [resetEpoch, setResetEpoch] = useState(0);
  const [searchEpoch, setSearchEpoch] = useState(0);
  /** On a phone the panel is a bottom sheet: it peeks so the map stays usable, and expands for reading. */
  const [sheet, setSheet] = useState<SheetState>("peek");
  const [linesOpen, setLinesOpen] = useState(false);

  /** On a phone the unfolded "Lines" list and an expanded sheet want the same part of the screen, so each makes way for the other. */
  const toggleLines = useCallback(() => {
    setLinesOpen((open) => !open);
    setSheet("peek");
  }, []);
  const changeSheet = useCallback((next: SheetState) => {
    setSheet(next);
    if (next === "expanded" && panelIsSheet()) setLinesOpen(false);
  }, []);
  const [threeDimensionsFailed, setThreeDimensionsFailed] = useState(false);
  const reportFallback = useCallback(() => setThreeDimensionsFailed(true), []);
  const canSwitchMap = !threeDimensionsFailed;
  const progress = useMemo(() => progressByTrack(tracks, learned), [tracks, learned]);
  const progressById = useMemo(() => new Map(progress.map((entry) => [entry.trackId, entry])), [progress]);

  const returnFocus = useRef<Element | null>(null);
  const selectWithSound = useCallback(
    (slug: string) => {
      const trigger = document.activeElement;
      if (trigger && trigger !== document.body && !trigger.closest(".panel")) returnFocus.current = trigger;
      play("select");
      selectTerm(slug);
    },
    [play, selectTerm],
  );

  const openOnMap = useCallback(
    (slug: string) => {
      setView(mapView);
      selectWithSound(slug);
    },
    [setView, mapView, selectWithSound],
  );

  const hoverWithSound = useCallback((slug: string | null) => slug && play("hover"), [play]);
  const closeTerm = useCallback(() => {
    selectTerm(null);
    setSheet("peek");
    const trigger = returnFocus.current;
    requestAnimationFrame(() => {
      const target = trigger?.isConnected ? trigger : document.querySelector(".search__input");
      if (target instanceof HTMLElement || target instanceof SVGElement) target.focus({ preventScroll: true });
    });
  }, [selectTerm]);

  const resetView = useCallback(() => {
    selectTerm(null);
    setFocusedTrackId(null);
    setSheet("peek");
    setSearchEpoch((epoch) => epoch + 1);
    setResetEpoch((epoch) => epoch + 1);
  }, [selectTerm]);

  const restoreProgress = useCallback(
    (snapshot: ProgressSnapshot) => restoreLearned(new Set(parseLearnedSlugs(snapshot.learnedJson, isKnownSlug))),
    [restoreLearned, isKnownSlug],
  );

  /** Opening a term by any route (a star, search, a link, a tour stop, the address bar) counts as a visit; only "Mark as learned" counts as learning. */
  useEffect(() => {
    if (selectedSlug) markVisited(selectedSlug);
  }, [selectedSlug, markVisited]);

  /** The tab title follows the open term, so history and bookmarks name it. */
  useEffect(() => {
    document.title = selectedSlug ? termPageTitle(titleOf(selectedSlug)) : SITE_NAME;
  }, [selectedSlug, titleOf]);

  useEscapeKey(closeTerm, selectedSlug !== null);
  useVisibleViewport();

  const selectedTerm = selectedSlug ? termsBySlug.get(selectedSlug) : undefined;
  const progressActions = <ClearProgressControl learnedCount={learned.size} onCleared={clearLearned} onRestored={restoreProgress} />;
  const linesList = (
    <TrackProgressList
      tracks={tracks}
      progress={progress}
      focusedTrackId={focusedTrackId}
      onFocusTrack={setFocusedTrackId}
      onContinue={selectWithSound}
    />
  );

  const header = (
    <Header>
      <SearchBox key={searchEpoch} search={search} onSelect={openOnMap} onActivate={loadFullText} />
      <ViewToggle view={view} mapView={mapView} canSwitchMap={canSwitchMap} onChange={setView} />
      <PaletteSwitcher activeId={palette.id} onChange={setPaletteId} />
      <SoundToggle muted={muted} onToggle={toggleMuted} />
    </Header>
  );

  if (view === "study") {
    return (
      <div className="app" data-view="study">
        <SkipLink />
        {header}
        <main id={MAIN_ID} tabIndex={-1} className="study-main">
          <StudyView terms={terms} tracks={tracks} onOpenTerm={openOnMap} />
        </main>
      </div>
    );
  }

  const mapProps = {
    map,
    startSlug: orderedSlugs[0],
    colourOf,
    selectedSlug,
    learned,
    focusedTrackId,
    sheet,
    resetEpoch,
    onSelect: selectWithSound,
    onHover: hoverWithSound,
    onResetView: resetView,
  };

  const linesCard = selectedTerm ? (
    <LinesCard learnedCount={learned.size} total={terms.length} open={linesOpen} onToggle={toggleLines} progressActions={progressActions}>
      {linesList}
    </LinesCard>
  ) : null;

  return (
    <div className="app" data-view={view} data-panel-open={Boolean(selectedTerm)} data-sheet={sheet}>
      <SkipLink />
      {header}
      <main id={MAIN_ID} tabIndex={-1} className="app__main" aria-label={selectedTerm ? `${selectedTerm.title} and the map` : "Dictionary map"}>
        {selectedTerm ? (
          <TermPanel
            key={selectedTerm.slug}
            term={selectedTerm}
            tracks={selectedTerm.trackIds.flatMap((id) => tracksById.get(id) ?? [])}
            progressOf={(trackId) => progressById.get(trackId)}
            orderedSlugs={orderedSlugs}
            learned={learned.has(selectedTerm.slug)}
            audioSrc={narrated.has(selectedTerm.slug) ? audioUrl(selectedTerm.slug) : null}
            titleOf={titleOf}
            sheet={sheet}
            onSheetChange={changeSheet}
            onToggleLearned={() => toggleLearned(selectedTerm.slug)}
            onSelect={selectWithSound}
            onClose={closeTerm}
            onExpand={() => play("open")}
          />
        ) : (
          <WelcomeCard
            termCount={terms.length}
            trackCount={tracks.length}
            learnedCount={learned.size}
            firstSlug={orderedSlugs[0]}
            firstTitle={titleOf(orderedSlugs[0])}
            onStart={selectWithSound}
            sheet={sheet}
            onSheetChange={changeSheet}
            lines={linesList}
            progressActions={progressActions}
            notice={missingSlug ? <MissingTermNotice slug={missingSlug} search={search} onSelect={openOnMap} onDismiss={dismissMissing} /> : null}
            footer={<Footer mapView={mapView} canSwitchMap={canSwitchMap} onChangeView={setView} />}
          />
        )}
        {view === "3d" ? (
          <Subway3dView
            {...mapProps}
            tracks={tracks}
            curriculum={orderedSlugs}
            links={links}
            narratedSlugs={narrated}
            visited={visited}
            muted={muted}
            onToggleMuted={toggleMuted}
            onTourStop={selectTerm}
            paletteId={palette.id}
            linesCard={linesCard}
            onFallback={reportFallback}
          />
        ) : (
          <>
            <SubwayMapView {...mapProps} />
            {linesCard}
          </>
        )}
      </main>
    </div>
  );
}

function panelIsSheet(): boolean {
  return layoutMode({ width: window.innerWidth, height: window.innerHeight }) === "sheet";
}
