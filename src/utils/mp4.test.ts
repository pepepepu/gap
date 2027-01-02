import { describe, expect, it } from "vitest";
import { getCodecs, getFrameCount, getFrameTimestamp } from "./codificacao";
import { readVideoTrack } from "./leituraDeMp4";
import { createMp4, type EncodedSample } from "./mp4";

const DESCRIPTION = new Uint8Array([1, 0x4d, 0x40, 0x28, 0xff, 0xe0, 0]);

const createSamples = (count: number): EncodedSample[] =>
  Array.from({ length: count }, (_, index) => ({
    data: new Uint8Array(10 + (index % 7)).fill(index % 251),
    timestamp: getFrameTimestamp(index),
    isKey: index % 30 === 0,
  }));

const createFile = (samples: EncodedSample[]) =>
  createMp4({
    width: 1080,
    height: 1920,
    frameRate: 30,
    description: DESCRIPTION,
    samples,
  });

const readType = (bytes: Uint8Array, offset: number) =>
  String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));

describe("mp4", () => {
  it("grava o índice antes dos quadros", async () => {
    const bytes = new Uint8Array(
      await createFile(createSamples(4)).arrayBuffer(),
    );
    const view = new DataView(bytes.buffer);
    const types: string[] = [];
    let offset = 0;
    while (offset < bytes.length) {
      types.push(readType(bytes, offset));
      offset += view.getUint32(offset);
    }
    expect(types).toEqual(["ftyp", "moov", "mdat"]);
    expect(offset).toBe(bytes.length);
  });

  it("mantém todos os quadros, tempos e dados", async () => {
    for (const count of [1, 30, 61, 450]) {
      const samples = createSamples(count);
      const file = createFile(samples);
      const track = await readVideoTrack(file);
      const bytes = new Uint8Array(await file.arrayBuffer());
      expect(track.samples).toHaveLength(count);
      expect(track.codec).toBe("avc1.4D4028");
      expect([track.width, track.height, track.rotation]).toEqual([
        1080, 1920, 0,
      ]);
      track.samples.forEach(({ offset, size, time, isKey }, index) => {
        expect(time).toBeCloseTo(index / 30, 6);
        expect(isKey).toBe(index % 30 === 0);
        expect(bytes.subarray(offset, offset + size)).toEqual(
          samples[index].data,
        );
      });
    }
  });

  it("recupera a ordem de exibição quando os quadros são reordenados", async () => {
    const order = [0, 2, 1, 4, 3];
    const samples = order.map((position, index) => ({
      data: new Uint8Array([index]),
      timestamp: getFrameTimestamp(position),
      isKey: index === 0,
    }));
    const track = await readVideoTrack(createFile(samples));
    track.samples.forEach(({ time }, index) =>
      expect(time).toBeCloseTo(order[index] / 30, 6),
    );
  });

  it("recusa arquivos sem índice", async () => {
    await expect(readVideoTrack(new Blob(["vazio"]))).rejects.toThrow();
  });
});

describe("ritmo da exportação", () => {
  it("calcula quadros e instantes a 30 por segundo", () => {
    expect(getFrameCount(15000)).toBe(450);
    expect(getFrameCount(6000)).toBe(180);
    expect(getFrameCount(3033.4)).toBe(91);
    expect([0, 1, 2, 3].map(getFrameTimestamp)).toEqual([
      0, 33333, 66667, 100000,
    ]);
  });

  it("escolhe o nível conforme o tamanho", () => {
    expect(getCodecs(1080, 1920)[0]).toBe("avc1.4D0028");
    expect(getCodecs(1080, 1080)[0]).toBe("avc1.4D0028");
    expect(getCodecs(1920, 1080)).toEqual([
      "avc1.4D0028",
      "avc1.42E028",
      "avc1.640028",
    ]);
    expect(getCodecs(2160, 2160)[0]).toBe("avc1.4D0032");
  });
});
