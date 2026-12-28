import React from "react";
import { cancelExit, confirmExit } from "../../../hooks/useNavegacao";
import { useTemporada } from "../../../hooks/useTemporada";
import { countVideos } from "../../../render/retrospectiva/amostragem";
import { useLacunaStore } from "../../../store/useLacunaStore";
import { useRetrospectivaStore } from "../../../store/useRetrospectivaStore";
import { Confirmacao } from "../../molecules";

export const ConfirmacaoDeSaida: React.FC = () => {
  const season = useTemporada();
  const isOpen = useLacunaStore((state) => state.isConfirmingExit);
  const hasClips = useRetrospectivaStore((state) => countVideos(state) > 0);
  const media = hasClips ? "As fotos e os vídeos" : "As fotos";
  const hasVideo = useRetrospectivaStore(
    (state) => state.processing === "video",
  );

  if (!isOpen) return null;

  return (
    <Confirmacao
      title={season.exitTitle}
      description={
        hasVideo
          ? `${hasClips ? "As fotos, os vídeos" : "As fotos"} e a gravação que você não salvou serão descartados.`
          : `${media} serão ${hasClips ? "descartados" : "descartadas"}.`
      }
      confirmLabel="Sair"
      cancelLabel="Continuar"
      onConfirm={confirmExit}
      onCancel={cancelExit}
    />
  );
};
