import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getPrefix,
  INDEX_SIZES,
  MAX_ITEM_TEXT,
  type IndexFormat,
  type IndexItem,
  type IndexPhoto,
  type IndexPrefix,
  type IndexScene,
} from "../../constants/indice";
import {
  DEFAULT_FRAMING,
  STORY_MARGINS,
  type GapSymbol,
} from "../../constants/retrospectiva";
import {
  countIndexPhotos,
  selectIndexScene,
  useIndiceStore,
} from "../../store/useIndiceStore";
import { createContext, measureGlyphs } from "../../testes/contexto";
import { drawFocusedItem, drawIndex, getIndexCaption, getItemColor } from ".";
import { getIndexLayout, getPageFrame, type IndexMeasurer } from "./layout";

const FORMATS: IndexFormat[] = ["9:16", "4:5"];
const PREFIXES: IndexPrefix[] = ["numerico", "meses", "nenhum"];
const SYMBOLS: GapSymbol[] = ["[]", "{}", "()", "//", "**", "nenhum"];
const COUNTS = Array.from({ length: 11 }, (_, index) => index + 2);
const TEXTS = [
  "disco",
  "",
  "W".repeat(MAX_ITEM_TEXT),
  "melhor show da vida ja",
  "a",
];
const MEASURER: IndexMeasurer = { getWidth: measureGlyphs, capHeight: 0.72 };

const { getState } = useIndiceStore;

const createItems = (count: number, texts = ["disco"]): IndexItem[] =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    text: texts[index % texts.length],
    block: index,
    photo: null,
    framing: DEFAULT_FRAMING,
    color: null,
  }));

const createIndexScene = (
  count: number,
  settings: Partial<IndexScene> = {},
  texts?: string[],
): IndexScene => ({
  ...selectIndexScene(getState()),
  items: createItems(count, texts),
  ...settings,
});

const createPhoto = (color = "#00B84C"): IndexPhoto => ({
  name: "foto.jpg",
  source: { width: 1200, height: 900 } as HTMLCanvasElement,
  color,
});

const initialState = getState();
beforeEach(() => useIndiceStore.setState(initialState, true));
afterEach(() => getState().reset());

describe("layout", () => {
  it("cabe na área segura de 2 a 12 itens, em todos os ajustes", () => {
    FORMATS.forEach((format) =>
      COUNTS.forEach((count) =>
        PREFIXES.forEach((prefix) =>
          SYMBOLS.forEach((symbol) => {
            const scene = createIndexScene(
              count,
              { format, prefix, symbol },
              TEXTS,
            );
            const { list } = getPageFrame(scene);
            const layout = getIndexLayout(scene, MEASURER);
            const right = list.x + list.width + 1;

            expect(layout.rows).toHaveLength(count);
            expect(layout.prefixX).toBeGreaterThanOrEqual(list.x);
            expect(layout.fontSize).toBeGreaterThan(30);
            layout.rows.forEach(({ gap, symbols, lines }, index) => {
              expect(gap.width).toBe(gap.height);
              expect(gap.x).toBe(layout.rows[0].gap.x);
              expect(gap.y).toBeGreaterThanOrEqual(list.y);
              expect(gap.y + gap.height).toBeLessThanOrEqual(
                list.y + list.height,
              );
              expect(symbols.left.x).toBeGreaterThanOrEqual(list.x - 1);
              expect(symbols.right.x + symbols.right.width).toBeLessThanOrEqual(
                layout.textX + 1,
              );
              if (index > 0) {
                const previous = layout.rows[index - 1].gap;
                expect(gap.y - previous.y).toBeGreaterThan(
                  previous.height * 1.12,
                );
              }
              lines.forEach(({ text, size, baseline }) => {
                expect(
                  layout.textX + measureGlyphs(text) * size,
                ).toBeLessThanOrEqual(right);
                expect(baseline - size * 0.72).toBeGreaterThanOrEqual(
                  list.y - 1,
                );
                expect(baseline).toBeLessThanOrEqual(list.y + list.height + 1);
              });
            });
          }),
        ),
      ),
    );
  });

  it("dá mais presença quando há menos itens", () => {
    FORMATS.forEach((format) => {
      const sizes = COUNTS.map((count) => {
        const scene = createIndexScene(count, { format });
        const { rows, fontSize } = getIndexLayout(scene, MEASURER);
        return { gap: rows[0].gap.width, fontSize };
      });
      sizes.slice(1).forEach(({ gap }, index) => {
        expect(gap).toBeLessThanOrEqual(sizes[index].gap);
      });
      expect(sizes[3].fontSize).toBeGreaterThan(sizes[10].fontSize * 1.4);
    });
  });

  it("mantém as margens do Story e libera o espaço do título", () => {
    const scene = createIndexScene(5, { hasTitle: true });
    const { list, captionBaseline } = getPageFrame(scene);
    const { height, width } = INDEX_SIZES["9:16"];
    expect(list.y).toBeGreaterThan(STORY_MARGINS.top);
    expect(list.x).toBeGreaterThanOrEqual(STORY_MARGINS.side);
    expect(list.x + list.width).toBeLessThanOrEqual(width - STORY_MARGINS.side);
    expect(captionBaseline).toBeLessThan(height - STORY_MARGINS.bottom);
    expect(captionBaseline - 30).toBeGreaterThan(list.y + list.height);
    expect(getPageFrame({ ...scene, hasTitle: false }).list.y).toBe(
      STORY_MARGINS.top,
    );
  });

  it("quebra um texto longo em vez de encolher demais", () => {
    const scene = createIndexScene(4, {}, ["melhor show da vida ja", "sol"]);
    const [long, short] = getIndexLayout(scene, MEASURER).rows;
    expect(long.lines).toHaveLength(2);
    expect(short.lines).toHaveLength(1);
  });

  it("repete o mesmo resultado", () => {
    const scene = createIndexScene(7, {}, TEXTS);
    expect(getIndexLayout(scene, MEASURER)).toEqual(
      getIndexLayout(scene, MEASURER),
    );
  });
});

