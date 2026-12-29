const REVOKE_DELAY = 10000;

export const downloadFile = (file: Blob, fileName: string) => {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.download = fileName;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY);
};

export const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export const canShareFile = (file: File) =>
  window.matchMedia("(pointer: coarse)").matches &&
  typeof navigator.share === "function" &&
  Boolean(navigator.canShare?.({ files: [file] }));

export const shareFile = async (file: File, onRefused: () => void) => {
  try {
    await navigator.share({ files: [file] });
  } catch (error) {
    const isCancelled =
      error instanceof DOMException && error.name === "AbortError";
    if (!isCancelled) onRefused();
  }
};
