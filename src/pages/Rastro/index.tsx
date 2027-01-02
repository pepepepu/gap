import React, { useEffect, useRef, type ChangeEvent } from "react";
import {
  ControleEstiloDoRastro,
  ControleRastro,
  ControleVideoDoRastro,
  EstruturaDeModo,
  ExportacaoDoRastro,
  PalcoDoRastro,
  Processamento,
  type Aba,
} from "../../components";
import { TRACE_MODE } from "../../constants/modos";
import {
  cancelAnalysis,
  loadTraceVideo,
  releaseTargetReader,
  openExample,
} from "../../hooks/analiseDoRastro";
import { useTelaAcesa } from "../../hooks/useTelaAcesa";
import { releasePageGrain } from "../../render/retrospectiva/graoDaPagina";
import { useLacunaStore } from "../../store/useLacunaStore";
import {
  selectHasChanges,
  selectMedia,
  useRastroStore,
} from "../../store/useRastroStore";
import { canExportVideo, UNSUPPORTED_VIDEO_NOTICE } from "../../utils/gravacao";

const startExport = () => {
  const { setNotice } = useLacunaStore.getState();
  if (!canExportVideo()) {
    setNotice(UNSUPPORTED_VIDEO_NOTICE);
    return;
  }
  const state = useRastroStore.getState();
  if (selectHasChanges(state)) {
    setNotice("Há alvos sem rastreio. Toque em Rastrear antes de exportar.");
    return;
  }
  if (!selectMedia(state)) {
    setNotice(
      "O vídeo de exemplo ainda não abriu. Tente de novo ou carregue um vídeo.",
    );
    return;
  }
  if (state.startProcessing("video")) setNotice(null);
};

const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (file) void loadTraceVideo(file);
};

export const Rastro: React.FC = () => {
  const inputRef = useRef<HTMLInputElement>(null);
  const processing = useRastroStore((state) => state.processing);
  const progress = useRastroStore((state) => state.progress);
  const isTarget = useRastroStore((state) => state.detection === "alvo");
  const analysisLabel = isTarget ? "Rastreando alvos" : "Rastreando objetos";
  const isBusy = processing !== null;
  useTelaAcesa(processing === "analise");

  useEffect(() => {
    const controller = new AbortController();
    void openExample(controller.signal);
    return () => {
      controller.abort();
      cancelAnalysis();
      releaseTargetReader();
      useRastroStore.getState().reset();
      releasePageGrain();
    };
  }, []);

  const tabs: Aba[] = [
    {
      id: "video",
      label: "Vídeo",
      icon: "filme",
      content: (
        <ControleVideoDoRastro
          openFilePicker={() => inputRef.current?.click()}
        />
      ),
    },
    {
      id: "rastro",
      label: "Rastro",
      icon: "rastro",
      content: <ControleRastro />,
    },
    {
      id: "estilo",
      label: "Estilo",
      icon: "estilo",
      content: <ControleEstiloDoRastro />,
    },
  ];

  return (
    <>
      <EstruturaDeModo
        mode={TRACE_MODE}
        tabs={tabs}
        toolsLabel="Ferramentas do rastro"
        exportLabel="Exportar vídeo"
        isBusy={isBusy}
        isExporting={isBusy}
        isDialogOpen={processing === "video"}
        onExport={startExport}
        inputs={
          <input
            ref={inputRef}
            type="file"
            accept="video/*"
            aria-label="Carregar vídeo"
            disabled={isBusy}
            style={{ display: "none" }}
            onChange={handleFile}
          />
        }
      >
        <PalcoDoRastro />
        {processing === "analise" && (
          <Processamento
            label={analysisLabel}
            detail={`${analysisLabel} · ${Math.round(progress * 100)}%`}
            progress={progress}
            onCancel={cancelAnalysis}
          />
        )}
      </EstruturaDeModo>
      {processing === "video" && <ExportacaoDoRastro />}
    </>
  );
};
