import { create } from "zustand";
import {
  DEFAULT_FRAMING,
  type BackgroundImage,
  type Framing,
  type Model,
  type RetrospectivePhoto,
  type RetrospectiveScene,
  type RetrospectiveSettings,
} from "../constants/retrospectiva";
import {
  clampCalendarMonth,
  getMaxCalendarMonth,
  getMonthDays,
  getMonthTexts,
} from "../constants/calendario";
import type { Trim } from "../constants/clipe";
import { getSeason, type Season } from "../constants/temporada";
import { getCoverIndex } from "../render/retrospectiva/tempo";
import { theme } from "../styles/theme";
import { getItemLimit } from "../utils/lote";
import { assignDays, changeDay, moveToMonth } from "../utils/diasDoCalendario";
import { releaseCanvas } from "../utils/imagem";

export type Processing = "importacao" | "fundo" | "trecho" | "video";

type NewPhoto = Omit<
  RetrospectivePhoto,
  "id" | "originalColor" | "framing" | "day" | "hasOwnDay"
>;

interface NewSample {
  source: HTMLCanvasElement;
  frames: HTMLCanvasElement[];
  trim: Trim;
  color: string;
  averageColor: string | null;
}

interface RetrospectivaState extends RetrospectiveScene {
  isMonthChosen: boolean;
  setModel: (model: Model) => void;
  setCalendarMonth: (month: number) => void;
  placePhotos: () => void;
  setPhotoDay: (id: number, day: number) => void;
  processing: Processing | null;
  scrub: { frame: HTMLCanvasElement } | null;
  setScrubFrame: (frame: HTMLCanvasElement | null) => void;
  focusId: number | null;
  focusRatio: number;
  setFocus: (focusId: number | null) => void;
  setFocusRatio: (focusRatio: number) => void;
  startProcessing: (processing: Processing) => boolean;
  finishProcessing: (processing: Processing) => void;
  reset: () => void;
  updateSettings: (settings: Partial<RetrospectiveSettings>) => void;
  shuffleSeed: () => void;
  addPhoto: (photo: NewPhoto) => void;
  setFraming: (id: number, framing: Framing) => void;
  replaceSample: (id: number, sample: NewSample) => void;
  setPhotoColor: (id: number, color: string) => void;
  removePhoto: (id: number) => void;
  clearPhotos: () => void;
  setCover: (coverId: number) => void;
  setBackground: (background: BackgroundImage | null) => void;
}

let lastPhotoId = 0;
let textSeason = getSeason();

const getSeasonTexts = ({ leftText, rightText }: Season) => ({
  leftText,
  rightText,
});

const renewSeasonTexts = (
  state: Pick<RetrospectiveSettings, "leftText" | "rightText">,
) => {
  const season = getSeason();
  const isUntouched =
    state.leftText === textSeason.leftText &&
    state.rightText === textSeason.rightText;
  if (season === textSeason || !isUntouched) return {};
  textSeason = season;
  return getSeasonTexts(season);
};

type SideTexts = Pick<RetrospectiveSettings, "leftText" | "rightText">;

const hasTexts = (state: SideTexts, { leftText, rightText }: SideTexts) =>
  state.leftText === leftText && state.rightText === rightText;

const isAutomaticText = (state: RetrospectiveSettings) =>
  hasTexts(
    state,
    state.model === "calendar"
      ? getMonthTexts(state.calendarMonth)
      : textSeason,
  );

const suggestTexts = (
  state: RetrospectiveSettings,
  model: Model,
  month: number,
) => {
  if (!isAutomaticText(state)) return {};
  return model === "calendar"
    ? getMonthTexts(month)
    : getSeasonTexts(textSeason);
};

const openMonth = (
  state: RetrospectiveScene & { isMonthChosen: boolean },
  model: Model,
) => {
  const calendarMonth = state.isMonthChosen
    ? clampCalendarMonth(state.calendarMonth)
    : getMaxCalendarMonth();
  return {
    model,
    calendarMonth,
    photos:
      calendarMonth === state.calendarMonth
        ? state.photos
        : moveToMonth(state.photos, calendarMonth),
    ...suggestTexts(state, model, calendarMonth),
  };
};

