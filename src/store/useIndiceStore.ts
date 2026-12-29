import { create } from "zustand";
import {
  DEFAULT_CAPTION_YEAR,
  DEFAULT_INDEX_TITLE,
  MAX_ITEMS,
  MIN_ITEMS,
  type IndexItem,
  type IndexPhoto,
  type IndexScene,
  type IndexSettings,
} from "../constants/indice";
import {
  DEFAULT_FRAMING,
  PLACEHOLDER_BLOCKS,
  type Framing,
} from "../constants/retrospectiva";
import { theme } from "../styles/theme";
import { releaseCanvas } from "../utils/imagem";

type Processing = "importacao" | "exportacao";

interface IndiceState extends IndexScene {
  processing: Processing | null;
  focusId: number | null;
  startProcessing: (processing: Processing) => boolean;
  finishProcessing: (processing: Processing) => void;
  setFocus: (focusId: number | null) => void;
  updateSettings: (settings: Partial<IndexSettings>) => void;
  addItem: () => void;
  removeItem: (id: number) => void;
  moveItem: (id: number, change: -1 | 1) => void;
  setText: (id: number, text: string) => void;
  setColor: (id: number, color: string | null) => void;
  setFraming: (id: number, framing: Framing) => void;
  addPhoto: (photo: IndexPhoto) => void;
  setPhoto: (id: number, photo: IndexPhoto | null) => void;
  reset: () => void;
}

const EXAMPLE_ITEMS = [
  { text: "disco", block: 1 },
  { text: "viagem", block: 4 },
  { text: "show", block: 2 },
  { text: "filme", block: 0 },
  { text: "cidade", block: 3 },
];
const EXAMPLE_COLORS: Record<number, string> = { 1: "#00AEEF", 3: "#FF2A2A" };

let lastItemId = 0;

const createItem = (text: string, block: number): IndexItem => {
  lastItemId += 1;
  return {
    id: lastItemId,
    text,
    block,
    photo: null,
    framing: DEFAULT_FRAMING,
    color: null,
  };
};

const createExample = () =>
  EXAMPLE_ITEMS.map(({ text, block }, index) => ({
    ...createItem(text, block),
    color: EXAMPLE_COLORS[index] ?? null,
  }));

const getFreeBlock = (items: IndexItem[]) => {
  const used = new Set(items.map(({ block }) => block));
  const free = PLACEHOLDER_BLOCKS.findIndex((_, index) => !used.has(index));
  return free >= 0 ? free : items.length % PLACEHOLDER_BLOCKS.length;
};

const releasePhoto = (photo: IndexPhoto | null) => {
  if (photo) releaseCanvas(photo.source);
};

export const useIndiceStore = create<IndiceState>((set, get) => {
  const updateItem = (id: number, changes: Partial<IndexItem>) => {
    if (get().processing !== null) return;
    set(({ items }) => ({
      items: items.map((item) =>
        item.id === id ? { ...item, ...changes } : item,
      ),
    }));
  };

  return {
    processing: null,
    focusId: null,
    items: createExample(),
    format: "9:16",
    prefix: "numerico",
    symbol: "[]",
    font: "mono",
    hasTitle: false,
    title: DEFAULT_INDEX_TITLE,
    hasCaption: true,
    captionName: "",
    captionYear: DEFAULT_CAPTION_YEAR,
    paperColor: theme.colors.background,
    symbolMode: "fixo",
    symbolColor: null,
    grain: 0,
    startProcessing: (processing) => {
      if (get().processing !== null) return false;
      set({ processing });
      return true;
    },
    finishProcessing: (processing) => {
      if (get().processing === processing) set({ processing: null });
    },
    setFocus: (focusId) => set({ focusId }),
    updateSettings: (settings) => {
      if (get().processing === null) set(settings);
    },
    addItem: () => {
      const { items, processing } = get();
      if (processing !== null || items.length >= MAX_ITEMS) return;
      set({ items: [...items, createItem("", getFreeBlock(items))] });
    },
    removeItem: (id) => {
      const { items, focusId, processing } = get();
      const removed = items.find((item) => item.id === id);
      if (processing !== null || !removed || items.length <= MIN_ITEMS) return;
      set({
        items: items.filter((item) => item.id !== id),
        focusId: focusId === id ? null : focusId,
      });
      releasePhoto(removed.photo);
    },
    moveItem: (id, change) => {
      const { items, processing } = get();
      const from = items.findIndex((item) => item.id === id);
      const to = from + change;
      if (processing !== null || from < 0 || !items[to]) return;
      const moved = [...items];
      [moved[from], moved[to]] = [moved[to], moved[from]];
      set({ items: moved });
    },
    setText: (id, text) => updateItem(id, { text }),
    setColor: (id, color) => updateItem(id, { color }),
    setFraming: (id, framing) => updateItem(id, { framing }),
    addPhoto: (photo) => {
      const { items, processing } = get();
      const empty = items.find((item) => item.photo === null);
      if (
        processing !== "importacao" ||
        (!empty && items.length >= MAX_ITEMS)
      ) {
        releasePhoto(photo);
        return;
      }
      if (empty) {
        get().setPhoto(empty.id, photo);
        return;
      }
      set({
        items: [...items, { ...createItem("", getFreeBlock(items)), photo }],
      });
    },
    setPhoto: (id, photo) => {
      const { items, processing } = get();
      const previous = items.find((item) => item.id === id);
      const isAllowed = processing === (photo ? "importacao" : null);
      if (!isAllowed || !previous) {
        releasePhoto(photo);
        return;
      }
      set({
        items: items.map((item) =>
          item.id === id ? { ...item, photo, framing: DEFAULT_FRAMING } : item,
        ),
      });
      releasePhoto(previous.photo);
    },
    reset: () => {
      const { items } = get();
      set({
        items: items.map((item) => ({
          ...item,
          photo: null,
          framing: DEFAULT_FRAMING,
        })),
        processing: null,
        focusId: null,
      });
      items.forEach(({ photo }) => releasePhoto(photo));
    },
  };
});

export const selectIndexScene = (state: IndiceState): IndexScene => ({
  items: state.items,
  format: state.format,
  prefix: state.prefix,
  symbol: state.symbol,
  font: state.font,
  hasTitle: state.hasTitle,
  title: state.title,
  hasCaption: state.hasCaption,
  captionName: state.captionName,
  captionYear: state.captionYear,
  paperColor: state.paperColor,
  symbolMode: state.symbolMode,
  symbolColor: state.symbolColor,
  grain: state.grain,
});

export const selectFocusedItem = ({ items, focusId }: IndiceState) =>
  items.find(({ id }) => id === focusId) ?? null;

export const countIndexPhotos = ({ items }: Pick<IndexScene, "items">) =>
  items.filter(({ photo }) => photo !== null).length;
