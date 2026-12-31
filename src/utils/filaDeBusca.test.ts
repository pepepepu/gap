import { describe, expect, it, vi } from "vitest";
import { createSeekQueue } from "./filaDeBusca";

const createVideo = (hasFastSeek = false) => {
  const events = new EventTarget();
  const requests: { time: number; isFast: boolean }[] = [];
  let position = 0;
  let isSeeking = false;
  let overlaps = 0;
  const request = (time: number, isFast: boolean) => {
    if (isSeeking) overlaps += 1;
    isSeeking = true;
    position = time;
    requests.push({ time, isFast });
  };
  const video = Object.assign(events, {
    get seeking() {
      return isSeeking;
    },
  });
  Object.defineProperties(video, {
    seeking: { get: () => isSeeking },
    currentTime: {
      get: () => position,
      set: (time: number) => request(time, false),
    },
    ...(hasFastSeek && {
      fastSeek: { value: (time: number) => request(time, true) },
    }),
  });
  return {
    video: video as unknown as HTMLVideoElement,
    requests,
    getOverlaps: () => overlaps,
    finish: () => {
      isSeeking = false;
      events.dispatchEvent(new Event("seeked"));
    },
  };
};

describe("fila de busca", () => {
  it("mantém só uma busca em voo e guarda apenas o último pedido", () => {
    const { video, requests, getOverlaps, finish } = createVideo();
    const { seek } = createSeekQueue(video, () => undefined);
    for (let index = 1; index <= 60; index += 1) seek(index);
    expect(requests).toEqual([{ time: 1, isFast: false }]);
    finish();
    expect(requests.map(({ time }) => time)).toEqual([1, 60]);
    finish();
    finish();
    expect(requests).toHaveLength(2);
    expect(getOverlaps()).toBe(0);
  });

  it("espera uma busca iniciada por outra parte do app", () => {
    const { video, requests, getOverlaps, finish } = createVideo();
    video.currentTime = 9;
    createSeekQueue(video, () => undefined).seek(3);
    expect(requests).toHaveLength(1);
    finish();
    expect(requests[1].time).toBe(3);
    expect(getOverlaps()).toBe(0);
  });

  it("aproxima nos saltos longos e termina no ponto exato", () => {
    const { video, requests, finish } = createVideo(true);
    const { seek } = createSeekQueue(video, () => undefined);
    seek(20);
    finish();
    finish();
    seek(20.2);
    expect(requests).toEqual([
      { time: 20, isFast: true },
      { time: 20, isFast: false },
      { time: 20.2, isFast: false },
    ]);
  });

  it("desenha a cada quadro pronto e para ao soltar", () => {
    const { video, requests, finish } = createVideo();
    const onFrame = vi.fn();
    const { seek, stop } = createSeekQueue(video, onFrame);
    seek(1);
    seek(2);
    finish();
    expect(onFrame).toHaveBeenCalledTimes(1);
    seek(3);
    stop();
    finish();
    expect(onFrame).toHaveBeenCalledTimes(1);
    expect(requests).toHaveLength(2);
  });
});
