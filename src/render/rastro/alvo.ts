import {
  ANALYSIS_SIZE,
  type TraceMap,
  type TraceTarget,
} from "../../constants/rastro";
import { getAnalysisSize } from "./analise";
import { getBrightness, type TargetBox } from "./assinatura";
import type { Shift } from "./camera";
import { createSteadyCamera } from "./deslocamento";
import type { FrameStream, OpenFrame, Region } from "./quadros";
import {
  createFollower,
  readSeed,
  type Follower,
  type SceneFrame,
  type Seed,
  type Sighting,
} from "./seguidor";
import {
  alignToGrid,
  fillShortGaps,
  joinPaths,
  smoothPath,
  type Path,
} from "./trajeto";

export interface TargetRequest {
  id: number;
  windowShare: number;
  anchors: { time: number; x: number; y: number }[];
}

export interface SceneReading {
  camera: Shift[];
  brightness: number[];
  times: number[];
}

interface Anchor {
  seed: Seed;
  before: number;
  after: number;
}

interface Walk {
  id: number;
  follower: Follower;
  from: number;
  to: number;
}

interface Segment {
  from: number;
  to: number;
  forward: Walk | null;
  backward: Walk | null;
}

interface Track {
  id: number;
  path: Path;
  fixed: Set<number>;
  segments: Segment[];
}

const GRID_TOLERANCE = 2;
const MAX_CAMERA_SHIFT = 22;
const SHARED_DISTANCE = 0.45;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const createSceneReading = (): SceneReading => ({
  camera: [],
  brightness: [],
  times: [],
});

const createSceneReader = (
  { width, height }: FrameStream,
  reading: SceneReading,
) => {
  const size = getAnalysisSize(width, height, ANALYSIS_SIZE);
  const region: Region = {
    x: 0,
    y: 0,
    width,
    height,
    scale: size.width / width,
  };
  const ratio = { x: width / size.width, y: height / size.height };
  const estimate = createSteadyCamera(
    size.width,
    size.height,
    MAX_CAMERA_SHIFT,
  );
  return {
    region,
    add: (pixels: Uint8Array, time: number) => {
      const { x, y } = estimate(pixels);
      reading.camera.push({ x: x * ratio.x, y: y * ratio.y });
      reading.brightness.push(getBrightness(pixels));
      reading.times.push(time);
    },
  };
};

const readAnchors = async (
  stream: FrameStream,
  targets: TargetRequest[],
  sceneRegion: Region,
  onStep: () => void,
) => {
  const { width, height, count, step } = stream;
  const times = [
    ...new Set(
      targets.flatMap(({ anchors }) => anchors.map(({ time }) => time)),
    ),
  ].sort((first, second) => first - second);
  const seeds = new Map<string, Seed>();
  for (const time of times) {
    const frame = await stream.open(time, "exata");
    const [pixels] = frame.read([sceneRegion]);
    const scene = { width, height, brightness: getBrightness(pixels) };
    targets.forEach(({ id, anchors, windowShare }) =>
      anchors.forEach((anchor) => {
        if (anchor.time !== time) return;
        const point = { x: anchor.x * width, y: anchor.y * height };
        seeds.set(
          `${id}:${time}`,
          readSeed(frame, scene, point, windowShare * Math.max(width, height)),
        );
      }),
    );
    onStep();
  }

  return targets.map(({ id, anchors }): Track => {
    const path: Path = Array.from({ length: count }, () => null);
    const fixed = new Set<number>();
    const placed = [...anchors]
      .sort((first, second) => first.time - second.time)
      .flatMap(({ time }): Anchor[] => {
        const seed = seeds.get(`${id}:${time}`);
        if (!seed) return [];
        const nearest = clamp(Math.round(time / step), 0, count - 1);
        if (Math.abs(nearest * step - time) <= GRID_TOLERANCE) {
          path[nearest] = { box: seed.box, confidence: 1 };
          fixed.add(nearest);
          return [{ seed, before: nearest - 1, after: nearest + 1 }];
        }
        const before = Math.min(count - 1, Math.floor(time / step));
        return [{ seed, before, after: before + 1 }];
      });

    const segments: Segment[] = [];
    for (let index = 0; index <= placed.length; index += 1) {
      const previous = placed[index - 1];
      const next = placed[index];
      const from = previous ? previous.after : 0;
      const to = next ? next.before : count - 1;
      if (from > to) continue;
      const createWalk = (anchor?: Anchor): Walk | null =>
        anchor ? { id, follower: createFollower(anchor.seed), from, to } : null;
      segments.push({
        from,
        to,
        forward: createWalk(previous),
        backward: createWalk(next),
      });
    }
    return { id, path, fixed, segments };
  });
};

