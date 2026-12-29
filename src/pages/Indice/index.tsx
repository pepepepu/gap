import React, { useEffect } from "react";
import {
  ControleEstiloDoIndice,
  ControleLayoutDoIndice,
  ControleTextoDoIndice,
  EstruturaDeModo,
  ItensDoIndice,
  PalcoDoIndice,
  Processamento,
  type Aba,
} from "../../components";
import { INDEX_MODE } from "../../constants/modos";
import { exportIndex } from "../../hooks/exportacaoDoIndice";
import { useImportacaoDoIndice } from "../../hooks/useImportacaoDoIndice";
import { useTelaAcesa } from "../../hooks/useTelaAcesa";
import { releasePageGrain } from "../../render/retrospectiva/graoDaPagina";
import { useIndiceStore } from "../../store/useIndiceStore";

export const Indice: React.FC = () => {
  const { inputRef, handleFiles, progress, openFilePicker, cancelImport } =
    useImportacaoDoIndice();
  const processing = useIndiceStore((state) => state.processing);
  const isBusy = processing !== null;
  useTelaAcesa(processing === "importacao");

  useEffect(
    () => () => {
      useIndiceStore.getState().reset();
      releasePageGrain();
    },
    [],
  );

  const tabs: Aba[] = [
    {
      id: "itens",
      label: "Itens",
      icon: "lista",
      content: <ItensDoIndice openFilePicker={openFilePicker} />,
    },
    {
      id: "layout",
      label: "Layout",
      icon: "modelo",
      content: <ControleLayoutDoIndice />,
    },
    {
      id: "texto",
      label: "Texto",
      icon: "texto",
      content: <ControleTextoDoIndice />,
    },
    {
      id: "estilo",
      label: "Estilo",
      icon: "estilo",
      content: <ControleEstiloDoIndice />,
    },
  ];

  return (
    <EstruturaDeModo
      mode={INDEX_MODE}
      tabs={tabs}
      toolsLabel="Ferramentas do índice"
      exportLabel="Exportar PNG"
      isBusy={isBusy}
      isExporting={processing === "exportacao"}
      onExport={() => void exportIndex()}
      inputs={
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          aria-label="Adicionar fotos"
          disabled={isBusy}
          style={{ display: "none" }}
          onChange={handleFiles}
        />
      }
    >
      <PalcoDoIndice />
      {processing === "importacao" && (
        <Processamento
          label="Preparando fotos"
          detail={progress}
          onCancel={cancelImport}
        />
      )}
      {processing === "exportacao" && <Processamento label="Gerando PNG" />}
    </EstruturaDeModo>
  );
};
