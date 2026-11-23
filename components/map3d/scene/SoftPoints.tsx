import { useFrame } from "@react-three/fiber";
import { useContext, useEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, ShaderMaterial, UniformsLib, UniformsUtils, type PerspectiveCamera } from "three";
import { frameSeconds, glide } from "@/lib/map3d/motion";
import { ReducedMotion } from "./ReducedMotion";

const DEGREES = Math.PI / 180;

/** What a soft point is drawn from, one entry per point: its place, colour, diameter in world units and opacity at its centre. */
export interface SoftPointBuffers {
  position: Float32Array;
  colour: Float32Array;
  size: Float32Array;
  alpha: Float32Array;
}

export type Ease = (current: number, target: number) => number;

/** How quickly points fade and grow when what they show changes, in seconds. */
const RESPONSE_SECONDS = 0.22;

interface SoftPointsProps {
  count: number;
  /** Fills the buffers before each frame that is drawn. `ease` moves a value towards a target by this frame's share of the way (all the way with reduced motion). */
  paint: (buffers: SoftPointBuffers, ease: Ease) => void;
  /** A point is never drawn smaller than this many pixels across, so far-off ones do not vanish… */
  minPixels: number;
  /** …nor larger than this, which caps what a close-up costs to fill. */
  maxPixels: number;
  renderOrder?: number;
}

/**
 * Round points with soft edges, each with its own size, colour and opacity,
 * in one draw call. They are blended like watercolour rather than added like
 * light, so they show on pale paper as well as on the night palette, and they
 * fade into the haze with the rest of the scene. This is the scene's stand-in
 * for bloom: no extra render passes.
 */
export function SoftPoints({ count, paint, minPixels, maxPixels, renderOrder = 0 }: SoftPointsProps) {
  const buffers = useMemo<SoftPointBuffers>(
    () => ({ position: new Float32Array(count * 3), colour: new Float32Array(count * 3), size: new Float32Array(count), alpha: new Float32Array(count) }),
    [count],
  );
  const geometry = useMemo(() => createGeometry(buffers), [buffers]);
  const material = useMemo(createMaterial, []);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  const instant = useContext(ReducedMotion);

  useFrame(({ camera, size, viewport }, delta) => {
    const seconds = frameSeconds(delta);
    paint(buffers, instant ? (_, target) => target : (current, target) => glide(current, target, RESPONSE_SECONDS, seconds));
    for (const attribute of Object.values(geometry.attributes)) attribute.needsUpdate = true;
    const pixelsAtDistanceOne = (size.height * viewport.dpr) / (2 * Math.tan(((camera as PerspectiveCamera).fov * DEGREES) / 2));
    material.uniforms.pixelsAtDistanceOne.value = pixelsAtDistanceOne;
    material.uniforms.minPixels.value = minPixels * viewport.dpr;
    material.uniforms.maxPixels.value = maxPixels * viewport.dpr;
  });

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={renderOrder} />;
}

function createGeometry({ position, colour, size, alpha }: SoftPointBuffers): BufferGeometry {
  const geometry = new BufferGeometry();
  const attribute = (values: Float32Array, itemSize: number) => new BufferAttribute(values, itemSize).setUsage(DynamicDrawUsage);
  geometry.setAttribute("position", attribute(position, 3));
  geometry.setAttribute("colour", attribute(colour, 3));
  geometry.setAttribute("size", attribute(size, 1));
  geometry.setAttribute("alpha", attribute(alpha, 1));
  return geometry;
}

function createMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: UniformsUtils.merge([UniformsLib.fog, { pixelsAtDistanceOne: { value: 1 }, minPixels: { value: 1 }, maxPixels: { value: 64 } }]),
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    fog: true,
  });
}

const VERTEX_SHADER = /* glsl */ `
  uniform float pixelsAtDistanceOne;
  uniform float minPixels;
  uniform float maxPixels;
  attribute vec3 colour;
  attribute float size;
  attribute float alpha;
  varying vec3 vColour;
  varying float vAlpha;
  #include <fog_pars_vertex>

  void main() {
    vColour = colour;
    vAlpha = alpha;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(size * pixelsAtDistanceOne / -mvPosition.z, minPixels, maxPixels);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColour;
  varying float vAlpha;
  #include <fog_pars_fragment>

  void main() {
    float fromCentre = length(gl_PointCoord - 0.5) * 2.0;
    float soft = smoothstep(1.0, 0.0, fromCentre);
    gl_FragColor = vec4(vColour, vAlpha * soft * soft);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;
