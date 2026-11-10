import { FORMATS, FORMAT_NAMES, type Format } from "@/lib/map3d/format";

interface FormatSwitchProps {
  format: Format;
  onChange: (format: Format) => void;
}

/** Chooses the shape the 3D view draws the dictionary in. */
export function FormatSwitch({ format, onChange }: FormatSwitchProps) {
  return (
    <div className="format-switch" role="group" aria-label="3D format">
      {FORMATS.map((option) => (
        <button key={option} type="button" className="format-switch__option" aria-pressed={option === format} onClick={() => onChange(option)}>
          {FORMAT_NAMES[option]}
        </button>
      ))}
    </div>
  );
}