const releasePhotos = (
  photos: Pick<RetrospectivePhoto, "source" | "frames">[],
) =>
  photos.forEach(({ source, frames }) =>
    [source, ...(frames ?? [])].forEach(releaseCanvas),
  );

const releaseBackground = (background: BackgroundImage | null) => {
  if (background && background.photoId === null) {
    releaseCanvas(background.source);
  }
};

const keepBackground = (
  background: BackgroundImage | null,
  photos: RetrospectivePhoto[],
) => {
  const photoId = background?.photoId ?? null;
  return photoId === null || photos.some(({ id }) => id === photoId)
    ? background
    : null;
};

export const useRetrospectivaStore = create<RetrospectivaState>((set, get) => ({
  processing: null,
  scrub: null,
  setScrubFrame: (frame) => {
    if (frame || get().scrub) set({ scrub: frame && { frame } });
  },
  focusId: null,
  focusRatio: 3 / 4,
  setFocus: (focusId) => set({ focusId }),
  setFocusRatio: (focusRatio) => {
    if (Math.abs(get().focusRatio - focusRatio) > 0.0001) set({ focusRatio });
  },
  startProcessing: (processing) => {
    if (get().processing !== null) return false;
    set({ processing });
    return true;
  },
  finishProcessing: (processing) => {
    if (get().processing === processing) set({ processing: null });
  },
  reset: () => {
    const { photos, background } = get();
    set((state) => ({
      photos: [],
      coverId: null,
      background: null,
      processing: null,
      scrub: null,
      focusId: null,
      isMonthChosen: false,
      calendarMonth: getMaxCalendarMonth(),
      ...(state.model === "calendar"
        ? suggestTexts(state, state.model, getMaxCalendarMonth())
        : renewSeasonTexts(state)),
    }));
    releasePhotos(photos);
    releaseBackground(background);
  },
  model: "single",
  gapRatio: "retrato",
  gridSize: "9",
  choreography: "cascata",
  calendarMonth: getMaxCalendarMonth(),
  calendarRhythm: "cascata",
  isMonthChosen: false,
  photos: [],
  coverId: null,
  background: null,
  ...getSeasonTexts(textSeason),
  symbol: "{}",
  paperMode: "fixo",
  paperColor: theme.colors.background,
  veil: "claro",
  symbolMode: "fixo",
  symbolColor: null,
  font: "mono",
  duration: "15",
  pace: "medio",
  order: "sequencia",
  coverPause: "padrao",
  seed: 26,
  hasCaption: true,
  captionName: "",
  grain: 0,
  updateSettings: (settings) => {
    if (get().processing === null) set(settings);
  },
  setModel: (model) => {
    const state = get();
    if (state.processing === null) set(openMonth(state, model));
  },
  setCalendarMonth: (month) => {
    const state = get();
    const calendarMonth = clampCalendarMonth(month);
    if (state.processing !== null || calendarMonth === state.calendarMonth) {
      return;
    }
    set({
      calendarMonth,
      isMonthChosen: true,
      photos: moveToMonth(state.photos, calendarMonth),
      ...suggestTexts(state, state.model, calendarMonth),
    });
  },
  placePhotos: () =>
    set(({ photos, calendarMonth }) => ({
      photos: assignDays(photos, calendarMonth),
    })),
  setPhotoDay: (id, day) => {
    const { photos, processing, calendarMonth } = get();
    const isInMonth = day >= 1 && day <= getMonthDays(calendarMonth);
    if (processing !== null || !isInMonth) return;
    set({ photos: changeDay(photos, id, day) });
  },
  shuffleSeed: () => {
    if (get().processing !== null) return;
    set({ seed: Math.floor(Math.random() * 1000000) });
  },
  addPhoto: (newPhoto) => {
    const state = get();
    if (
      state.processing !== "importacao" ||
      state.photos.length >= getItemLimit(state)
    ) {
      releasePhotos([newPhoto]);
      return;
    }
    lastPhotoId += 1;
    const photo = {
      ...newPhoto,
      id: lastPhotoId,
      originalColor: newPhoto.color,
      framing: DEFAULT_FRAMING,
      day: null,
      hasOwnDay: false,
    };
    set({ photos: [...state.photos, photo] });
  },
  setFraming: (id, framing) => {
    if (get().processing !== null) return;
    set((state) => ({
      photos: state.photos.map((photo) =>
        photo.id === id ? { ...photo, framing } : photo,
      ),
    }));
  },
  replaceSample: (id, { source, frames, trim, color, averageColor }) => {
    const { photos, processing } = get();
    const previous = photos.find((photo) => photo.id === id);
    if (processing !== "trecho" || !previous?.clip) {
      releasePhotos([{ source, frames }]);
      return;
    }
    const hasOwnColor = previous.color !== previous.originalColor;
    const updated = {
      ...previous,
      source,
      frames,
      clip: { ...previous.clip, ...trim },
      color: hasOwnColor ? previous.color : color,
      originalColor: color,
    };
    set(({ background }) => ({
      photos: photos.map((photo) => (photo.id === id ? updated : photo)),
      background:
        background?.photoId === id
          ? { ...background, source, color: averageColor ?? background.color }
          : background,
    }));
    releasePhotos([previous]);
  },
  setPhotoColor: (id, color) => {
    if (get().processing !== null) return;
    set((state) => ({
      photos: state.photos.map((photo) =>
        photo.id === id ? { ...photo, color } : photo,
      ),
    }));
  },
  removePhoto: (id) => {
    if (get().processing !== null) return;
    const removed = get().photos.filter((photo) => photo.id === id);
    set((state) => {
      const photos = assignDays(
        state.photos.filter((photo) => photo.id !== id),
        state.calendarMonth,
      );
      return {
        photos,
        coverId: state.coverId === id ? null : state.coverId,
        focusId: state.focusId === id ? null : state.focusId,
        background: keepBackground(state.background, photos),
      };
    });
    releasePhotos(removed);
  },
  clearPhotos: () => {
    const { photos, background, processing } = get();
    if (processing !== null || photos.length === 0) return;
    set({
      photos: [],
      coverId: null,
      focusId: null,
      background: keepBackground(background, []),
    });
    releasePhotos(photos);
  },
  setCover: (coverId) => {
    if (get().processing === null) set({ coverId });
  },
  setBackground: (background) => {
    const { background: previous, processing } = get();
    if (processing !== null && processing !== "fundo") return;
    if (previous === background) return;
    set({ background });
    releaseBackground(previous);
  },
}));

export const selectScene = (state: RetrospectivaState): RetrospectiveScene => ({
  model: state.model,
  gapRatio: state.gapRatio,
  gridSize: state.gridSize,
  choreography: state.choreography,
  calendarMonth: state.calendarMonth,
  calendarRhythm: state.calendarRhythm,
  photos: state.photos,
  coverId: state.coverId,
  background: state.background,
  leftText: state.leftText,
  rightText: state.rightText,
  symbol: state.symbol,
  paperMode: state.paperMode,
  paperColor: state.paperColor,
  veil: state.veil,
  symbolMode: state.symbolMode,
  symbolColor: state.symbolColor,
  font: state.font,
  duration: state.duration,
  pace: state.pace,
  order: state.order,
  coverPause: state.coverPause,
  seed: state.seed,
  hasCaption: state.hasCaption,
  captionName: state.captionName,
  grain: state.grain,
});

export const selectCoverId = (state: RetrospectivaState) =>
  state.photos[getCoverIndex(state)]?.id ?? null;

export const selectFocusedPhoto = ({ photos, focusId }: RetrospectivaState) =>
  photos.find(({ id }) => id === focusId) ?? null;
