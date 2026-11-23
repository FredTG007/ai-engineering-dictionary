import { usePopover } from "@/hooks/usePopover";
import { DEFAULT_FORMAT, FORMATS, FORMAT_NAMES, type Format } from "@/lib/map3d/format";

interface FormatSwitchProps {
  format: Format;
  onChange: (format: Format) => void;
}

/**
 * Offers the other shapes the 3D view can draw the dictionary in. The
 * constellation is the map; the others sit behind one quiet button.
 */
export function FormatSwitch({ format, onChange }: FormatSwitchProps) {
  const { open, close, toggle, container, trigger, menuId, onKeyDown } = usePopover();
  const choose = (option: Format) => {
    onChange(option);
    close();
  };

  return (
    <div className="format-switch" ref={container} onKeyDown={onKeyDown}>
      <button ref={trigger} type="button" className="format-switch__toggle" aria-expanded={open} aria-controls={menuId} onClick={toggle}>
        {format === DEFAULT_FORMAT ? "More layouts" : `${FORMAT_NAMES[format]} layout`}
      </button>
      {open && (
        <div id={menuId} className="format-switch__menu" role="group" aria-label="3D layout">
          {FORMATS.map((option) => (
            <button key={option} type="button" className="format-switch__option" aria-pressed={option === format} onClick={() => choose(option)}>
              {FORMAT_NAMES[option]}
              {option === DEFAULT_FORMAT && <span className="format-switch__note"> · the map</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
