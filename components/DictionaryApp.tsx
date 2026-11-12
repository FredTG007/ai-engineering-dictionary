"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import { useLearnedTerms } from "@/hooks/useLearnedTerms";
import { usePalette } from "@/hooks/usePalette";
import { useTermSelection } from "@/hooks/useTermSelection";
import { useUiSound } from "@/hooks/useUiSound";
import { useVisitedTerms } from "@/hooks/useVisitedTerms";
import { useView } from "@/hooks/useView";
import { useVisibleViewport } from "@/hooks/useVisibleViewport";
import { audioUrl } from "@/lib/audio/audioManifest";
import { layoutMode, type SheetState } from "@/lib/layout/chromeLayout";
import { progressByTrack } from "@/lib/progress/trackProgress";
import { createTermSearch } from "@/lib/search/termSearch";
import type { SiteData } from "@/lib/siteData";
import { Footer } from "./chrome/Footer";
import { Header } from "./chrome/Header";
import { PaletteSwitcher } from "./chrome/PaletteSwitcher";
import { SoundToggle } from "./chrome/SoundToggle";
import { ViewToggle } from "./chrome/ViewToggle";
import { SubwayMapView } from "./map/SubwayMapView";
import { Subway3dView } from "./map3d/Subway3dView";
import { TermPanel } from "./panel/TermPanel";
import { WelcomeCard } from "./panel/WelcomeCard";
import { SearchBox } from "./search/SearchBox";
import { StudyView } from "./study/StudyView";
import { LinesCard } from "./tracks/LinesCard";
import { TrackProgressList } from "./tracks/TrackProgressList";

export function DictionaryApp({ terms, tracks, map, audioSlugs }: SiteData) {
  const termsBySlug = useMemo(() => new Map(terms.map((term) => [term.slug, term])), [terms]);
  const tracksById = useMemo(() => new Map(tracks.map((track) => [track.id, track])), [tracks]);
  const orderedSlugs = useMemo(() => terms.map((term) => term.slug), [terms]);
  const narrated = useMemo(() => new Set(audioSlugs), [audioSlugs]);
  const links = useMemo(() => new Map(terms.map((term) => [term.slug, { outgoing: term.outgoingSlugs, incoming: term.incomingSlugs }])), [terms]);
  const search = useMemo(() => createTermSearch(terms), [terms]);
  const isKnownSlug = useCallback((slug: string) => termsBySlug.has(slug), [termsBySlug]);
  const titleOf = useCallback((slug: string) => termsBySlug.get(slug)?.title ?? slug, [termsBySlug]);
  const colourOf = useCallback((trackId: string) => tracksById.get(trackId)?.colour ?? "currentColor", [tracksById]);

  const { selectedSlug, selectTerm } = useTermSelection(isKnownSlug);
  const { view, mapView, setView } = useView();
  const { palette, setPaletteId } = usePalette();
  const { muted, toggleMuted, play } = useUiSound();
  const { learned, toggleLearned } = useLearnedTerms(isKnownSlug);
  const { visited, markVisited } = useVisitedTerms(isKnownSlug);
  const [focusedTrackId, setFocusedTrackId] = useState<string | null>(null);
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

  const selectWithSound = useCallback(
    (slug: string) => {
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
  const closeTerm = useCallback(() => selectTerm(null), [selectTerm]);

  /** Opening a term by any route (a star, search, a link, a tour stop, the address bar) counts as a visit; only "Mark as learned" counts as learning. */
  useEffect(() => {
    if (selectedSlug) markVisited(selectedSlug);
  }, [selectedSlug, markVisited]);

  useEscapeKey(closeTerm, selectedSlug !== null);
  useVisibleViewport();

  const selectedTerm = selectedSlug ? termsBySlug.get(selectedSlug) : undefined;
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
      <SearchBox search={search} onSelect={openOnMap} />
      <ViewToggle view={view} mapView={mapView} canSwitchMap={canSwitchMap} onChange={setView} />
      <PaletteSwitcher activeId={palette.id} onChange={setPaletteId} />
      <SoundToggle muted={muted} onToggle={toggleMuted} />
    </Header>
  );

  if (view === "study") {
    return (
      <div className="app" data-view="study">
        {header}
        <StudyView terms={terms} tracks={tracks} onOpenTerm={openOnMap} />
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
    onSelect: selectWithSound,
    onHover: hoverWithSound,
  };

  const linesCard = selectedTerm ? (
    <LinesCard learnedCount={learned.size} total={terms.length} open={linesOpen} onToggle={toggleLines}>
      {linesList}
    </LinesCard>
  ) : null;

  return (
    <div className="app" data-view={view} data-panel-open={Boolean(selectedTerm)} data-sheet={sheet}>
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
      {header}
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
          footer={<Footer mapView={mapView} canSwitchMap={canSwitchMap} onChangeView={setView} />}
        />
      )}
    </div>
  );
}

function panelIsSheet(): boolean {
  return layoutMode({ width: window.innerWidth, height: window.innerHeight }) === "sheet";
}
