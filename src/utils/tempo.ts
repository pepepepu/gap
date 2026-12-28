export const formatSeconds = (duration: number) =>
  `${(duration / 1000).toFixed(1).replace(".", ",")}s`;

export const formatClock = (seconds: number) => {
  const tenths = Math.round(seconds * 10);
  const minutes = Math.floor(tenths / 600);
  const rest = ((tenths % 600) / 10).toFixed(1).padStart(4, "0");
  return `${minutes}:${rest}`;
};

export const formatTimer = (duration: number) => {
  const seconds = Math.floor(duration / 1000);
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
};
