import {
  createSignature,
  findSeedBox,
  learnTemplate,
  type FrameView,
  type TargetBox,
} from "./assinatura";
import { adjustBox, canLearn, findMatch, type Match } from "./busca";
import type { Shift } from "./camera";
import {
  createRegion,
  getPatchSize,
  type OpenFrame,
  type Region,
} from "./quadros";

export interface Sighting {
  box: TargetBox;
  confidence: number;
}

export interface SceneFrame {
  brightness: number;
  width: number;
  height: number;
}

export const MAX_GAP = 3;
export const MIN_CONFIDENCE = 0.5;

const RETURN_CONFIDENCE = 0.62;
const OBJECT_SIDE = 22;
const MIN_OBJECT_SIDE = 7;
const MAX_ZOOM = 2;
const SEED_SIDE = 28;
const SEED_VIEW = 2.8;
const SURROUND_VIEW = 3;
const VELOCITY_BLEND = 0.4;
const VELOCITY_DAMPING = 0.8;
const LOST_DAMPING = 0.6;
const FIRST_REACH = 0.04;
const MAX_REACH = 0.32;
const CHECK_REACH = 0.35;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const toLocal = (box: TargetBox, { x, y, scale }: Region): TargetBox => ({
  x: (box.x - x) * scale,
  y: (box.y - y) * scale,
  width: box.width * scale,
  height: box.height * scale,
});

const toSource = (box: TargetBox, { x, y, scale }: Region): TargetBox => ({
  x: box.x / scale + x,
  y: box.y / scale + y,
  width: box.width / scale,
  height: box.height / scale,
});

const createView = (
  pixels: Uint8Array,
  region: Region,
  brightness: number,
): FrameView => {
  const { columns, rows } = getPatchSize(region);
  return { pixels, width: columns, height: rows, brightness };
};

const getObjectScale = ({ width, height }: TargetBox) =>
  Math.min(MAX_ZOOM, OBJECT_SIDE / Math.max(width, height));

export interface Seed {
  view: FrameView;
  region: Region;
  box: TargetBox;
}

export const readSeed = (
  frame: OpenFrame,
  scene: SceneFrame,
  point: { x: number; y: number },
  windowSize: number,
): Seed => {
  const wide = createRegion(
    point,
    { width: windowSize * SEED_VIEW, height: windowSize * SEED_VIEW },
    Math.min(MAX_ZOOM, (SEED_SIDE * 2) / windowSize),
    scene,
  );
  const [widePixels] = frame.read([wide]);
  const wideView = createView(widePixels, wide, scene.brightness);
  const wideWindow = windowSize * wide.scale;
  const wideX = (point.x - wide.x) * wide.scale;
  const wideY = (point.y - wide.y) * wide.scale;
  const rough = toSource(findSeedBox(wideView, wideX, wideY, wideWindow), wide);

  const side = Math.max(rough.width, rough.height);
  const region = createRegion(
    rough,
    { width: side * SURROUND_VIEW, height: side * SURROUND_VIEW },
    getObjectScale(rough),
    scene,
  );
  const [pixels] = frame.read([region]);
  const view = createView(pixels, region, scene.brightness);
  const local = toLocal(rough, region);
  const refined = findSeedBox(
    view,
    local.x,
    local.y,
    Math.max(local.width, local.height) * 1.1,
  );
  const isConsistent =
    Math.abs(refined.x - local.x) <= local.width / 3 &&
    Math.abs(refined.y - local.y) <= local.height / 3 &&
    refined.width >= local.width * 0.6 &&
    refined.width <= local.width * 1.3 &&
    refined.height >= local.height * 0.6 &&
    refined.height <= local.height * 1.3;
  return {
    view,
    region,
    box: toSource(isConsistent ? refined : local, region),
  };
};

export interface Follower {
  sightings: Map<number, Sighting>;
  plan: (camera: Shift, scene: SceneFrame) => Region;
  find: (pixels: Uint8Array, frame: OpenFrame) => Sighting | null;
  settle: (index: number, sighting: Sighting | null) => void;
}

