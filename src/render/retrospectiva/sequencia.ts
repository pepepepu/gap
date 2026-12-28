interface SequenceOptions {
  steps: number;
  getItem: (stepsBack: number) => number;
  getHold: (image: number) => number;
}

export const getRunStart = (sequence: number[], step: number) => {
  let start = step;
  while (start > 0 && sequence[start - 1] === sequence[step]) start -= 1;
  return start;
};

export const createHeldSequence = (
  { steps, getItem, getHold }: SequenceOptions,
  images: number,
) => {
  const sequence: number[] = [];
  let position = 0;
  let skipped = 0;

  while (sequence.length < steps && skipped <= images * 2) {
    const image = getItem(position);
    const hold = getHold(image);
    position += 1;
    if (hold > steps - sequence.length) {
      skipped += 1;
      continue;
    }
    sequence.push(...Array.from({ length: hold }, () => image));
  }

  const first = sequence[sequence.length - 1];
  while (sequence.length < steps) sequence.push(first);
  return sequence.reverse();
};
