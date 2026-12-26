import {
  COVER_DURATION,
  PACE_DURATION,
  PLACEHOLDER_BLOCKS,
  type RetrospectiveScene,
} from "../../constants/retrospectiva";

const getFrameCount = ({ photos }: RetrospectiveScene) =>
  photos.length || PLACEHOLDER_BLOCKS.length;

const getCoverIndex = (scene: RetrospectiveScene) => {
  const index = scene.photos.findIndex(({ id }) => id === scene.coverId);
  return index >= 0 ? index : getFrameCount(scene) - 1;
};

export const getBurstDuration = (scene: RetrospectiveScene) =>
  getFrameCount(scene) * PACE_DURATION[scene.pace];

export const getCycleDuration = (scene: RetrospectiveScene) =>
  getBurstDuration(scene) + COVER_DURATION;

export const getFrameIndex = (scene: RetrospectiveScene, timestamp: number) => {
  const time = timestamp % getCycleDuration(scene);
  return time < getBurstDuration(scene)
    ? Math.floor(time / PACE_DURATION[scene.pace])
    : getCoverIndex(scene);
};
