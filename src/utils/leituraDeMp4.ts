export interface MovieSample {
  offset: number;
  size: number;
  time: number;
  isKey: boolean;
}

export interface MovieTrack {
  codec: string;
  description: Uint8Array;
  width: number;
  height: number;
  rotation: 0 | 90 | 180 | 270;
  samples: MovieSample[];
}

interface Box {
  type: string;
  start: number;
  end: number;
}

const HEADER_SIZE = 16;
const MAX_MOVIE_SIZE = 32 * 1024 * 1024;
const VISUAL_ENTRY_SIZE = 78;
const CODEC_ENTRIES: Record<string, string> = {
  avc1: "avcC",
  avc3: "avcC",
  hvc1: "hvcC",
  hev1: "hvcC",
  dvh1: "hvcC",
  dvhe: "hvcC",
};

const readType = (view: DataView, offset: number) =>
  String.fromCharCode(
    ...[0, 1, 2, 3].map((index) => view.getUint8(offset + index)),
  );

const readLong = (view: DataView, offset: number) =>
  view.getUint32(offset) * 2 ** 32 + view.getUint32(offset + 4);

const listBoxes = (view: DataView, start: number, end: number): Box[] => {
  const boxes: Box[] = [];
  let offset = start;
  while (offset + 8 <= end) {
    let size = view.getUint32(offset);
    let header = 8;
    if (size === 1) {
      size = readLong(view, offset + 8);
      header = 16;
    }
    if (size === 0) size = end - offset;
    if (size < header || offset + size > end) break;
    boxes.push({
      type: readType(view, offset + 4),
      start: offset + header,
      end: offset + size,
    });
    offset += size;
  }
  return boxes;
};

const findBox = (view: DataView, parent: Box, ...path: string[]) => {
  let current: Box | undefined = parent;
  for (const type of path) {
    if (!current) return undefined;
    current = listBoxes(view, current.start, current.end).find(
      (box) => box.type === type,
    );
  }
  return current;
};

const requireBox = (view: DataView, parent: Box, ...path: string[]) => {
  const found = findBox(view, parent, ...path);
  if (!found) throw new Error(`Caixa ausente: ${path.join("/")}`);
  return found;
};

const readMovie = async (file: Blob) => {
  let offset = 0;
  while (offset + 8 <= file.size) {
    const header = new DataView(
      await file.slice(offset, offset + HEADER_SIZE).arrayBuffer(),
    );
    let size = header.getUint32(0);
    if (size === 1) size = readLong(header, 8);
    if (size === 0) size = file.size - offset;
    if (size < 8) break;
    if (readType(header, 4) === "moov") {
      if (size > MAX_MOVIE_SIZE) break;
      return new DataView(
        await file.slice(offset, offset + size).arrayBuffer(),
      );
    }
    offset += size;
  }
  throw new Error("Vídeo sem índice de quadros");
};

const toHex = (value: number) => value.toString(16).toUpperCase();

const getHevcCodec = (description: Uint8Array) => {
  const view = new DataView(
    description.buffer,
    description.byteOffset,
    description.byteLength,
  );
  const profile = view.getUint8(1);
  const space = ["", "A", "B", "C"][profile >> 6];
  const tier = profile & 0x20 ? "H" : "L";
  let flags = view.getUint32(2);
  let reversed = 0;
  for (let bit = 0; bit < 32; bit += 1) {
    reversed = ((reversed << 1) | (flags & 1)) >>> 0;
    flags >>>= 1;
  }
  const constraints = [...description.subarray(6, 12)];
  while (constraints.length > 0 && constraints[constraints.length - 1] === 0) {
    constraints.pop();
  }
  return [
    "hvc1",
    `${space}${profile & 0x1f}`,
    toHex(reversed),
    `${tier}${view.getUint8(12)}`,
    ...constraints.map(toHex),
  ].join(".");
};

const getAvcCodec = (description: Uint8Array) =>
  `avc1.${[...description.subarray(1, 4)]
    .map((value) => toHex(value).padStart(2, "0"))
    .join("")}`;

const readEntry = (view: DataView, table: Box) => {
  const { start, end } = requireBox(view, table, "stsd");
  const [entry] = listBoxes(view, start + 8, end);
  const configType = entry && CODEC_ENTRIES[entry.type];
  if (!configType) throw new Error("Codec sem leitura direta");
  const config = listBoxes(
    view,
    entry.start + VISUAL_ENTRY_SIZE,
    entry.end,
  ).find(({ type }) => type === configType);
  if (!config) throw new Error("Vídeo sem configuração de codec");
  const description = new Uint8Array(
    view.buffer.slice(
      view.byteOffset + config.start,
      view.byteOffset + config.end,
    ),
  );
  return {
    description,
    codec:
      configType === "avcC"
        ? getAvcCodec(description)
        : getHevcCodec(description),
    width: view.getUint16(entry.start + 24),
    height: view.getUint16(entry.start + 26),
  };
};

const readRuns = (view: DataView, box: Box, isSigned = false) => {
  const count = view.getUint32(box.start + 4);
  const values: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const offset = box.start + 8 + index * 8;
    const length = view.getUint32(offset);
    const value = isSigned
      ? view.getInt32(offset + 4)
      : view.getUint32(offset + 4);
    for (let repeat = 0; repeat < length; repeat += 1) values.push(value);
  }
  return values;
};

