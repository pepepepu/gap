import gsap from "gsap";
import React, { useRef, useState } from "react";
import {
  Box,
  Button,
  ControleCorFundo,
  ControleCorTexto,
  ControleForma,
  ControleFormato,
  ControleOrdem,
  ControleOrientacao,
  ControleQuantidade,
  ControleSeparador,
  ControleTamanhoRecorte,
  ControleTamanhoTexto,
  ControleTexto,
  Icone,
  Text,
} from "../../components";
import {
  DrawerBody,
  DrawerContainer,
  DrawerHeader,
  IconCircle,
  MainMenuRow,
  MenuButton,
} from "../../components/molecules/CanvasComponents";
import { useExportacao } from "../../hooks/useExportacao";
import { useLacunaStore } from "../../store/useLacunaStore";

type MenuType =
  "text" | "colors" | "format" | "layout" | "separator" | "cutout" | null;

export const ControlAreaMobile: React.FC = () => {
  const { isExporting, handleExport } = useExportacao();
  const randomizePositions = useLacunaStore(
    (state) => state.randomizePositions,
  );

  const [activeMenu, setActiveMenu] = useState<MenuType>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const isAnimating = useRef(false);

  const handleActionClick = (
    e: React.MouseEvent<HTMLButtonElement>,
    action: () => void,
  ) => {
    gsap.fromTo(
      e.currentTarget,
      { scale: 0.85 },
      { scale: 1, duration: 0.4, ease: "elastic.out(1, 0.5)" },
    );
    action();
  };

  const changeMenu = (
    menu: MenuType,
    e?: React.MouseEvent<HTMLButtonElement>,
  ) => {
    if (isAnimating.current) return;

    if (e) {
      gsap.fromTo(
        e.currentTarget,
        { scale: 0.85 },
        { scale: 1, duration: 0.4, ease: "elastic.out(1, 0.5)" },
      );
    }

    isAnimating.current = true;
    const isEnteringSubmenu = menu !== null;

    gsap.to(contentRef.current, {
      x: isEnteringSubmenu ? -40 : 40,
      opacity: 0,
      duration: 0.15,
      ease: "power2.in",
      onComplete: () => {
        setActiveMenu(menu);

        if (contentRef.current?.parentElement) {
          contentRef.current.parentElement.scrollTop = 0;
        }

        gsap.fromTo(
          contentRef.current,
          { x: isEnteringSubmenu ? 40 : -40, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.25,
            ease: "power2.out",
            onComplete: () => {
              isAnimating.current = false;
            },
          },
        );
      },
    });
  };

  const renderMainMenu = () => (
    <MainMenuRow>
      <MenuButton onClick={(e) => changeMenu("text", e)}>
        <IconCircle>
          <Icone name="texto" size="1.5rem" />
        </IconCircle>
        <Text size="0.75rem" weight="600">
          Texto
        </Text>
      </MenuButton>
      <MenuButton onClick={(e) => changeMenu("colors", e)}>
        <IconCircle>
          <Icone name="cores" size="1.5rem" />
        </IconCircle>
        <Text size="0.75rem" weight="600">
          Cores
        </Text>
      </MenuButton>
      <MenuButton onClick={(e) => changeMenu("format", e)}>
        <IconCircle>
          <Icone name="formato" size="1.5rem" />
        </IconCircle>
        <Text size="0.75rem" weight="600">
          Formato
        </Text>
      </MenuButton>
      <MenuButton onClick={(e) => changeMenu("layout", e)}>
        <IconCircle>
          <Icone name="layout" size="1.5rem" />
        </IconCircle>
        <Text size="0.75rem" weight="600">
          Layout
        </Text>
      </MenuButton>
      <MenuButton onClick={(e) => changeMenu("separator", e)}>
        <IconCircle>
          <Icone name="separador" size="1.5rem" />
        </IconCircle>
        <Text size="0.75rem" weight="600">
          Separador
        </Text>
      </MenuButton>
      <MenuButton onClick={(e) => changeMenu("cutout", e)}>
        <IconCircle>
          <Icone name="recorte" size="1.5rem" />
        </IconCircle>
        <Text size="0.75rem" weight="600">
          Recorte
        </Text>
      </MenuButton>
    </MainMenuRow>
  );

  const renderSubMenu = () => {
    switch (activeMenu) {
      case "text":
        return (
          <Box flexDirection="column" gap="1.5rem" display="flex">
            <ControleTexto lines={3} />
            <ControleTamanhoTexto />
          </Box>
        );
      case "colors":
        return (
          <Box flexDirection="column" gap="15px" display="flex">
            <ControleCorFundo />
            <ControleCorTexto />
          </Box>
        );
      case "format":
        return <ControleFormato label="Formato de Exportação" />;
      case "layout":
        return (
          <Box flexDirection="column" gap="1.5rem" display="flex">
            <ControleOrientacao label="Orientação" />
            <ControleOrdem label="Ordem" />
          </Box>
        );
      case "separator":
        return <ControleSeparador />;
      case "cutout":
        return (
          <Box flexDirection="column" gap="1.5rem" display="flex">
            <ControleForma />
            <ControleQuantidade />
            <ControleTamanhoRecorte />
          </Box>
        );
      default:
        return null;
    }
  };

  return (
    <DrawerContainer>
      <DrawerHeader>
        {activeMenu ? (
          <Button
            variant="ghost"
            onClick={(e) => changeMenu(null, e)}
            style={{ padding: 0 }}
          >
            <Icone name="voltar" />
            Voltar
          </Button>
        ) : (
          <Text weight="600">Ferramentas</Text>
        )}

        <Box display="flex" gap="8px" alignItems="center">
          <Button
            isSquare
            aria-label="Embaralhar recortes"
            onClick={(e) => handleActionClick(e, randomizePositions)}
          >
            <Icone name="embaralhar" />
          </Button>

          <Button
            variant="primary"
            onClick={(e) => handleActionClick(e, handleExport)}
            disabled={isExporting}
            aria-busy={isExporting}
          >
            <Icone name="exportar" />
            {isExporting ? "Exportando..." : "Exportar"}
          </Button>
        </Box>
      </DrawerHeader>

      <DrawerBody>
        <div ref={contentRef} style={{ width: "100%", paddingBottom: "2rem" }}>
          {activeMenu === null ? renderMainMenu() : renderSubMenu()}
        </div>
      </DrawerBody>
    </DrawerContainer>
  );
};
