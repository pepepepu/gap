import gsap from "gsap";
import React, { useRef, useState } from "react";
import {
  PiBracketsCurlyFill,
  PiCaretLeft,
  PiExportFill,
  PiFrameCornersFill,
  PiLayoutFill,
  PiPaletteFill,
  PiScissorsFill,
  PiShuffleBold,
  PiTextAaFill,
} from "react-icons/pi";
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
import { theme } from "../../styles/theme";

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
          <PiTextAaFill />
        </IconCircle>
        <Text size="0.75rem" weight="600">
          Texto
        </Text>
      </MenuButton>
      <MenuButton onClick={(e) => changeMenu("colors", e)}>
        <IconCircle>
          <PiPaletteFill />
        </IconCircle>
        <Text size="0.75rem" weight="600">
          Cores
        </Text>
      </MenuButton>
      <MenuButton onClick={(e) => changeMenu("format", e)}>
        <IconCircle>
          <PiFrameCornersFill />
        </IconCircle>
        <Text size="0.75rem" weight="600">
          Formato
        </Text>
      </MenuButton>
      <MenuButton onClick={(e) => changeMenu("layout", e)}>
        <IconCircle>
          <PiLayoutFill />
        </IconCircle>
        <Text size="0.75rem" weight="600">
          Layout
        </Text>
      </MenuButton>
      <MenuButton onClick={(e) => changeMenu("separator", e)}>
        <IconCircle>
          <PiBracketsCurlyFill />
        </IconCircle>
        <Text size="0.75rem" weight="600">
          Separador
        </Text>
      </MenuButton>
      <MenuButton onClick={(e) => changeMenu("cutout", e)}>
        <IconCircle>
          <PiScissorsFill />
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
            <ControleTexto lines={3} borderRadius="16px" />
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
            onClick={(e) => changeMenu(null, e)}
            style={{
              backgroundColor: "transparent",
              color: theme.colors.white,
              border: "none",
              padding: "0",
              display: "flex",
              alignItems: "center",
              gap: "4px",
              minWidth: "120px",
            }}
          >
            <PiCaretLeft size="1.5rem" />
            <Text weight="700" color="white">
              Voltar
            </Text>
          </Button>
        ) : (
          <Text
            weight="700"
            size="1.1rem"
            color="white"
            style={{ minWidth: "120px" }}
          >
            Ferramentas
          </Text>
        )}

        <Box display="flex" gap="15px" alignItems="center">
          <Button
            onClick={(e) => handleActionClick(e, randomizePositions)}
            style={{
              backgroundColor: "#f5f7ff",
              color: theme.colors.blue,
              border: `1px solid #e0e5ff`,
              borderRadius: "0px",
              width: "40px",
              height: "40px",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              padding: 0,
            }}
          >
            <PiShuffleBold size="1.2rem" />
          </Button>

          <Button
            onClick={(e) => handleActionClick(e, handleExport)}
            disabled={isExporting}
            aria-busy={isExporting}
            style={{
              backgroundColor: theme.colors.white,
              color: theme.colors.blue,
              border: `2px solid ${theme.colors.white}`,
              borderRadius: "0px",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: "6px",
              padding: "0.5rem 1rem",
            }}
          >
            <PiExportFill size="1.1rem" />
            <Text size="0.8rem" weight="700" color="blue">
              {isExporting ? "Exportando..." : "Exportar"}
            </Text>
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
