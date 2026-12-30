import { TARGET_WINDOWS, type TargetSetup } from "../../constants/rastro";
import { releaseCanvas } from "../../utils/imagem";
import type { FramePainter } from "../../utils/quadros";
import type { TargetRequest } from "./alvo";
import { copyPixels } from "./pixels";
import { getPatchSize, type Region } from "./quadros";

export const createPatchReader = (source: {
  width: number;
  height: number;
}) => {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas indisponível");

  return {
    read: (regions: Region[], paint: FramePainter): Uint8Array[] => {
      const sizes = regions.map(getPatchSize);
      const width = Math.max(...sizes.map(({ columns }) => columns));
      const height = sizes.reduce((total, { rows }) => total + rows, 0);
      if (canvas.width < width) canvas.width = width;
      if (canvas.height < height) canvas.height = height;
      context.imageSmoothingQuality = "high";
      const tops: number[] = [];
      let top = 0;
      regions.forEach((region, index) => {
        const { columns, rows } = sizes[index];
        tops.push(top);
        const scaleX = columns / region.width;
        const scaleY = rows / region.height;
        context.save();
        context.beginPath();
        context.rect(0, top, columns, rows);
        context.clip();
        paint(context, {
          x: -region.x * scaleX,
          y: top - region.y * scaleY,
          width: source.width * scaleX,
          height: source.height * scaleY,
        });
        context.restore();
        top += rows;
      });
      const { data } = context.getImageData(0, 0, width, height);
      return sizes.map(({ columns, rows }, index) => {
        const start = tops[index] * width;
        if (columns === width) {
          return copyPixels(
            data.subarray(start * 4, (start + rows * width) * 4),
          );
        }
        const patch = new Uint8ClampedArray(columns * rows * 4);
        for (let row = 0; row < rows; row += 1) {
          const offset = (start + row * width) * 4;
          patch.set(
            data.subarray(offset, offset + columns * 4),
            row * columns * 4,
          );
        }
        return copyPixels(patch);
      });
    },
    dispose: () => releaseCanvas(canvas),
  };
};

export const getTargetRequests = (
  targets: TargetSetup[],
  start: number,
): TargetRequest[] =>
  targets.map(({ id, size, anchors }) => ({
    id,
    windowShare: TARGET_WINDOWS[size],
    anchors: anchors.map(({ time, x, y }) => ({
      x,
      y,
      time: (time - start) * 1000,
    })),
  }));
