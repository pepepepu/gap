import {
  FORMAT_DIMENSIONS,
  MAX_CUTOUTS,
  MAX_TEXT_LENGTH,
  SEPARATOR_CHARS,
  type Composition,
} from "../constants/composicao";
import { FONTS } from "../constants/fontes";
import { pickComposition } from "./composicao";

const DATABASE = "gap";
const STORE = "galeria";
const IMAGE_KEY = "imagem";
const SETTINGS_KEY = "ajustes";
const OPEN_LIMIT = 3000;

export interface Draft {
  composition: Composition;
  imageFile: Blob;
  imageName: string;
}

type Validator = (value: unknown) => boolean;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isOneOf =
  (options: string[]): Validator =>
  (value) =>
    typeof value === "string" && options.includes(value);

const isBetween =
  (min: number, max: number): Validator =>
  (value) =>
    typeof value === "number" && value >= min && value <= max;

const isColor: Validator = (value) =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

const isPercentage = isBetween(0, 100);
const isShare = isBetween(0, 1);

const VALIDATORS: Record<keyof Composition, Validator> = {
  text: (value) => typeof value === "string" && value.length <= MAX_TEXT_LENGTH,
  format: isOneOf(Object.keys(FORMAT_DIMENSIONS)),
  orientation: isOneOf(["vertical", "horizontal"]),
  order: isOneOf(["text-first", "image-first"]),
  separator: isOneOf(Object.keys(SEPARATOR_CHARS)),
  shape: isOneOf(["quadrado", "circulo", "triangulo", "estrela"]),
  quantity: isBetween(0, MAX_CUTOUTS),
  size: isBetween(1, 500),
  textSize: isBetween(1, 500),
  font: isOneOf(Object.keys(FONTS)),
  align: isOneOf(["left", "center", "right"]),
  finish: isOneOf(["limpo", "tracejado", "adesivo"]),
  grain: isPercentage,
  print: isOneOf(["nenhum", "pb", "duotone", "meiotom"]),
  bgColor: isColor,
  textColor: isColor,
  cutoutPositions: (value) =>
    Array.isArray(value) &&
    value.length === MAX_CUTOUTS &&
    value.every(
      (position) =>
        isRecord(position) &&
        isPercentage(position.x) &&
        isPercentage(position.y),
    ),
  photoView: (value) =>
    isRecord(value) &&
    isBetween(1, 10)(value.zoom) &&
    isShare(value.x) &&
    isShare(value.y),
};

export const parseComposition = (value: unknown): Composition | null => {
  if (!isRecord(value)) return null;
  const isValid = Object.entries(VALIDATORS).every(([key, validate]) =>
    validate(value[key]),
  );
  return isValid ? pickComposition(value as unknown as Composition) : null;
};

const openDatabase = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    let isLate = false;
    const limit = setTimeout(() => {
      isLate = true;
      reject(new Error("Armazenamento sem resposta"));
    }, OPEN_LIMIT);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => {
      clearTimeout(limit);
      if (isLate) request.result.close();
      else resolve(request.result);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Armazenamento ocupado"));
  });

const runTransaction = async <T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => () => T,
): Promise<T> => {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const getResult = run(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(getResult());
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
};

let queue: Promise<unknown> = Promise.resolve();
let storedImage: Blob | null = null;

const enqueue = <T>(task: () => Promise<T>): Promise<T> => {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
};

const clearDraft = async () => {
  storedImage = null;
  await runTransaction("readwrite", (store) => {
    store.clear();
    return () => undefined;
  });
};

const writeDraft = async ({ composition, imageFile, imageName }: Draft) => {
  await runTransaction("readwrite", (store) => {
    store.put({ composition, imageName }, SETTINGS_KEY);
    if (storedImage !== imageFile) store.put(imageFile, IMAGE_KEY);
    return () => undefined;
  });
  storedImage = imageFile;
};

export const deleteDraft = () => enqueue(clearDraft);

export const saveDraft = (draft: Draft) =>
  enqueue(async () => {
    try {
      await writeDraft(draft);
    } catch {
      await clearDraft();
      await writeDraft(draft);
    }
  });

export const readDraft = (): Promise<Draft | null> =>
  enqueue(async () => {
    const [settings, imageFile] = await runTransaction("readonly", (store) => {
      const settingsRequest = store.get(SETTINGS_KEY);
      const imageRequest = store.get(IMAGE_KEY);
      return (): [unknown, unknown] => [
        settingsRequest.result,
        imageRequest.result,
      ];
    });
    if (!isRecord(settings) || !(imageFile instanceof Blob)) return null;

    const composition = parseComposition(settings.composition);
    if (!composition) return null;

    storedImage = imageFile;
    return {
      composition,
      imageFile,
      imageName:
        typeof settings.imageName === "string" ? settings.imageName : "",
    };
  });
