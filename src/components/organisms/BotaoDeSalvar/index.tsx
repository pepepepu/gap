import React from "react";
import { Button, Icone } from "../../atoms";

interface BotaoDeSalvarProps {
  canShare: boolean;
  onDownload: () => void;
  onShare: () => void;
}

export const BotaoDeSalvar: React.FC<BotaoDeSalvarProps> = ({
  canShare,
  onDownload,
  onShare,
}) => (
  <Button variant="primary" onClick={canShare ? onShare : onDownload}>
    <Icone name={canShare ? "exportar" : "baixar"} size="1.1rem" />
    {canShare ? "Salvar" : "Baixar"}
  </Button>
);
