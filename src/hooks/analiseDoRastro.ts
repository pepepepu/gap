import { clampTrim, FULL_TRIM, type Trim } from "../constants/clipe";
import {
  MAX_ANCHORS,
  MAX_TARGETS,
  type Detection,
  type TargetSetup,
  type TargetSize,
  type TraceAnchor,
  type TraceMap,
} from "../constants/rastro";
import {
  EXAMPLE_DURATION,
  EXAMPLE_FOCUS,
  EXAMPLE_MAP,
  EXAMPLE_PALETTE,
  EXAMPLE_URL,
} from "../render/rastro/exemplo";
import {
  analyzeVideo,
  createTargetReader,
  type TargetReader,
} from "../render/rastro/leitura";
import { useLacunaStore } from "../store/useLacunaStore";
import {
  selectHasChanges,
  selectMedia,
  useRastroStore,
  type TraceClip,
  type TraceMedia,
} from "../store/useRastroStore";
import {
  copyVideoFrame,
  isVideoFile,
  moveVideo,
  openPlayer,
  seekVideo,
  type ClipPlayer,
} from "../utils/clipe";
import { releaseCanvas } from "../utils/imagem";
import { createFilmstrip, drawFilmstrip } from "../utils/miniaturas";
import { extractPalette } from "../utils/paleta";

const OPEN_ERROR =
  "Este navegador não conseguiu abrir o vídeo. Tente um arquivo MP4 (H.264).";
const ANALYSIS_ERROR =
  "Não foi possível analisar este trecho. O rastro anterior foi mantido.";
const EMPTY_MAP: TraceMap = { step: 1, samples: [] };
const SAME_MOMENT = 0.1;

const { getState } = useRastroStore;

let controller: AbortController | null = null;
let targetReader: TargetReader | null = null;

export const cancelAnalysis = () => controller?.abort();

export const releaseTargetReader = () => {
  targetReader = null;
};

const runAnalysis = async (
  work: (signal: AbortSignal) => Promise<void>,
  errorNotice: string,
  onFailure?: () => void,
) => {
  if (!getState().startProcessing("analise")) return;
  const { setNotice } = useLacunaStore.getState();
  const current = new AbortController();
  controller = current;
  setNotice(null);
  try {
    await work(current.signal);
  } catch {
    onFailure?.();
    if (!current.signal.aborted) setNotice(errorNotice);
  } finally {
    if (controller === current) {
      controller = null;
      getState().finishProcessing("analise");
    }
  }
};

interface AnalysisRequest {
  trim: Trim;
  detection: Detection;
  targets: TargetSetup[];
}

const trackClipTargets = async (
  player: ClipPlayer,
  { trim, targets }: AnalysisRequest,
  signal: AbortSignal,
) => {
  if (targets.length === 0) return EMPTY_MAP;
  const reader = targetReader?.isFor(player, trim)
    ? targetReader
    : createTargetReader(player, trim);
  const map = await reader.track(targets, {
    signal,
    onProgress: getState().setProgress,
  });
  targetReader = reader;
  return map;
};

const markAsTracked = (targets: TargetSetup[]) =>
  targets.map((target) => ({ ...target, isTracked: true }));

const analyzeClip = async (
  player: ClipPlayer,
  request: AnalysisRequest,
  signal: AbortSignal,
) => {
  const { video, frame } = player;
  const { trim, detection, targets } = request;
  const isTarget = detection === "alvo";
  if (!isTarget) releaseTargetReader();
  const map = isTarget
    ? await trackClipTargets(player, request, signal)
    : await analyzeVideo(player, trim, detection, {
        signal,
        onProgress: getState().setProgress,
      });
  await seekVideo(video, trim.start, signal);
  copyVideoFrame(player, frame);
  signal.throwIfAborted();
  const mediaPalette = extractPalette(frame);
  return {
    detection,
    map,
    targets: isTarget ? markAsTracked(targets) : targets,
    mediaColor: mediaPalette[0] ?? null,
    mediaPalette,
  };
};

const createClip = (
  player: ClipPlayer,
  duration: number,
  trim: Trim,
): TraceClip => {
  const thumbnails = new AbortController();
  const filmstrip = createFilmstrip();
  drawFilmstrip(filmstrip, player, thumbnails.signal).catch(() => undefined);
  return {
    ...trim,
    player,
    duration,
    filmstrip,
    dispose: () => {
      thumbnails.abort();
      releaseCanvas(filmstrip);
      player.dispose();
    },
  };
};

const showExampleMap = () =>
  getState().setAnalysis({
    detection: "movimento",
    targets: getState().targets,
    map: EXAMPLE_MAP,
    mediaColor: EXAMPLE_PALETTE[0],
    mediaPalette: EXAMPLE_PALETTE,
  });

export const openExample = async (signal: AbortSignal) => {
  showExampleMap();
  try {
    const response = await fetch(EXAMPLE_URL, { signal });
    if (!response.ok) return;
    const { player, duration } = await openPlayer(
      await response.blob(),
      signal,
    );
    if (signal.aborted) {
      player.dispose();
      return;
    }
    const length = Math.min(duration, EXAMPLE_DURATION / 1000);
    getState().setExample({ player, start: 0, length, focus: EXAMPLE_FOCUS });
  } catch {
    return;
  }
};

