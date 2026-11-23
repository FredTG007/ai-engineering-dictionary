import { usePopover } from "@/hooks/usePopover";
import type { TourOption, TourState } from "@/lib/map3d/tour";
import { currentStop } from "@/lib/map3d/tour";

interface TourBarProps {
  options: TourOption[];
  tour: TourState | null;
  titleOf: (slug: string) => string;
  /** The site's sound setting, which narration follows. */
  muted: boolean;
  onToggleMuted: () => void;
  onStart: (option: TourOption) => void;
  onPlay: () => void;
  onPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onExit: () => void;
}

/** Picks a fly-through tour, and while one runs shows where it is and the controls to pause, skip and leave it. */
export function TourBar({ options, tour, titleOf, muted, onToggleMuted, onStart, onPlay, onPause, onNext, onPrev, onExit }: TourBarProps) {
  if (!tour) return <TourPicker options={options} onStart={onStart} />;

  const name = options.find((option) => option.id === tour.tourId)?.name ?? "Tour";
  const last = tour.index === tour.stops.length - 1;
  return (
    <div className="tour-bar tour-bar--touring" role="group" aria-label={`${name} tour`}>
      <p className="tour-bar__status" aria-live="polite">
        <span className="tour-bar__name">{name}</span>
        <span className="tour-bar__place">
          {tour.index + 1} / {tour.stops.length}
        </span>
        <span className="tour-bar__stop">{tour.finished ? "End of the tour" : titleOf(currentStop(tour))}</span>
      </p>
      <div className="tour-bar__controls">
        <button type="button" className="ink-button" onClick={onPrev} disabled={tour.index === 0} aria-label="Previous stop" title="Previous stop">
          ‹
        </button>
        {tour.playing ? (
          <button type="button" className="ink-button" onClick={onPause} aria-label="Pause the tour" title="Pause">
            ❙❙
          </button>
        ) : (
          <button type="button" className="ink-button" onClick={onPlay} aria-label={tour.finished ? "Play the tour again" : "Play the tour"} title={tour.finished ? "Play again" : "Play"}>
            {tour.finished ? "↺" : "▶︎"}
          </button>
        )}
        <button type="button" className="ink-button" onClick={onNext} disabled={last} aria-label="Next stop" title="Next stop">
          ›
        </button>
        <button
          type="button"
          className="ink-button"
          aria-pressed={!muted}
          onClick={onToggleMuted}
          aria-label={muted ? "Turn sounds on to hear narration" : "Mute sounds and narration"}
          title={muted ? "Narration is off: sounds are muted" : "Narration is on"}
        >
          {muted ? "🔇" : "🔊"}
        </button>
        <button type="button" className="ink-button" onClick={onExit} aria-label="Leave the tour" title="Leave the tour">
          ×
        </button>
      </div>
    </div>
  );
}

function TourPicker({ options, onStart }: Pick<TourBarProps, "options" | "onStart">) {
  const { open, close, toggle, container, trigger, menuId, onKeyDown } = usePopover();
  const start = (option: TourOption) => {
    close();
    onStart(option);
  };

  return (
    <div className="tour-bar" ref={container} onKeyDown={onKeyDown}>
      <button ref={trigger} type="button" className="tour-bar__start" aria-expanded={open} aria-controls={menuId} onClick={toggle}>
        Take a tour <span aria-hidden="true">{open ? "▾" : "▸"}</span>
      </button>
      {open && (
        <div id={menuId} className="tour-bar__menu" role="group" aria-label="Take a fly-through tour">
          <p className="tour-bar__menu-title">Fly-through tours</p>
          {options.map((option) => (
            <button key={option.id} type="button" className="tour-bar__option" onClick={() => start(option)}>
              <span className="tour-bar__swatch" style={{ background: option.colour ?? "var(--ink)" }} aria-hidden="true" />
              <span className="tour-bar__option-name">{option.name}</span>
              <span className="tour-bar__option-count">{option.slugs.length} terms</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
