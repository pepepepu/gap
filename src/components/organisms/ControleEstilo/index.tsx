import React from "react";
import styled from "styled-components";
import { FONTS } from "../../../constants/fontes";
import { PRESETS } from "../../../constants/estilos";
import {
  selectActivePreset,
  useLacunaStore,
} from "../../../store/useLacunaStore";
import { onMobile } from "../../../styles/mobile";
import { FaixaRolavel } from "../../molecules";

const Grid = styled(FaixaRolavel)`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;

  ${onMobile} {
    display: flex;
  }
`;

const Card = styled.button<{ $isActive: boolean }>`
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 0;
  border: 1px solid
    ${({ theme, $isActive }) =>
      $isActive ? theme.colors.ink : theme.colors.muted};
  border-radius: 0;
  background-color: ${({ theme, $isActive }) =>
    $isActive ? theme.colors.ink : theme.colors.surface};
  color: ${({ theme, $isActive }) =>
    $isActive ? theme.colors.surface : theme.colors.ink};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  ${onMobile} {
    flex: 1 0 auto;
    width: 104px;
    border: none;
    background-color: ${({ theme, $isActive }) =>
      $isActive ? theme.colors.ink : theme.colors.stage};
  }
`;

const Sample = styled.span<{
  $background: string;
  $color: string;
  $fontFamily: string;
}>`
  display: flex;
  align-items: center;
  justify-content: center;
  align-self: stretch;
  height: 52px;
  margin: 3px 3px 0;
  background-color: ${({ $background }) => $background};
  color: ${({ $color }) => $color};
  font-family: ${({ $fontFamily }) => $fontFamily};
  font-size: 1.5rem;
  line-height: 1;

  ${onMobile} {
    height: 96px;
    font-size: 2rem;
  }
`;

const Name = styled.span<{ $isActive: boolean }>`
  align-self: center;
  padding: 9px 0;
  font-size: 0.75rem;
  line-height: 1;
  font-weight: ${({ $isActive }) => ($isActive ? 600 : 400)};

  ${onMobile} {
    padding: 14px 0;
  }
`;

export const ControleEstilo: React.FC = () => {
  const activePreset = useLacunaStore(selectActivePreset);
  const applyPreset = useLacunaStore((state) => state.applyPreset);

  return (
    <Grid role="group" aria-label="Estilo">
      {PRESETS.map(({ id, label, description, settings }) => (
        <Card
          key={id}
          type="button"
          $isActive={activePreset === id}
          aria-pressed={activePreset === id}
          aria-label={`${label}: ${description}`}
          title={description}
          onClick={() => applyPreset(id)}
        >
          <Sample
            aria-hidden="true"
            $background={settings.bgColor}
            $color={settings.textColor}
            $fontFamily={FONTS[settings.font].family}
          >
            Aa
          </Sample>
          <Name $isActive={activePreset === id}>{label}</Name>
        </Card>
      ))}
    </Grid>
  );
};
