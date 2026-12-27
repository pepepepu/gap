import React from "react";
import { cancelExit, confirmExit } from "../../../hooks/useNavegacao";
import { useTemporada } from "../../../hooks/useTemporada";
import { useLacunaStore } from "../../../store/useLacunaStore";
import { useRetrospectivaStore } from "../../../store/useRetrospectivaStore";
import { Confirmacao } from "../../molecules";

export const ConfirmacaoDeSaida: React.FC = () => {
  const season = useTemporada();
  const isOpen = useLacunaStore((state) => state.isConfirmingExit);
  const hasVideo = useRetrospectivaStore(
    (state) => state.processing === "video",
  );

  if (!isOpen) return null;

  return (
    <Confirmacao
      title={season.exitTitle}
      description={
        hasVideo
          ? "As fotos e o vídeo que você não salvou serão descartados."
          : "As fotos serão descartadas."
      }
      confirmLabel="Sair"
      cancelLabel="Continuar"
      onConfirm={confirmExit}
      onCancel={cancelExit}
    />
  );
};
