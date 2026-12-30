export interface EncodedSample {
  data: Uint8Array;
  timestamp: number;
  isKey: boolean;
}

export interface VideoTrack {
  width: number;
  height: number;
  frameRate: number;
  description: Uint8Array;
  color?: {
    primaries: number;
    transfer: number;
    matrix: number;
    full: boolean;
  };
  samples: EncodedSample[];
}

type Part = Uint8Array | number[];

const MOVIE_SCALE = 1000;
const FRAME_TICKS = 1000;
const SAMPLES_PER_CHUNK = 30;
const IDENTITY = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000];

const u8 = (...values: number[]) => values.map((value) => value & 0xff);
const u16 = (...values: number[]) =>
  values.flatMap((value) => u8(value >> 8, value));
const u32 = (...values: number[]) =>
  values.flatMap((value) => u8(value >>> 24, value >>> 16, value >>> 8, value));
const text = (value: string) => [...value].map((char) => char.charCodeAt(0));

const join = (parts: Part[]) => {
  const size = parts.reduce((total, part) => total + part.length, 0);
  const bytes = new Uint8Array(size);
  let offset = 0;
  parts.forEach((part) => {
    bytes.set(part, offset);
    offset += part.length;
  });
  return bytes;
};

const box = (type: string, ...parts: Part[]) => {
  const content = join(parts);
  return join([u32(content.length + 8), text(type), content]);
};

const fullBox = (
  type: string,
  version: number,
  flags: number,
  ...parts: Part[]
) => box(type, u8(version, flags >> 16, flags >> 8, flags), ...parts);

const groupRuns = (values: number[]) => {
  const runs: { count: number; value: number }[] = [];
  values.forEach((value) => {
    const last = runs[runs.length - 1];
    if (last?.value === value) last.count += 1;
    else runs.push({ count: 1, value });
  });
  return runs;
};

const createSampleEntry = ({
  width,
  height,
  description,
  color,
}: VideoTrack) => {
  const parts = [box("avcC", description)];
  if (color) {
    parts.push(
      box(
        "colr",
        text("nclx"),
        u16(color.primaries, color.transfer, color.matrix),
        u8(color.full ? 0x80 : 0),
      ),
    );
  }
  return box(
    "avc1",
    u8(0, 0, 0, 0, 0, 0),
    u16(1),
    u32(0, 0, 0, 0),
    u16(width, height),
    u32(0x480000, 0x480000, 0),
    u16(1),
    new Uint8Array(32),
    u16(24, 0xffff),
    ...parts,
  );
};

const getCompositionOffsets = ({ samples, frameRate }: VideoTrack) => {
  const offsets = samples.map(
    ({ timestamp }, index) => Math.round((timestamp * frameRate) / 1e6) - index,
  );
  const delay = Math.max(0, ...offsets.map((offset) => -offset));
  return { offsets: offsets.map((offset) => offset + delay), delay };
};

const createMovie = (track: VideoTrack, dataStart: number) => {
  const { width, height, frameRate, samples } = track;
  const timescale = frameRate * FRAME_TICKS;
  const mediaDuration = samples.length * FRAME_TICKS;
  const movieDuration = Math.round((samples.length * MOVIE_SCALE) / frameRate);
  const { offsets, delay } = getCompositionOffsets(track);
  const hasReordering = offsets.some((offset) => offset !== 0);

  const chunkOffsets: number[] = [];
  let position = dataStart;
  samples.forEach(({ data }, index) => {
    if (index % SAMPLES_PER_CHUNK === 0) chunkOffsets.push(position);
    position += data.length;
  });
  const remainder = samples.length % SAMPLES_PER_CHUNK;
  const chunkRuns = [
    ...(samples.length >= SAMPLES_PER_CHUNK ? [[1, SAMPLES_PER_CHUNK, 1]] : []),
    ...(remainder > 0 ? [[chunkOffsets.length, remainder, 1]] : []),
  ];
  const keyframes = samples.flatMap(({ isKey }, index) =>
    isKey ? [index + 1] : [],
  );

  const table = box(
    "stbl",
    fullBox("stsd", 0, 0, u32(1), createSampleEntry(track)),
    fullBox("stts", 0, 0, u32(1, samples.length, FRAME_TICKS)),
    ...(hasReordering
      ? [
          fullBox(
            "ctts",
            0,
            0,
            u32(groupRuns(offsets).length),
            ...groupRuns(offsets).map(({ count, value }) =>
              u32(count, value * FRAME_TICKS),
            ),
          ),
        ]
      : []),
    fullBox("stss", 0, 0, u32(keyframes.length), u32(...keyframes)),
    fullBox("stsc", 0, 0, u32(chunkRuns.length), u32(...chunkRuns.flat())),
    fullBox(
      "stsz",
      0,
      0,
      u32(0, samples.length),
      u32(...samples.map(({ data }) => data.length)),
    ),
    fullBox("stco", 0, 0, u32(chunkOffsets.length), u32(...chunkOffsets)),
  );
  const media = box(
    "mdia",
    fullBox("mdhd", 0, 0, u32(0, 0, timescale, mediaDuration), u16(0x55c4, 0)),
    fullBox(
      "hdlr",
      0,
      0,
      u32(0),
      text("vide"),
      u32(0, 0, 0),
      text("Video"),
      u8(0),
    ),
    box(
      "minf",
      fullBox("vmhd", 0, 1, u16(0, 0, 0, 0)),
      box("dinf", fullBox("dref", 0, 0, u32(1), fullBox("url ", 0, 1))),
      table,
    ),
  );
  const edits =
    delay > 0
      ? [
          box(
            "edts",
            fullBox(
              "elst",
              0,
              0,
              u32(1, movieDuration, delay * FRAME_TICKS, 0x10000),
            ),
          ),
        ]
      : [];

  return box(
    "moov",
    fullBox(
      "mvhd",
      0,
      0,
      u32(0, 0, MOVIE_SCALE, movieDuration, 0x10000),
      u16(0x100, 0),
      u32(0, 0),
      u32(...IDENTITY),
      u32(0, 0, 0, 0, 0, 0, 2),
    ),
    box(
      "trak",
      fullBox(
        "tkhd",
        0,
        3,
        u32(0, 0, 1, 0, movieDuration, 0, 0),
        u16(0, 0, 0, 0),
        u32(...IDENTITY),
        u32(width * 0x10000, height * 0x10000),
      ),
      ...edits,
      media,
    ),
  );
};

export const createMp4 = (track: VideoTrack): Blob => {
  const header = box(
    "ftyp",
    text("isom"),
    u32(0x200),
    text("isomiso2avc1mp41"),
  );
  const size = track.samples.reduce(
    (total, { data }) => total + data.length,
    0,
  );
  const movieSize = createMovie(track, 0).length;
  const movie = createMovie(track, header.length + movieSize + 8);
  return new Blob(
    [
      header,
      movie,
      new Uint8Array([...u32(size + 8), ...text("mdat")]),
      ...track.samples.map(({ data }) => data as Uint8Array<ArrayBuffer>),
    ],
    { type: "video/mp4" },
  );
};
