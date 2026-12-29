import React from "react";
import { cancelExit, confirmExit } from "../../../hooks/useNavegacao";
import { useLacunaStore } from "../../../store/useLacunaStore";
import { Confirmacao } from "../../molecules";

export const ConfirmacaoDoRastro: React.FC = () => {
  const isOpen = useLacunaStore((state) => state.isConfirmingExit);
  if (!isOpen) return null;

  return (
    <Confirmacao
      title="Sair do Rastro?"
      description="O vídeo e o rastreamento serão descartados."
      confirmLabel="Sair"
      cancelLabel="Continuar"
      onConfirm={confirmExit}
      onCancel={cancelExit}
    />
  );
};