export const createFollower = (seed: Seed): Follower => {
  const signature = createSignature(seed.view, toLocal(seed.box, seed.region));
  const origin = seed.box;
  const sightings = new Map<number, Sighting>();
  let box = origin;
  let velocity = { x: 0, y: 0 };
  let misses = 0;
  let isFirst = true;
  let camera: Shift = { x: 0, y: 0 };
  let predicted = origin;
  let reach = 0;
  let region = seed.region;
  let scene: SceneFrame = { brightness: 1, width: 1, height: 1 };
  let learn: (() => void) | null = null;

  const search = (
    pixels: Uint8Array,
    from: Region,
    center: TargetBox,
    distance: number,
    isStrict: boolean,
  ) => {
    const view = createView(pixels, from, scene.brightness);
    const match = findMatch(
      view,
      signature,
      toLocal(center, from),
      distance * from.scale,
      isStrict,
    );
    return { view, match };
  };

  const confirm = (frame: OpenFrame, { box: local }: Match) => {
    const center = toSource(local, region);
    const side = Math.max(center.width, center.height);
    const extent = side * (SURROUND_VIEW + CHECK_REACH * 2);
    region = createRegion(
      center,
      { width: extent, height: extent },
      getObjectScale(center),
      scene,
    );
    const [pixels] = frame.read([region]);
    return search(pixels, region, center, side * CHECK_REACH, true);
  };

  return {
    sightings,
    plan: (shift, current) => {
      camera = isFirst ? { x: 0, y: 0 } : shift;
      scene = current;
      const longSide = Math.max(scene.width, scene.height);
      const size = Math.max(box.width, box.height);
      predicted = {
        ...box,
        x: clamp(
          box.x + camera.x + velocity.x * VELOCITY_DAMPING,
          0,
          scene.width - 1,
        ),
        y: clamp(
          box.y + camera.y + velocity.y * VELOCITY_DAMPING,
          0,
          scene.height - 1,
        ),
      };
      reach = Math.min(
        longSide * MAX_REACH,
        size * (0.8 + Math.min(misses, 24) * 0.6) +
          Math.hypot(velocity.x, velocity.y) +
          (sightings.size < 3 || misses > 0 ? longSide * FIRST_REACH : 0) +
          longSide * 0.008,
      );
      const scale = getObjectScale(box);
      const extent = {
        width: box.width * SURROUND_VIEW + reach * 2,
        height: box.height * SURROUND_VIEW + reach * 2,
      };
      region = createRegion(predicted, extent, scale, scene);
      const minScale = Math.min(scale, MIN_OBJECT_SIDE / size);
      if (region.scale < minScale) {
        reach = Math.max(size, (reach * region.scale) / minScale);
        region = createRegion(
          predicted,
          {
            width: box.width * SURROUND_VIEW + reach * 2,
            height: box.height * SURROUND_VIEW + reach * 2,
          },
          scale,
          scene,
        );
      }
      return region;
    },
    find: (pixels, frame) => {
      learn = null;
      const isLost = misses > MAX_GAP;
      let { view, match } = search(
        pixels,
        region,
        predicted,
        reach,
        misses > 0,
      );
      const needsCheck =
        match.confidence > 0 &&
        (misses > 0 || region.scale < getObjectScale(box) * 0.75);
      if (needsCheck) ({ view, match } = confirm(frame, match));
      const limit = isLost ? RETURN_CONFIDENCE : MIN_CONFIDENCE;
      if (match.confidence < limit) return null;

      const adjusted = adjustBox(match, {
        width: origin.width * region.scale,
        height: origin.height * region.scale,
      });
      if (canLearn(match)) {
        learn = () => learnTemplate(signature, view, adjusted);
      }
      return { box: toSource(adjusted, region), confidence: match.confidence };
    },
    settle: (index, sighting) => {
      if (sighting) {
        const moved = {
          x: sighting.box.x - box.x - camera.x,
          y: sighting.box.y - box.y - camera.y,
        };
        if (misses > MAX_GAP) velocity = { x: 0, y: 0 };
        else if (misses === 0 && !isFirst) {
          velocity = {
            x: velocity.x + (moved.x - velocity.x) * VELOCITY_BLEND,
            y: velocity.y + (moved.y - velocity.y) * VELOCITY_BLEND,
          };
        }
        box = sighting.box;
        misses = 0;
        sightings.set(index, sighting);
        learn?.();
      } else {
        misses += 1;
        box = { ...box, x: predicted.x, y: predicted.y };
        velocity = {
          x: velocity.x * LOST_DAMPING,
          y: velocity.y * LOST_DAMPING,
        };
      }
      isFirst = false;
    },
  };
};
