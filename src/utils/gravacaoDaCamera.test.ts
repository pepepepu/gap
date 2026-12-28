import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { canRecordStream, recordStream } from "./gravacaoDaCamera";

class FakeRecorder {
  static current: FakeRecorder;
  static supported: string[] = [];
  static isTypeSupported = (type: string) =>
    FakeRecorder.supported.some((name) => type.startsWith(name));

  state = "inactive";
  mimeType: string;
  content = "video";
  onstart: (() => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: (() => void) | null = null;
  ondataavailable: ((event: { data: Blob }) => void) | null = null;

  constructor(_: MediaStream, { mimeType = "" }: { mimeType?: string }) {
    this.mimeType = mimeType;
    FakeRecorder.current = this;
  }

  start() {
    this.state = "recording";
    this.onstart?.();
  }

  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob([this.content]) });
    this.onstop?.();
  }
}

const stream = {} as MediaStream;

beforeEach(() => {
  vi.useFakeTimers();
  FakeRecorder.supported = ["video/mp4", "video/webm"];
  vi.stubGlobal("MediaRecorder", FakeRecorder);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("gravação da câmera", () => {
  it("prefere MP4 e usa WebM quando ele não existe", () => {
    const first = recordStream(stream, () => undefined);
    first.result.catch(() => undefined);
    first.cancel();
    expect(FakeRecorder.current.mimeType).toContain("video/mp4");

    FakeRecorder.supported = ["video/webm"];
    recordStream(stream, () => undefined).result.catch(() => undefined);
    expect(FakeRecorder.current.mimeType).toContain("video/webm");
  });

  it("para sozinha em 15 segundos", async () => {
    const times: number[] = [];
    const { result } = recordStream(stream, (time) => times.push(time));
    vi.advanceTimersByTime(14800);
    expect(FakeRecorder.current.state).toBe("recording");
    vi.advanceTimersByTime(400);
    expect(FakeRecorder.current.state).toBe("inactive");
    expect(Math.max(...times)).toBe(15000);
    expect((await result).size).toBeGreaterThan(0);
  });

  it("completa 1 segundo quando a parada vem antes", async () => {
    const { result, stop } = recordStream(stream, () => undefined);
    vi.advanceTimersByTime(300);
    stop();
    expect(FakeRecorder.current.state).toBe("recording");
    vi.advanceTimersByTime(800);
    expect(FakeRecorder.current.state).toBe("inactive");
    expect((await result).type).toBe("video/mp4");
  });

  it("para na hora depois de 1 segundo", () => {
    const { stop } = recordStream(stream, () => undefined);
    vi.advanceTimersByTime(2000);
    stop();
    expect(FakeRecorder.current.state).toBe("inactive");
  });

  it("recusa uma gravação vazia ou cancelada", async () => {
    const empty = recordStream(stream, () => undefined);
    FakeRecorder.current.content = "";
    empty.stop(true);
    await expect(empty.result).rejects.toThrow("Gravação vazia");

    const canceled = recordStream(stream, () => undefined);
    canceled.cancel();
    await expect(canceled.result).rejects.toThrow("Gravação cancelada");
  });

  it("reconhece um navegador sem gravação", () => {
    expect(canRecordStream()).toBe(true);
    vi.stubGlobal("MediaRecorder", undefined);
    expect(canRecordStream()).toBe(false);
  });
});
