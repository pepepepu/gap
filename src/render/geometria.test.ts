import { describe, expect, it } from "vitest";
import {
  FORMAT_DIMENSIONS,
  type Format,
  type Order,
  type Orientation,
} from "../constants/composicao";
import { getExampleGrid } from "./exemplo";
import { getPhotoArea, panPhoto, zoomPhoto } from "./foto";
import {
  getCutoutCenter,
  getCutoutPosition,
  getGeometry,
  mixGeometry,
} from "./geometria";

const FORMATS = Object.keys(FORMAT_DIMENSIONS) as Format[];
const ORIENTATIONS: Orientation[] = ["vertical", "horizontal"];
const ORDERS: Order[] = ["text-first", "image-first"];
const LAYOUTS = FORMATS.flatMap((format) =>
  ORIENTATIONS.flatMap((orientation) =>
    ORDERS.map((order) => ({ format, orientation, order })),
  ),
);
const SOURCES = [
  { width: 4000, height: 3000 },
  { width: 1200, height: 2600 },
  { width: 900, height: 900 },
];

describe.each(LAYOUTS)(
  "geometria em $format, $orientation, $order",
  ({ format, orientation, order }) => {
    const geometry = getGeometry(format, orientation, order);
    const { text, image, width, height } = geometry;

    it("divide a página em duas metades sem sobra nem sobreposição", () => {
      expect({ width, height }).toEqual(FORMAT_DIMENSIONS[format]);
      expect(text.width * text.height).toBe((width * height) / 2);
      expect(image.width * image.height).toBe((width * height) / 2);
      const [first, second] =
        order === "text-first" ? [text, image] : [image, text];
      expect([first.x, first.y]).toEqual([0, 0]);
      expect([second.x, second.y]).toEqual(
        orientation === "vertical" ? [0, height / 2] : [width / 2, 0],
      );
    });

    it("cobre a área inteira com a foto, mesmo com zoom e nos limites", () => {
      SOURCES.forEach((source) => {
        const views = [
          { zoom: 1, x: 0.5, y: 0.5 },
          { zoom: 3, x: 0, y: 1 },
          panPhoto({ zoom: 2, x: 0.5, y: 0.5 }, source, image, {
            x: 9999,
            y: -9999,
          }),
          zoomPhoto(
            { zoom: 1, x: 1, y: 0 },
            source,
            image,
            { x: image.x, y: image.y },
            50,
          ),
        ];
        views.forEach((view) => {
          const photo = getPhotoArea(view, source, image);
          expect(photo.x).toBeLessThanOrEqual(image.x + 0.001);
          expect(photo.y).toBeLessThanOrEqual(image.y + 0.001);
          expect(photo.x + photo.width).toBeGreaterThanOrEqual(
            image.x + image.width - 0.001,
          );
          expect(photo.y + photo.height).toBeGreaterThanOrEqual(
            image.y + image.height - 0.001,
          );
          expect(photo.width / photo.height).toBeCloseTo(
            source.width / source.height,
          );
        });
      });
    });

    it("mantém o centro dos recortes dentro da imagem", () => {
      const center = getCutoutCenter({ x: 25, y: 80 }, image);
      const position = getCutoutPosition(center, image);
      expect(position.x).toBeCloseTo(25);
      expect(position.y).toBeCloseTo(80);
      expect(getCutoutPosition({ x: -500, y: 5000 }, image)).toEqual({
        x: 0,
        y: 100,
      });
    });

    it("monta o exemplo na proporção da área da imagem", () => {
      const { columns, rows } = getExampleGrid(image);
      expect(Math.min(columns, rows)).toBe(2);
      expect(
        Math.abs(columns / rows - image.width / image.height),
      ).toBeLessThan(0.15);
    });
  },
);

it("começa e termina a transição nos formatos exatos", () => {
  const from = getGeometry("1x1", "vertical", "text-first");
  const to = getGeometry("9:16", "horizontal", "image-first");
  expect(mixGeometry(from, to, 0)).toEqual(from);
  expect(mixGeometry(from, to, 1)).toEqual(to);
});
