export const formatSeconds = (duration: number) =>
  `${(duration / 1000).toFixed(1).replace(".", ",")}s`;
