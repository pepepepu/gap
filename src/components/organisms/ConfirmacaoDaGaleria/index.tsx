import React from "react";
import { cancelExit, confirmExit } from "../../../hooks/useNavegacao";
import { useLacunaStore } from "../../../store/useLacunaStore";
import { Confirmacao } from "../../molecules";

export const ConfirmacaoDaGaleria: React.FC = () => {
  const isOpen = useLacunaStore((state) => state.isConfirmingExit);
  const hasMedia = useLacunaStore((state) => state.mediaFile !== null);
  const isVideo = useLacunaStore((state) => state.clip !== null);
  const hasFailed = useLacunaStore((state) => state.draftStatus === "failed");

  if (!isOpen) return null;

  const getDescription = () => {
    if (!hasMedia) {
      return "O rascunho só é guardado depois que você envia uma foto ou um vídeo. Se fechar a página, o texto se perde.";
    }
    return hasFailed
      ? `O rascunho não pôde ser guardado. Se fechar a página, ${isVideo ? "o vídeo" : "a foto"} e os ajustes se perdem.`
      : "O rascunho fica guardado neste aparelho e volta quando você abrir a Galeria.";
  };

  return (
    <Confirmacao
      title="Sair da Galeria?"
      description={getDescription()}
      confirmLabel="Sair"
      cancelLabel="Continuar"
      onConfirm={confirmExit}
      onCancel={cancelExit}
    />
  );
};
