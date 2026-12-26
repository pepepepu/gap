import type { Choreography } from "../../constants/retrospectiva";

const CASCADE_OFFSET = 2;

interface GridMoment {
  sequence: number[];
  cells: number;
  images: number;
  step: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const getBurstSteps = (cells: number, images: number) =>
  clamp(Math.ceil(images / cells) + 2, 4, 12);

const getPulseChanges = (cells: number, images: number) =>
  clamp(Math.ceil(images / cells) + 3, 4, 13);

export const getCascadeSteps = (cells: number, images: number) =>
  (cells - 1) * CASCADE_OFFSET + getBurstSteps(cells, images) + 1;

export const getPulseSteps = (cells: number, images: number) =>
  getPulseChanges(cells, images) * 2 + 1;

const getStride = (cells: number, total: number) =>
  cells % total === 0 ? cells + 1 : cells;

const getFinalImage = ({ sequence, cells }: GridMoment, cell: number) => {
  const cover = sequence[sequence.length - 1];
  const others = sequence.slice(0, -1);
  if (cell === cells - 1 || others.length === 0) return cover;

  const position =
    others.length >= cells - 1
      ? Math.floor((cell * others.length) / (cells - 1))
      : cell % others.length;
  return others[position];
};

const getCascadeImage = (moment: GridMoment, cell: number) => {
  const { sequence, cells, images, step } = moment;
  const burstStep = step - cell * CASCADE_OFFSET;
  if (burstStep < 0) return null;

  const burstSteps = getBurstSteps(cells, images);
  if (burstStep >= burstSteps) return getFinalImage(moment, cell);
  return sequence[(cell * (burstSteps - 1) + burstStep) % sequence.length];
};

const getPulseImage = (moment: GridMoment, cell: number) => {
  const { sequence, cells, images, step } = moment;
  const change = Math.floor((step + (cell % 2)) / 2);
  if (change >= getPulseChanges(cells, images)) {
    return getFinalImage(moment, cell);
  }
  const total = sequence.length;
  return sequence[(cell + change * getStride(cells, total)) % total];
};

export const getGridImages = (
  choreography: Choreography,
  moment: GridMoment,
): (number | null)[] => {
  const getImage = choreography === "cascata" ? getCascadeImage : getPulseImage;
  return Array.from({ length: moment.cells }, (_, cell) =>
    getImage(moment, cell),
  );
};
