"use client";

import { useEffect, useState } from "react";
import { readSceneColours, type SceneColours } from "./sceneColours";

/** The scene's colours, re-read whenever the reader switches palette. Client-only. */
export function useSceneColours(paletteId: string): SceneColours {
  const [colours, setColours] = useState(readSceneColours);
  useEffect(() => setColours(readSceneColours()), [paletteId]);
  return colours;
}