const isShared = (first: Sighting, second: Sighting) =>
  Math.hypot(first.box.x - second.box.x, first.box.y - second.box.y) <
  Math.min(
    Math.max(first.box.width, first.box.height),
    Math.max(second.box.width, second.box.height),
  ) *
    SHARED_DISTANCE;

const separate = (sightings: (Sighting | null)[]) =>
  sightings.map((sighting, index) =>
    sighting &&
    sightings.some(
      (other, position) =>
        other &&
        position !== index &&
        isShared(sighting, other) &&
        (other.confidence > sighting.confidence ||
          (other.confidence === sighting.confidence && position < index)),
    )
      ? null
      : sighting,
  );

const follow = (
  walks: Walk[],
  index: number,
  frame: OpenFrame,
  patches: Uint8Array[],
) => {
  const found = separate(
    walks.map(({ follower }, position) =>
      follower.find(patches[position], frame),
    ),
  );
  walks.forEach(({ follower }, position) =>
    follower.settle(index, found[position]),
  );
};

const toTarget = (
  id: number,
  { x, y, width, height }: TargetBox,
  frame: { width: number; height: number },
): TraceTarget => ({
  id,
  x: (x - width / 2) / frame.width,
  y: (y - height / 2) / frame.height,
  w: width / frame.width,
  h: height / frame.height,
  area: (width * height) / (frame.width * frame.height),
  score: 1,
});

export const trackTargets = async (
  stream: FrameStream,
  targets: TargetRequest[],
  reading = createSceneReading(),
  onProgress: (progress: number) => void = () => undefined,
): Promise<TraceMap> => {
  const { width, height, count, step } = stream;
  const isRead = reading.camera.length === count;
  if (!isRead) Object.assign(reading, createSceneReading());
  const sceneReader = createSceneReader(stream, reading);
  const seedCount = new Set(
    targets.flatMap(({ anchors }) => anchors.map(({ time }) => time)),
  ).size;
  const lastAnchor = Math.max(
    ...targets.flatMap(({ anchors }) => anchors.map(({ time }) => time)),
  );
  const total = seedCount + count + Math.ceil(lastAnchor / step);
  let done = 0;
  const advance = () => {
    done += 1;
    onProgress(Math.min(1, done / total));
  };

  const tracks = await readAnchors(
    stream,
    targets,
    sceneReader.region,
    advance,
  );
  const segments = tracks.flatMap((track) => track.segments);
  const pickWalks = (direction: "forward" | "backward", index: number) =>
    segments.flatMap((segment) => {
      const walk = segment[direction];
      return walk && index >= walk.from && index <= walk.to ? [walk] : [];
    });

  const visit = async (
    index: number,
    direction: "forward" | "backward",
    needsScene: boolean,
  ) => {
    const walks = pickWalks(direction, index);
    if (walks.length > 0 || needsScene) {
      const frame = await stream.open(
        index * step,
        direction === "forward" ? "sequencial" : "avulsa",
      );
      if (needsScene) {
        const [pixels] = frame.read([sceneReader.region]);
        sceneReader.add(pixels, frame.time);
      }
      const { camera, brightness } = reading;
      const other = index + (direction === "forward" ? -1 : 1);
      const shift = camera[other]
        ? {
            x: camera[index].x - camera[other].x,
            y: camera[index].y - camera[other].y,
          }
        : { x: 0, y: 0 };
      const scene: SceneFrame = {
        width,
        height,
        brightness: brightness[index],
      };
      const regions = walks.map(({ follower }) => follower.plan(shift, scene));
      if (regions.length > 0) {
        follow(walks, index, frame, frame.read(regions));
      }
    }
    advance();
  };

  for (let index = 0; index < count; index += 1) {
    await visit(index, "forward", !isRead);
  }
  for (let index = count - 1; index >= 0; index -= 1) {
    if (pickWalks("backward", index).length > 0) {
      await visit(index, "backward", false);
    }
  }

  const { camera, times } = reading;
  const paths = tracks.map(({ id, path, fixed, segments: parts }) => {
    parts.forEach(({ from, to, forward, backward }) =>
      joinPaths(
        path,
        forward?.follower.sightings ?? new Map<number, Sighting>(),
        backward?.follower.sightings ?? new Map<number, Sighting>(),
        from,
        to,
      ),
    );
    fillShortGaps(path, camera);
    return {
      id,
      boxes: alignToGrid(smoothPath(path, camera, fixed), times, step),
    };
  });
  onProgress(1);
  return {
    step,
    hasFixedOrder: true,
    samples: Array.from({ length: count }, (_, index) => ({
      time: index * step,
      targets: paths.flatMap(({ id, boxes }) => {
        const box = boxes[index];
        return box ? [toTarget(id, box, stream)] : [];
      }),
    })),
  };
};
