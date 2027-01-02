import React, { useCallback, useEffect, useState } from "react";
import {
  ControleEstiloRetrospectiva,
  ControleModelo,
  ControleRitmo,
  ControleTextoRetrospectiva,
  EstruturaDeModo,
  ExportacaoDaRetrospectiva,
  GerenciadorDeFotos,
  PalcoRetrospectiva,
  Processamento,
  type Aba,
} from "../../components";
import { getRetrospectiveMode } from "../../constants/modos";
import { cancelResample } from "../../hooks/reamostragem";
import { useImagemDeFundo } from "../../hooks/useImagemDeFundo";
import { useImportacaoDeFotos } from "../../hooks/useImportacaoDeFotos";
import { useTelaAcesa } from "../../hooks/useTelaAcesa";
import { useTemporada } from "../../hooks/useTemporada";
import { releasePageGrain } from "../../render/retrospectiva/graoDaPagina";
import { useLacunaStore } from "../../store/useLacunaStore";
import { useRetrospectivaStore } from "../../store/useRetrospectivaStore";
import { canExportVideo, UNSUPPORTED_VIDEO_NOTICE } from "../../utils/gravacao";

const MEDIA_TAB = "midia";

export const Retrospectiva: React.FC = () => {
  const season = useTemporada();
  const { inputRef, handleFiles, progress, openFilePicker, cancelImport } =
    useImportacaoDeFotos();
  const {
    inputRef: backgroundInputRef,
    handleFile: handleBackgroundFile,
    cancelLoad,
    ...backgroundLoader
  } = useImagemDeFundo();
  const processing = useRetrospectivaStore((state) => state.processing);
  const [selectedTab, setSelectedTab] = useState("modelo");
  const isBusy = processing !== null;
  const isExporting = processing === "video";
  useTelaAcesa(processing === "importacao");
  const closeExport = useCallback(
    () => useRetrospectivaStore.getState().finishProcessing("video"),
    [],
  );

  useEffect(
    () => () => {
      useRetrospectivaStore.getState().reset();
      releasePageGrain();
    },
    [],
  );

  const handleExport = () => {
    const { setNotice } = useLacunaStore.getState();
    if (canExportVideo()) {
      if (useRetrospectivaStore.getState().startProcessing("video")) {
        setNotice(null);
      }
      return;
    }
    setNotice(UNSUPPORTED_VIDEO_NOTICE);
  };

  const selectTab = (id: string) => {
    if (id !== MEDIA_TAB) useRetrospectivaStore.getState().setFocus(null);
    setSelectedTab(id);
  };

  const tabs: Aba[] = [
    {
      id: "modelo",
      label: "Modelo",
      icon: "modelo",
      content: <ControleModelo />,
    },
    {
      id: MEDIA_TAB,
      label: "Mídia",
      icon: "fotos",
      content: <GerenciadorDeFotos openFilePicker={openFilePicker} />,
    },
    {
      id: "texto",
      label: "Texto",
      icon: "texto",
      content: <ControleTextoRetrospectiva />,
    },
    {
      id: "estilo",
      label: "Estilo",
      icon: "estilo",
      content: (
        <ControleEstiloRetrospectiva backgroundLoader={backgroundLoader} />
      ),
    },
    {
      id: "ritmo",
      label: "Ritmo",
      icon: "ritmo",
      content: <ControleRitmo />,
    },
  ];

  return (
    <>
      <EstruturaDeModo
        mode={getRetrospectiveMode(season)}
        tabs={tabs}
        selectedTab={selectedTab}
        onSelectTab={selectTab}
        toolsLabel={season.toolsLabel}
        exportLabel="Exportar vídeo"
        isBusy={isBusy}
        isExporting={isExporting}
        isDialogOpen={isExporting}
        onExport={handleExport}
        inputs={
          <>
            <input
              ref={inputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              aria-label="Adicionar fotos e vídeos"
              disabled={isBusy}
              style={{ display: "none" }}
              onChange={handleFiles}
            />
            <input
              ref={backgroundInputRef}
              type="file"
              accept="image/*"
              aria-label="Imagem de fundo"
              disabled={isBusy}
              style={{ display: "none" }}
              onChange={handleBackgroundFile}
            />
          </>
        }
      >
        <PalcoRetrospectiva
          isSuspended={isBusy}
          onOpenPhoto={() => setSelectedTab(MEDIA_TAB)}
        />
        {processing === "importacao" && (
          <Processamento
            label="Preparando mídia"
            detail={
              progress
                ? `${progress.isVideo ? "Vídeo" : "Foto"} · ${progress.current} de ${progress.total}`
                : undefined
            }
            onCancel={cancelImport}
          />
        )}
        {processing === "trecho" && (
          <Processamento label="Aplicando trecho" onCancel={cancelResample} />
        )}
        {processing === "fundo" && (
          <Processamento label="Preparando imagem" onCancel={cancelLoad} />
        )}
      </EstruturaDeModo>
      {isExporting && <ExportacaoDaRetrospectiva onClose={closeExport} />}
    </>
  );
};
