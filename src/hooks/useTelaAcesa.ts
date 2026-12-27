import { useEffect } from "react";

export const useTelaAcesa = (isActive: boolean) => {
  useEffect(() => {
    if (!isActive || !("wakeLock" in navigator)) return;

    let isCancelled = false;
    let lock: WakeLockSentinel | null = null;

    const requestLock = async () => {
      if (document.hidden) return;
      try {
        const newLock = await navigator.wakeLock.request("screen");
        if (isCancelled) void newLock.release();
        else lock = newLock;
      } catch {
        lock = null;
      }
    };

    void requestLock();
    document.addEventListener("visibilitychange", requestLock);

    return () => {
      isCancelled = true;
      document.removeEventListener("visibilitychange", requestLock);
      void lock?.release();
    };
  }, [isActive]);
};
