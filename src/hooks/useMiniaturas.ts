import { useEffect } from "react";
import {
  selectClip,
  selectIsBusy,
  useLacunaStore,
} from "../store/useLacunaStore";
import { releaseCanvas } from "../utils/imagem";
import { createFilmstrip, drawFilmstrip } from "../utils/miniaturas";

export const useMiniaturas = () => {
  const player = useLacunaStore((state) => selectClip(state)?.player ?? null);
  const isBusy = useLacunaStore(selectIsBusy);
  const isComplete = useLacunaStore(
    ({ filmstrip }) =>
      filmstrip !== null && filmstrip.player === player && filmstrip.isComplete,
  );

  useEffect(() => {
    if (!player || isBusy || isComplete) return;
    const { setFilmstrip } = useLacunaStore.getState();
    const controller = new AbortController();
    const { signal } = controller;
    const canvas = createFilmstrip();

    setFilmstrip({ player, canvas, isComplete: false });
    drawFilmstrip(canvas, player, signal)
      .then(() => {
        if (!signal.aborted) {
          setFilmstrip({ player, canvas, isComplete: true });
        }
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, [player, isBusy, isComplete]);

  useEffect(() => {
    if (!player) return;
    return () => {
      const { filmstrip, setFilmstrip } = useLacunaStore.getState();
      if (filmstrip?.player !== player) return;
      setFilmstrip(null);
      releaseCanvas(filmstrip.canvas);
    };
  }, [player]);
};