describe("prefixos e ficha", () => {
  it("numera, usa meses ou esconde", () => {
    expect(COUNTS.map((count) => getPrefix("numerico", count - 1)).at(-1)).toBe(
      "12",
    );
    expect(getPrefix("numerico", 0)).toBe("01");
    expect(getPrefix("meses", 0)).toBe("JAN");
    expect(getPrefix("meses", 11)).toBe("DEZ");
    expect(getPrefix("nenhum", 3)).toBe("");
  });

  it("encosta a lista no vão quando não há prefixo", () => {
    const scene = createIndexScene(3, { prefix: "nenhum", symbol: "nenhum" });
    const { rows, prefixX } = getIndexLayout(scene, MEASURER);
    expect(Math.abs(rows[0].gap.x - prefixX)).toBeLessThanOrEqual(1);
  });

  it("assina com nome e ano, com padrões para campos vazios", () => {
    expect(getIndexCaption({ captionName: "", captionYear: "" })).toBe(
      "gap[] · 2027",
    );
    expect(getIndexCaption({ captionName: " pp ", captionYear: "2026" })).toBe(
      "pp[] · 2026",
    );
  });
});

describe("cor dos símbolos", () => {
  it("segue a foto, e o destaque da linha vem primeiro", () => {
    const [item] = createItems(1);
    const scene = createIndexScene(3, { symbolMode: "foto" });
    const withPhoto = { ...item, photo: createPhoto("#1A5CFF") };
    expect(getItemColor(scene, withPhoto)).toBe("#1A5CFF");
    expect(getItemColor(scene, { ...withPhoto, color: "#EC008C" })).toBe(
      "#EC008C",
    );
  });

  it("acompanha o contraste do papel quando é fixa", () => {
    const [item] = createItems(1);
    const light = createIndexScene(3, { paperColor: "#F2F2EC" });
    const dark = createIndexScene(3, { paperColor: "#141416" });
    expect(getItemColor(light, item)).toBe("#141416");
    expect(getItemColor(dark, item)).toBe("#FAFAF7");
    expect(getItemColor({ ...dark, symbolColor: "#FFD600" }, item)).toBe(
      "#FFD600",
    );
  });
});

describe("desenho", () => {
  it("escreve título, prefixos, textos e ficha dentro da página", () => {
    FORMATS.forEach((format) => {
      const { context, texts } = createContext();
      drawIndex(
        context,
        createIndexScene(12, { format, prefix: "meses", hasTitle: true }),
      );
      const written = texts.map(({ text }) => text);
      expect(written).toEqual(
        expect.arrayContaining(["ÍNDICE", "JAN", "DEZ", "gap[] · 2027"]),
      );
      const { width, height } = INDEX_SIZES[format];
      texts
        .filter(({ text }) => text !== "ÍNDICE" && !text.includes("·"))
        .forEach(({ left, right, baseline }) => {
          expect(left).toBeGreaterThan(0);
          expect(right).toBeLessThan(width);
          expect(baseline).toBeLessThan(height);
        });
    });
  });

  it("começa sem título na peça", () => {
    const { context, texts } = createContext();
    drawIndex(context, createIndexScene(5));
    expect(texts.map(({ text }) => text)).not.toContain("ÍNDICE");
  });

  it("usa o mesmo recorte na lista e no destaque, sem borda vazia", () => {
    const photo = createPhoto();
    const items = createItems(4);
    items[2] = {
      ...items[2],
      photo,
      framing: { zoom: 2.4, panX: 1, panY: -1 },
    };
    const scene = createIndexScene(4, { items });
    const record = (draw: (context: CanvasRenderingContext2D) => unknown) => {
      const { context } = createContext();
      const calls: number[][] = [];
      Object.assign(context, {
        drawImage: (_: unknown, ...values: number[]) => calls.push(values),
      });
      draw(context);
      return calls;
    };
    const [inList] = record((context) => drawIndex(context, scene));
    const [inFocus] = record((context) => drawFocusedItem(context, scene, 2));
    const [x, y, width, height] = inList;
    inFocus
      .slice(0, 4)
      .forEach((value, index) => expect(value).toBeCloseTo(inList[index], 6));
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(photo.source.width);
    expect(y + height).toBeLessThanOrEqual(photo.source.height);
    expect(width).toBeCloseTo(height, 6);
  });
});

