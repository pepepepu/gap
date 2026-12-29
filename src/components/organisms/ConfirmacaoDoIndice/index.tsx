import React from "react";
import { cancelExit, confirmExit } from "../../../hooks/useNavegacao";
import { useLacunaStore } from "../../../store/useLacunaStore";
import { Confirmacao } from "../../molecules";

export const ConfirmacaoDoIndice: React.FC = () => {
  const isOpen = useLacunaStore((state) => state.isConfirmingExit);
  if (!isOpen) return null;

  return (
    <Confirmacao
      title="Sair do Índice?"
      description="As fotos serão descartadas. Os textos e o estilo ficam até você fechar a página."
      confirmLabel="Sair"
      cancelLabel="Continuar"
      onConfirm={confirmExit}
      onCancel={cancelExit}
    />
  );
};
