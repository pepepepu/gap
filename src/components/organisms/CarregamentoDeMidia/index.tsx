import React from "react";
import { cancelMediaLoad } from "../../../hooks/carregamentoDeMidia";
import { useLacunaStore } from "../../../store/useLacunaStore";
import { Processamento } from "../Processamento";

export const CarregamentoDeMidia: React.FC = () => {
  const isLoading = useLacunaStore((state) => state.processing === "midia");
  if (!isLoading) return null;

  return <Processamento label="Abrindo vídeo" onCancel={cancelMediaLoad} />;
};
