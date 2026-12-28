import { useLacunaStore } from "../store/useLacunaStore";

let controller: AbortController | null = null;

export const cancelMediaLoad = () => controller?.abort();

export const runMediaLoad = async (
  load: (signal: AbortSignal) => Promise<void>,
) => {
  const { getState } = useLacunaStore;
  if (getState().processing) return;

  const current = new AbortController();
  controller = current;
  getState().setProcessing("midia");
  try {
    await load(current.signal);
  } finally {
    if (controller === current) controller = null;
    if (getState().processing === "midia") getState().setProcessing(null);
  }
};
