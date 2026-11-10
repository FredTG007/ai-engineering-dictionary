import { Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useContext, useEffect, useRef } from "react";
import { Matrix4, Vector3, type Camera, type Object3D, type PerspectiveCamera } from "three";
import { controlsRowHeight, overlayInsets } from "@/components/map/overlayInsets";
import type { Box, LabelSide, Point } from "@/lib/map/types";
import type { Size } from "@/lib/map/viewport";
import { worldUnitsPerPixel } from "@/lib/map3d/cameraFraming";
import { declutterLabels, labelFloor, labelPixelSize, placeLabel, type LabelRequest, type PlacedLabel } from "@/lib/map3d/labelLayout";
import { frameSeconds, glide } from "@/lib/map3d/motion";
import type { Vec3 } from "@/lib/map3d/types";
import { projectToScreen } from "./projection";
import { ReducedMotion } from "./ReducedMotion";
import type { SceneLabel } from "./sceneLabels";
import type { LiveLayout } from "./useSpringLayout";

/** Vendored in `public/fonts/` so labels never wait on a font CDN. */
const REGULAR_FONT = "/fonts/SourceSerif4-Regular.woff";
const SEMIBOLD_FONT = "/fonts/SourceSerif4-Semibold.woff";
/** A paper halo around the letters, like the 2D map's label stroke. */
const HALO_WIDTH = "14%";
const FADED_OPACITY = 0.3;
/** Labels are drawn last and ignore depth, so geometry never hides them. */
const LABEL_RENDER_ORDER = 10;
/** How quickly a label fades in or out, and slides when it changes side, in seconds. */
const FADE_SECONDS = 0.1;
const SLIDE_SECONDS = 0.08;

/** The part of troika's text mesh the layout reads and writes. */
interface LabelText extends Object3D {
  fillOpacity: number;
  outlineOpacity: number;
  /** Set once the text has been shaped; bounds are [left, bottom, right, top] in ems at font size 1. */
  textRenderInfo?: { blockBounds: [number, number, number, number] } | null;
}

/** Where a label is between frames. */
interface LabelMotion {
  opacity: number;
  /** The side it is drawn on, or was last. */
  side: LabelSide | null;
  shown: boolean;
  /** Its centre, in pixels from its station. */
  offset: Point;
}

interface SceneLabelsProps {
  labels: SceneLabel[];
  /** Where each node is right now; a station's label follows its node. */
  layout: LiveLayout;
  halo: string;
  termOpen: boolean;
}

/**
 * Station labels and titles as text that always faces the reader. Before each
 * frame the labels are laid out in screen space: sized by distance, set on a
 * free side of their station, and left out when there is no room. Labels fade
 * in and out and slide to a new side instead of popping. The layout is the
 * costly part of a frame, so a frame in which nothing it depends on changed
 * (the sky drifting behind a still camera) skips it.
 */
export function SceneLabels({ labels, layout, halo, termOpen }: SceneLabelsProps) {
  const texts = useRef(new Map<string, LabelText>());
  const motions = useRef(new Map<string, LabelMotion>());
  const laidOut = useRef<LaidOut | null>(null);
  const moving = useRef(false);
  const invalidate = useThree((state) => state.invalidate);
  const instant = useContext(ReducedMotion);

  useEffect(() => invalidate(), [labels, halo, termOpen, invalidate]);
  useFrame(({ camera, size }, delta) => {
    const inputs: LaidOut = { labels, termOpen, size, revision: layout.revision, measured: measuredCount(texts.current), view: viewOf(camera) };
    if (!moving.current && laidOut.current && sameInputs(laidOut.current, inputs)) return;
    laidOut.current = inputs;
    const view: LabelView = { camera: camera as PerspectiveCamera, size, visible: uncoveredArea(size, termOpen), positionOf: (label) => (label.node ? layout.positionOf(label.node) : label.position) };
    moving.current = layOut(labels, texts.current, motions.current, view, instant ? 0 : frameSeconds(delta, moving.current));
    if (moving.current) invalidate();
  });

  return labels.map((label) => (
    <Text
      key={label.id}
      ref={(text: LabelText | null) => {
        if (text) texts.current.set(label.id, text);
        else texts.current.delete(label.id);
      }}
      visible={false}
      font={label.emphasised ? SEMIBOLD_FONT : REGULAR_FONT}
      fontSize={1}
      color={label.colour}
      outlineColor={halo}
      outlineWidth={HALO_WIDTH}
      anchorX="center"
      anchorY="middle"
      renderOrder={LABEL_RENDER_ORDER}
    >
      {label.text}
      <meshBasicMaterial depthTest={false} depthWrite={false} fog={false} transparent />
    </Text>
  ));
}

/** Everything a layout was computed from; while none of it changes, neither does the layout. */
interface LaidOut {
  labels: SceneLabel[];
  termOpen: boolean;
  size: Size;
  /** The node layout's revision. */
  revision: number;
  /** How many labels have been shaped, and so have a measured width. */
  measured: number;
  /** World to screen, as 16 numbers. */
  view: number[];
}

const worldToScreen = new Matrix4();

function viewOf(camera: Camera): number[] {
  return worldToScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).toArray();
}

