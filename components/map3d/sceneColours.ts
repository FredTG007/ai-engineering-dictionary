/** The notebook colours the 3D scene borrows from the active palette. */
export interface SceneColours {
  page: string;
  pageRaised: string;
  ink: string;
  inkSoft: string;
  pencil: string;
}

/** The red pen that circles the selected station, the same on every palette. */
export const PEN_RED = "#c8402a";

/** Reads the active palette's colours from the CSS variables in `app/globals.css`. */
export function readSceneColours(): SceneColours {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string) => style.getPropertyValue(name).trim();
  return { page: read("--page"), pageRaised: read("--page-raised"), ink: read("--ink"), inkSoft: read("--ink-soft"), pencil: read("--pencil") };
}