export const loadTraceVideo = (file: File) =>
  runAnalysis(async (signal) => {
    if (!isVideoFile(file)) throw new Error("Arquivo sem vídeo");
    const { player, duration } = await openPlayer(file, signal);
    try {
      const trim = clampTrim(duration, FULL_TRIM);
      const { detection, setAnalysis } = getState();
      const analysis = await analyzeClip(
        player,
        { trim, detection, targets: [] },
        signal,
      );
      releaseTargetReader();
      setAnalysis(analysis, createClip(player, duration, trim));
    } catch (error) {
      player.dispose();
      throw error;
    }
  }, OPEN_ERROR);

const reanalyze = (
  media: TraceMedia,
  changes: Partial<AnalysisRequest>,
  viewTime?: number,
) =>
  runAnalysis(
    async (signal) => {
      const { detection, targets } = getState();
      const request = { trim: media, detection, targets, ...changes };
      const analysis = await analyzeClip(media.player, request, signal);
      if (viewTime !== undefined) {
        await seekVideo(media.player.video, viewTime, signal);
        signal.throwIfAborted();
      }
      const { start, length } = request.trim;
      const { clip, setAnalysis } = getState();
      setAnalysis(analysis, clip ? { ...clip, start, length } : undefined);
    },
    ANALYSIS_ERROR,
    () => {
      if (selectMedia(getState()) === media) {
        moveVideo(media.player.video, viewTime ?? media.start);
      }
    },
  );

const isInTrim = ({ start, length }: Trim, time: number) =>
  time >= start && time <= start + length;

const markAsChanged = (target: TargetSetup) => ({
  ...target,
  isTracked: false,
});

export const applyTraceTrim = async (trim: Trim) => {
  const state = getState();
  const { clip } = state;
  if (!clip) return;
  const targets = state.targets
    .map((target) => ({
      ...target,
      anchors: target.anchors.filter(({ time }) => isInTrim(trim, time)),
    }))
    .filter(({ anchors }) => anchors.length > 0);
  if (state.detection === "alvo" && selectHasChanges(state)) {
    const { start, length } = trim;
    state.setTargets(targets.map(markAsChanged), EMPTY_MAP);
    getState().setClip({ ...clip, start, length });
    return;
  }
  await reanalyze(clip, { trim, targets });
};

export const changeDetection = async (detection: Detection) => {
  const state = getState();
  const { processing, targets } = state;
  const media = selectMedia(state);
  if (processing !== null || detection === state.detection) return;
  if (detection === "alvo") {
    releaseTargetReader();
    state.setAnalysis({
      detection,
      targets: targets.map(markAsChanged),
      map: EMPTY_MAP,
      mediaColor: state.mediaColor,
      mediaPalette: state.mediaPalette,
    });
    return;
  }
  if (!state.clip && detection === "movimento") {
    releaseTargetReader();
    showExampleMap();
    return;
  }
  if (media) await reanalyze(media, { detection });
};

const addAnchor = (anchors: TraceAnchor[], anchor: TraceAnchor) => {
  const others = anchors.filter(
    ({ time }) => Math.abs(time - anchor.time) > SAME_MOMENT,
  );
  return [...others.slice(1 - MAX_ANCHORS), anchor].sort(
    (first, second) => first.time - second.time,
  );
};

const findFreeId = (targets: TargetSetup[]) => {
  for (let id = 1; id <= MAX_TARGETS; id += 1) {
    if (targets.every((target) => target.id !== id)) return id;
  }
  return null;
};

export const markTarget = (anchor: TraceAnchor) => {
  const { targets, selectedTarget, targetSize, setTargets } = getState();
  if (selectedTarget !== null) {
    setTargets(
      targets.map((target) =>
        target.id === selectedTarget
          ? markAsChanged({
              ...target,
              anchors: addAnchor(target.anchors, anchor),
            })
          : target,
      ),
    );
    return;
  }
  const id = findFreeId(targets);
  if (id === null) return;
  const created = { id, size: targetSize, anchors: [anchor], isTracked: false };
  setTargets(
    [...targets, created].sort((first, second) => first.id - second.id),
  );
};

export const changeTargetSize = (size: TargetSize) => {
  const { targets, selectedTarget, setTargets, setTargetSize } = getState();
  if (selectedTarget === null) {
    setTargetSize(size);
    return;
  }
  setTargets(
    targets.map((target) =>
      target.id === selectedTarget && target.size !== size
        ? markAsChanged({ ...target, size })
        : target,
    ),
  );
};

export const removeTarget = (id: number) => {
  const { targets, map, setTargets } = getState();
  setTargets(
    targets.filter((target) => target.id !== id),
    map && {
      ...map,
      samples: map.samples.map(({ time, targets: seen }) => ({
        time,
        targets: seen.filter((target) => target.id !== id),
      })),
    },
  );
};

export const clearTargets = () => getState().setTargets([], EMPTY_MAP);

export const trackMarkedTargets = async () => {
  const state = getState();
  const { targets, processing, detection, viewTime } = state;
  const media = selectMedia(state);
  if (processing !== null || detection !== "alvo" || targets.length === 0) {
    return;
  }
  if (media) await reanalyze(media, {}, media.start + viewTime);
};
