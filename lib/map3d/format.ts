/** The shapes the 3D view can draw the dictionary in. */
export const FORMATS = ["subway", "constellation", "spiral"] as const;
export type Format = (typeof FORMATS)[number];

/** The constellation reads best as a learning map (see STATUS.md); the others stay one click away. */
export const DEFAULT_FORMAT: Format = "constellation";
export const FORMAT_PARAM = "format";

export const FORMAT_NAMES: Record<Format, string> = { subway: "Subway", constellation: "Constellation", spiral: "Spiral" };

/** Pure: the format a `?format=` value asks for; anything unknown is the default. */
export function parseFormat(param: string | null): Format {
  return FORMATS.find((format) => format === param) ?? DEFAULT_FORMAT;
}

/** Pure: the `?format=` value for a format, or null for the default, which needs none. */
export function formatParam(format: Format): string | null {
  return format === DEFAULT_FORMAT ? null : format;
}