describe("lista", () => {
  const importPhotos = (photos: IndexPhoto[]) => {
    getState().startProcessing("importacao");
    photos.forEach(getState().addPhoto);
    getState().finishProcessing("importacao");
  };

  it("abre com 5 itens de exemplo e dois destaques", () => {
    const { items } = getState();
    expect(items.map(({ text }) => text)).toEqual([
      "disco",
      "viagem",
      "show",
      "filme",
      "cidade",
    ]);
    expect(items.filter(({ color }) => color !== null)).toHaveLength(2);
  });

  it("vai de 2 a 12 linhas", () => {
    for (let index = 0; index < 20; index += 1) getState().addItem();
    expect(getState().items).toHaveLength(12);
    expect(new Set(getState().items.map(({ block }) => block)).size).toBe(12);
    getState().items.forEach(({ id }) => getState().removeItem(id));
    expect(getState().items).toHaveLength(2);
  });

  it("reordena levando foto, texto, cor e enquadramento", () => {
    importPhotos([createPhoto()]);
    const [first] = getState().items;
    const framing = { zoom: 2, panX: 0.3, panY: 0 };
    getState().setFraming(first.id, framing);
    getState().setColor(first.id, "#FFD600");
    getState().moveItem(first.id, -1);
    expect(getState().items[0].id).toBe(first.id);
    getState().moveItem(first.id, 1);
    expect(getState().items[1]).toMatchObject({
      id: first.id,
      text: "disco",
      color: "#FFD600",
      framing,
    });
    expect(getState().items[1].photo).not.toBeNull();
  });

  it("preenche os vãos vazios e depois cria linhas", () => {
    const photos = Array.from({ length: 8 }, () => createPhoto());
    importPhotos(photos);
    const { items } = getState();
    expect(items).toHaveLength(8);
    expect(items.map(({ photo }) => photo)).toEqual(photos);
    expect(items[0].text).toBe("disco");
    expect(items[7].text).toBe("");
  });

  it("libera a foto que passa do limite ou chega tarde", () => {
    const photos = Array.from({ length: 13 }, () => createPhoto());
    importPhotos(photos);
    expect(countIndexPhotos(getState())).toBe(12);
    expect(photos[12].source.width).toBe(0);
    const late = createPhoto();
    getState().addPhoto(late);
    expect(late.source.width).toBe(0);
  });

  it("libera fotos ao trocar, voltar ao bloco, remover e sair", () => {
    const photos = Array.from({ length: 4 }, () => createPhoto());
    importPhotos(photos);
    const ids = getState().items.map(({ id }) => id);

    getState().setFraming(ids[0], { zoom: 3, panX: 1, panY: 1 });
    getState().startProcessing("importacao");
    getState().setPhoto(ids[0], createPhoto());
    getState().finishProcessing("importacao");
    expect(photos[0].source.width).toBe(0);
    expect(getState().items[0].framing).toEqual(DEFAULT_FRAMING);

    getState().setPhoto(ids[1], null);
    expect(photos[1].source.width).toBe(0);
    getState().removeItem(ids[2]);
    expect(photos[2].source.width).toBe(0);
    getState().reset();
    expect(photos[3].source.width).toBe(0);
    expect(countIndexPhotos(getState())).toBe(0);
    expect(getState().items[0].text).toBe("disco");
  });

  it("trava a edição durante importação e exportação", () => {
    (["importacao", "exportacao"] as const).forEach((processing) => {
      const { items, format } = getState();
      getState().startProcessing(processing);
      expect(getState().startProcessing("exportacao")).toBe(false);
      getState().addItem();
      getState().setText(items[0].id, "outro");
      getState().moveItem(items[0].id, 1);
      getState().removeItem(items[0].id);
      getState().updateSettings({ format: "4:5" });
      expect(getState().items).toBe(items);
      expect(getState().format).toBe(format);
      getState().finishProcessing(processing);
    });
  });
});