const readSizes = (view: DataView, table: Box) => {
  const { start } = requireBox(view, table, "stsz");
  const shared = view.getUint32(start + 4);
  return Array.from({ length: view.getUint32(start + 8) }, (_, index) =>
    shared > 0 ? shared : view.getUint32(start + 12 + index * 4),
  );
};

const readChunkOffsets = (view: DataView, table: Box) => {
  const short = findBox(view, table, "stco");
  const { start } = short ?? requireBox(view, table, "co64");
  return Array.from({ length: view.getUint32(start + 4) }, (_, index) =>
    short
      ? view.getUint32(start + 8 + index * 4)
      : readLong(view, start + 8 + index * 8),
  );
};

const readOffsets = (view: DataView, table: Box, sizes: number[]) => {
  const chunks = readChunkOffsets(view, table);
  const { start } = requireBox(view, table, "stsc");
  const runs = Array.from(
    { length: view.getUint32(start + 4) },
    (_, index) => ({
      first: view.getUint32(start + 8 + index * 12) - 1,
      count: view.getUint32(start + 12 + index * 12),
    }),
  );
  const offsets: number[] = [];
  let run = 0;
  chunks.forEach((chunk, index) => {
    while (runs[run + 1] && runs[run + 1].first <= index) run += 1;
    let offset = chunk;
    for (let sample = 0; sample < (runs[run]?.count ?? 0); sample += 1) {
      if (offsets.length >= sizes.length) return;
      offsets.push(offset);
      offset += sizes[offsets.length - 1];
    }
  });
  return offsets;
};

const readTimeShift = (
  view: DataView,
  track: Box,
  movieScale: number,
  mediaScale: number,
) => {
  const list = findBox(view, track, "edts", "elst");
  if (!list) return 0;
  const isLong = view.getUint8(list.start) === 1;
  const count = view.getUint32(list.start + 4);
  let delay = 0;
  let mediaStart: number | null = null;
  for (let index = 0; index < count; index += 1) {
    const offset = list.start + 8 + index * (isLong ? 20 : 12);
    const duration = isLong ? readLong(view, offset) : view.getUint32(offset);
    const time = isLong
      ? Number(view.getBigInt64(offset + 8))
      : view.getInt32(offset + 4);
    const rate = view.getInt16(offset + (isLong ? 16 : 8));
    if (time === -1) delay += duration / movieScale;
    else if (mediaStart !== null || rate !== 1) {
      throw new Error("Vídeo com edição interna");
    } else mediaStart = time;
  }
  return delay - (mediaStart ?? 0) / mediaScale;
};

const readRotation = (view: DataView, track: Box) => {
  const { start } = requireBox(view, track, "tkhd");
  const matrix = start + (view.getUint8(start) === 1 ? 52 : 40);
  const a = view.getInt32(matrix) / 0x10000;
  const b = view.getInt32(matrix + 4) / 0x10000;
  const angle = Math.round((Math.atan2(b, a) * 180) / Math.PI);
  const rotation = (angle + 360) % 360;
  if (rotation === 0 || rotation === 90) return rotation;
  if (rotation === 180 || rotation === 270) return rotation;
  throw new Error("Vídeo com inclinação livre");
};

const readScale = (view: DataView, box: Box) =>
  view.getUint32(box.start + (view.getUint8(box.start) === 1 ? 20 : 12));

export const readVideoTrack = async (file: Blob): Promise<MovieTrack> => {
  const view = await readMovie(file);
  const [movie] = listBoxes(view, 0, view.byteLength);
  const track = listBoxes(view, movie.start, movie.end).find((box) => {
    const handler =
      box.type === "trak" ? findBox(view, box, "mdia", "hdlr") : undefined;
    return handler && readType(view, handler.start + 8) === "vide";
  });
  if (!track) throw new Error("Arquivo sem faixa de vídeo");

  const table = requireBox(view, track, "mdia", "minf", "stbl");
  const mediaScale = readScale(view, requireBox(view, track, "mdia", "mdhd"));
  const movieScale = readScale(view, requireBox(view, movie, "mvhd"));
  const shift = readTimeShift(view, track, movieScale, mediaScale);
  const sizes = readSizes(view, table);
  const offsets = readOffsets(view, table, sizes);
  if (sizes.length === 0 || offsets.length !== sizes.length) {
    throw new Error("Índice de quadros incompleto");
  }
  const deltas = readRuns(view, requireBox(view, table, "stts"));
  const composition = findBox(view, table, "ctts");
  const delays = composition ? readRuns(view, composition, true) : [];
  const sync = findBox(view, table, "stss");
  const keys = sync
    ? new Set(
        Array.from(
          { length: view.getUint32(sync.start + 4) },
          (_, index) => view.getUint32(sync.start + 8 + index * 4) - 1,
        ),
      )
    : null;

  let decodeTime = 0;
  const samples = sizes.map((size, index): MovieSample => {
    const time = (decodeTime + (delays[index] ?? 0)) / mediaScale + shift;
    decodeTime += deltas[index] ?? 0;
    return {
      size,
      offset: offsets[index],
      time,
      isKey: keys ? keys.has(index) : true,
    };
  });
  return {
    ...readEntry(view, table),
    rotation: readRotation(view, track),
    samples,
  };
};
