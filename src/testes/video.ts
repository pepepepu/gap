class FakeCanvas {
  width = 0;
  height = 0;
  time: number | null = null;

  getContext() {
    return {
      setTransform: () => undefined,
      drawImage: ({ currentTime }: FakeVideo) => {
        this.time = currentTime;
      },
    };
  }
}

export class FakeVideo extends EventTarget {
  readyState = 4;
  videoWidth = 1280;
  videoHeight = 720;
  duration = 40;
  error = null;
  seeking = false;
  paused = true;
  src = "";
  isRemoved = false;
  style = {};
  seeks: number[] = [];
  private time = 0;

  get currentTime() {
    return this.time;
  }

  set currentTime(time: number) {
    this.time = time;
    this.seeking = true;
    this.seeks.push(time);
    queueMicrotask(() => {
      this.seeking = false;
      this.dispatchEvent(new Event("seeked"));
    });
  }

  play = () => Promise.resolve();
  pause = () => undefined;
  load = () => undefined;
  setAttribute = () => undefined;
  removeAttribute = (name: string) => {
    if (name === "src") this.src = "";
  };
  remove = () => {
    this.isRemoved = true;
  };
}

export const createFakeDocument = () => {
  const videos: FakeVideo[] = [];
  const canvases: FakeCanvas[] = [];
  return {
    videos,
    canvases,
    document: {
      body: { appendChild: () => undefined },
      createElement: (tag: string) => {
        if (tag === "video") {
          const video = new FakeVideo();
          videos.push(video);
          return video;
        }
        const canvas = new FakeCanvas();
        canvases.push(canvas);
        return canvas;
      },
    },
  };
};

export const getFrameTimes = (frames: HTMLCanvasElement[]) =>
  frames.map((frame) => (frame as unknown as FakeCanvas).time);
