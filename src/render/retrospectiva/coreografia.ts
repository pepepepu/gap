import type { Choreography } from "../../constants/retrospectiva";

const CASCADE_OVERLAP = 2;

interface GridMoment {
  sequence: number[];
  cells: number;
  step: number;
  steps: number;
}

interface Burst {
  start: number;
  end: number;
  firstImage: number;
}

export const getMinCascadeSteps = (cells: number, images: number) =>
  Math.max(
    cells * 2 + 1,
    Math.ceil((images * (cells + 1)) / (cells * CASCADE_OVERLAP)) + 2,
  );

export const getMinPulseSteps = (cells: number, images: number) =>
  Math.max(4, Math.ceil(images / cells) + 1) * 2 + 1;

const getDivisor = (first: number, second: number): number =>
  second === 0 ? first : getDivisor(second, first % second);

const getStride = (cells: number, total: number) => {
  if (total > cells) return cells;
  let stride = Math.floor(total / 2) + 1;
  while (getDivisor(stride, total) > 1) stride += 1;
  return stride;
};

const getFinalImage = ({ sequence, cells }: GridMoment, cell: number) => {
  const cover = sequence[sequence.length - 1];
  const others = [...new Set(sequence)].filter((image) => image !== cover);
  if (cell === cells - 1 || others.length === 0) return cover;

  const position =
    others.length >= cells - 1
      ? Math.floor((cell * others.length) / (cells - 1))
      : cell % others.length;
  return others[position];
};

const getBursts = ({ cells, steps, sequence }: GridMoment): Burst[] => {
  const spacing = (steps - 1) / (cells - 1 + CASCADE_OVERLAP);
  const total = sequence.length;
  const bursts: Burst[] = [];

  for (let cell = 0; cell < cells; cell += 1) {
    const start = Math.round(cell * spacing);
    const end = Math.round((cell + CASCADE_OVERLAP) * spacing);
    const previous = bursts.at(-1);
    let firstImage = previous
      ? previous.firstImage + previous.end - previous.start
      : 0;
    const isInSync =
      previous !== undefined &&
      total > 1 &&
      (firstImage - previous.firstImage - start + previous.start) % total === 0;
    if (isInSync) firstImage += 1;
    bursts.push({ start, end, firstImage });
  }
  return bursts;
};

const getCascadeImages = (moment: GridMoment) => {
  const { sequence, step } = moment;
  return getBursts(moment).map(({ start, end, firstImage }, cell) => {
    if (step < start) return null;
    if (step >= end) return getFinalImage(moment, cell);
    return sequence[(firstImage + step - start) % sequence.length];
  });
};

const getPulseImages = (moment: GridMoment) => {
  const { sequence, cells, step, steps } = moment;
  const total = sequence.length;
  const changes = (steps - 1) / 2;
  const stride = getStride(cells, total);

  return Array.from({ length: cells }, (_, cell) => {
    const change = Math.floor((step + (cell % 2)) / 2);
    return change >= changes
      ? getFinalImage(moment, cell)
      : sequence[(cell + change * stride) % total];
  });
};

export const getGridImages = (
  choreography: Choreography,
  moment: GridMoment,
): (number | null)[] =>
  choreography === "cascata"
    ? getCascadeImages(moment)
    : getPulseImages(moment);
