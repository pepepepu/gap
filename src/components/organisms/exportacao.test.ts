import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ThemeProvider } from "styled-components";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TRACE_MODE } from "../../constants/modos";
import { theme } from "../../styles/theme";
import { BotaoDeSalvar } from "./BotaoDeSalvar";
import { EstruturaDeModo } from "./EstruturaDeModo";

afterEach(() => vi.unstubAllGlobals());

const render = (element: React.ReactElement) =>
  renderToStaticMarkup(createElement(ThemeProvider, { theme }, element));

const countSaveButtons = (markup: string) =>
  (markup.match(/<button[\s\S]*?<\/button>/g) ?? []).filter(
    (button) =>
      /Exportar|Baixar|Salvar/.test(button) &&
      !button.includes("visibility:hidden"),
  ).length;

const noop = () => undefined;

const renderMode = (width: number, isDialogOpen: boolean) => {
  vi.stubGlobal("window", { innerWidth: width });
  return render(
    createElement(EstruturaDeModo, {
      mode: TRACE_MODE,
      tabs: [
        { id: "video", label: "Vídeo", icon: "filme", content: "conteúdo" },
      ],
      toolsLabel: "Ferramentas",
      exportLabel: "Exportar vídeo",
      isBusy: isDialogOpen,
      isExporting: isDialogOpen,
      isDialogOpen,
      onExport: noop,
      inputs: null,
      children: null,
    }),
  );
};

describe("botão de exportar", () => {
  it("aparece uma única vez no celular", () => {
    [320, 390].forEach((width) =>
      expect(countSaveButtons(renderMode(width, false))).toBe(1),
    );
  });

  it("aparece uma única vez no computador", () => {
    expect(countSaveButtons(renderMode(1280, false))).toBe(1);
  });

  it("dá lugar ao botão do vídeo pronto", () => {
    expect(countSaveButtons(renderMode(390, true))).toBe(0);
    [true, false].forEach((canShare) => {
      const markup = render(
        createElement(BotaoDeSalvar, {
          canShare,
          onDownload: noop,
          onShare: noop,
        }),
      );
      expect(countSaveButtons(markup)).toBe(1);
      expect(markup).toContain(canShare ? "Salvar" : "Baixar");
    });
  });
});
