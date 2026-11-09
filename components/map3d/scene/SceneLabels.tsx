import { Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Vector3, type Camera, type Object3D, type PerspectiveCamera } from "three";
import { labelAnchor } from "@/lib/map/labelGeometry";
import type { Size } from "@/lib/map/viewport";
import { worldUnitsPerPixel } from "@/lib/map3d/cameraFraming";
import { declutterLabels, labelPixelSize, type LabelRequest, type PlacedLabel } from "@/lib/map3d/labelLayout";
import type { Vec3 } from "@/lib/map3d/types";
import { projectToScreen } from "./projection";
import type { SceneLabel } from "./sceneLabels";

/** Vendored in `public/fonts/` so labels never wait on a font CDN. */
const REGULAR_FONT = "/fonts/SourceSerif4-Regular.woff";
const SEMIBOLD_FONT = "/fonts/SourceSerif4-Semibold.woff";
/** A paper halo around the letters, like the 2D map's label stroke. */
const HALO_WIDTH = "14%";
const FADED_OPACITY = 0.3;
/** Labels are drawn last and ignore depth, so geometry never hides them. */
const LABEL_RENDER_ORDER = 10;

const ANCHOR_X = { start: "left", middle: "center", end: "right" } as const;
const ORIGIN = { x: 0, y: 0 };

interface SceneLabelsProps {
  labels: SceneLabel[];
  halo: string;
}

/**
 * Station labels and line names as text that always faces the reader. Before
 * each frame the labels are laid out in screen space: sized by distance, set
 * on their 2D side of the station, and left out when a more important label
 * already has the spot.
 */
export function SceneLabels({ labels, halo }: SceneLabelsProps) {
  const texts = useRef(new Map<string, Object3D>());
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => invalidate(), [labels, halo, invalidate]);
  useFrame(({ camera, size }) => layOut(labels, texts.current, camera as PerspectiveCamera, size));

  return labels.map((label) => (
    <Text
      key={label.id}
      ref={(text: Object3D | null) => {
        if (text) texts.current.set(label.id, text);
        else texts.current.delete(label.id);
      }}
      visible={false}
      font={label.emphasised ? SEMIBOLD_FONT : REGULAR_FONT}
      fontSize={1}
      color={label.colour}
      fillOpacity={label.faded ? FADED_OPACITY : 1}
      outlineColor={halo}
      outlineWidth={HALO_WIDTH}
      outlineOpacity={label.faded ? FADED_OPACITY : 1}
      anchorX={ANCHOR_X[labelAnchor(ORIGIN, label.side).textAnchor]}
      anchorY="middle"
      renderOrder={LABEL_RENDER_ORDER}
    >
      {label.text}
      <meshBasicMaterial depthTest={false} depthWrite={false} fog={false} transparent />
    </Text>
  ));
}

function layOut(labels: SceneLabel[], texts: Map<string, Object3D>, camera: PerspectiveCamera, size: Size): void {
  const requests = labels.flatMap((label) => labelRequest(label, camera, size) ?? []);
  const depths = new Map(requests.map((request) => [request.id, request.distance]));
  const placed = new Map(declutterLabels(requests).map((label) => [label.id, label]));
  for (const label of labels) {
    const text = texts.get(label.id);
    if (!text) continue;
    const spot = placed.get(label.id);
    text.visible = spot !== undefined;
    if (spot) pose(text, label.position, spot, worldUnitsPerPixel(depths.get(label.id) ?? 1, camera.fov, size.height), camera);
  }
}

function labelRequest(label: SceneLabel, camera: PerspectiveCamera, size: Size): LabelRequest | null {
  const spot = projectToScreen(label.position, camera, size);
  if (!spot) return null;
  return {
    id: label.id,
    text: label.text,
    side: label.side,
    station: spot.screen,
    fontPixels: labelPixelSize(spot.depth) * label.size,
    stationPixels: label.markerRadius / worldUnitsPerPixel(spot.depth, camera.fov, size.height),
    priority: label.priority,
    distance: spot.depth,
  };
}

const right = new Vector3();
const up = new Vector3();

/** Faces the text to the camera at its on-screen size, with its anchor offset in screen directions. */
function pose(text: Object3D, station: Vec3, { anchor, fontPixels }: PlacedLabel, unitsPerPixel: number, camera: Camera): void {
  right.set(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(anchor.x * unitsPerPixel);
  up.set(0, 1, 0).applyQuaternion(camera.quaternion).multiplyScalar(-anchor.y * unitsPerPixel);
  text.position.set(station.x, station.y, station.z).add(right).add(up);
  text.quaternion.copy(camera.quaternion);
  text.scale.setScalar(fontPixels * unitsPerPixel);
}