function measuredCount(texts: Map<string, LabelText>): number {
  let measured = 0;
  for (const text of texts.values()) if (text.textRenderInfo) measured++;
  return measured;
}

function sameInputs(a: LaidOut, b: LaidOut): boolean {
  return a.labels === b.labels && a.termOpen === b.termOpen && a.size === b.size && a.revision === b.revision && a.measured === b.measured && a.view.every((value, index) => value === b.view[index]);
}

interface LabelView {
  camera: PerspectiveCamera;
  size: Size;
  /** The part of the canvas no panel covers. */
  visible: Box;
  /** Where a label's station is right now. */
  positionOf: (label: SceneLabel) => Vec3;
}

/** The canvas minus what the side panel or bottom sheet and, on a phone, the button row over the sheet cover. The header is left in: the map shows through around it. */
function uncoveredArea(size: Size, termOpen: boolean): Box {
  const insets = overlayInsets(size, termOpen);
  return { left: insets.left, top: 0, right: size.width - insets.right, bottom: size.height - insets.bottom - controlsRowHeight(size, termOpen) };
}

/** Lays out and poses every label for this frame; true while any is still fading or sliding. `seconds` of 0 means jump. */
function layOut(labels: SceneLabel[], texts: Map<string, LabelText>, motions: Map<string, LabelMotion>, { camera, size, visible, positionOf }: LabelView, seconds: number): boolean {
  const requests = new Map<string, LabelRequest>();
  for (const label of labels) {
    const request = labelRequest(label, positionOf(label), texts.get(label.id), motions.get(label.id), camera, size);
    if (request) requests.set(label.id, request);
  }
  const placed = new Map(declutterLabels([...requests.values()], visible).map((label) => [label.id, label]));

  let moving = false;
  for (const label of labels) {
    const text = texts.get(label.id);
    const request = requests.get(label.id);
    if (!text) continue;
    const motion = motions.get(label.id) ?? { opacity: 0, side: null, shown: false, offset: { x: 0, y: 0 } };
    motions.set(label.id, motion);
    const spot = placed.get(label.id);
    const resting = spot ?? (request ? placeLabel(request, motion.side ?? request.side) : null);
    const settled = advance(motion, spot, resting, request, label.faded ? FADED_OPACITY : 1, seconds);
    moving ||= !settled;
    text.visible = motion.opacity > 0 && request !== undefined;
    text.fillOpacity = motion.opacity;
    text.outlineOpacity = motion.opacity;
    if (text.visible && request && resting) pose(text, positionOf(label), motion.offset, resting.fontPixels, worldUnitsPerPixel(request.distance, camera.fov, size.height), camera);
  }
  return moving;
}

function labelRequest(label: SceneLabel, position: Vec3, text: LabelText | undefined, motion: LabelMotion | undefined, camera: PerspectiveCamera, size: Size): LabelRequest | null {
  const spot = projectToScreen(position, camera, size);
  if (!spot) return null;
  const bounds = text?.textRenderInfo?.blockBounds;
  return {
    id: label.id,
    text: label.text,
    side: label.side,
    station: spot.screen,
    fontPixels: labelPixelSize(spot.depth, labelFloor(label.priority, size.width)) * label.size,
    stationPixels: label.markerRadius / worldUnitsPerPixel(spot.depth, camera.fov, size.height),
    priority: label.priority,
    distance: spot.depth,
    widthEms: bounds ? bounds[2] - bounds[0] : undefined,
    shownSide: motion?.shown ? motion.side : null,
  };
}

/** Moves a label's opacity and offset towards where the layout wants them; true once it is there. */
function advance(motion: LabelMotion, spot: PlacedLabel | undefined, resting: PlacedLabel | null, request: LabelRequest | undefined, shownOpacity: number, seconds: number): boolean {
  const appearing = motion.opacity === 0;
  const targetOpacity = spot ? shownOpacity : 0;
  motion.shown = spot !== undefined;
  if (spot) motion.side = spot.side;
  motion.opacity = seconds === 0 ? targetOpacity : glide(motion.opacity, targetOpacity, FADE_SECONDS, seconds);
  if (!resting || !request) return motion.opacity === targetOpacity;
  const target = { x: (resting.box.left + resting.box.right) / 2 - request.station.x, y: (resting.box.top + resting.box.bottom) / 2 - request.station.y };
  const slide = appearing || seconds === 0 ? 0 : SLIDE_SECONDS;
  motion.offset.x = glide(motion.offset.x, target.x, slide, seconds);
  motion.offset.y = glide(motion.offset.y, target.y, slide, seconds);
  return motion.opacity === targetOpacity && motion.offset.x === target.x && motion.offset.y === target.y;
}

const right = new Vector3();
const up = new Vector3();

/** Faces the text to the camera at its on-screen size, its centre `offset` pixels from its station. */
function pose(text: Object3D, station: Vec3, offset: Point, fontPixels: number, unitsPerPixel: number, camera: Camera): void {
  right.set(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(offset.x * unitsPerPixel);
  up.set(0, 1, 0).applyQuaternion(camera.quaternion).multiplyScalar(-offset.y * unitsPerPixel);
  text.position.set(station.x, station.y, station.z).add(right).add(up);
  text.quaternion.copy(camera.quaternion);
  text.scale.setScalar(fontPixels * unitsPerPixel);
}
