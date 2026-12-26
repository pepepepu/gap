import type React from "react";
import styled, { css } from "styled-components";
import type { SelectionOption } from "../../../constants/opcoes";
import {
  LABEL_COLUMN,
  onMobile,
  segmentedOption,
  segmentedTrack,
  stackedGroup,
} from "../../../styles/mobile";
import { Icone, Rotulo } from "../../atoms";
import FaixaRolavel from "../FaixaRolavel";

interface SelectionGroupProps<T extends string> {
  label: string;
  mobileLabel?: string;
  value: T;
  onChange: (value: T) => void;
  options: SelectionOption<T>[];
  hideLabelsOnMobile?: boolean;
  hideTitleOnMobile?: boolean;
  isStacked?: boolean;
  hideIconsOnMobile?: boolean;
  aside?: React.ReactNode;
  action?: React.ReactNode;
  optionMinWidth?: number;
  isInline?: boolean;
}

const Container = styled.div<{
  $hasTitle: boolean;
  $isInline: boolean;
  $isStacked: boolean;
}>`
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;

  ${onMobile} {
    display: grid;
    grid-template-columns: ${({ $hasTitle }) =>
      $hasTitle ? `${LABEL_COLUMN} minmax(0, 1fr)` : "minmax(0, 1fr)"};
    align-items: center;
    gap: 0;
    ${({ $isInline }) => $isInline && "flex: 1 0 auto; width: auto;"}
  }

  ${({ $isStacked }) => $isStacked && stackedGroup}
`;

const Title = styled.div<{ $hideOnMobile: boolean }>`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;

  ${onMobile} {
    display: ${({ $hideOnMobile }) => ($hideOnMobile ? "none" : "flex")};
  }
`;

const Body = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;

  ${onMobile} {
    flex-direction: row;
  }
`;

const optionsLayout = css`
  display: flex;
  gap: 8px;
  width: 100%;
  flex-wrap: wrap;
  ${segmentedTrack}
`;

const OptionsStrip = styled(FaixaRolavel)`
  ${optionsLayout}
`;

const OptionsRow = styled.div`
  ${optionsLayout}
`;

const OptionButton = styled.button<{
  $isActive: boolean;
  $isStacked: boolean;
  $minWidth: number;
}>`
  flex: 1;
  min-width: ${({ $minWidth }) => $minWidth}px;
  min-height: 44px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 12px 4px;
  border-radius: 0;
  border: 1px solid
    ${({ theme, $isActive }) =>
      $isActive ? theme.colors.ink : theme.colors.muted};
  background-color: ${({ theme, $isActive }) =>
    $isActive ? theme.colors.ink : theme.colors.surface};
  color: ${({ theme, $isActive }) =>
    $isActive ? theme.colors.surface : theme.colors.ink};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  @media (hover: hover) {
    &:hover {
      background-color: ${({ theme, $isActive }) =>
        $isActive ? theme.colors.ink : theme.colors.stage};
    }
  }

  ${segmentedOption}

  ${onMobile} {
    &&& {
      ${({ $isStacked }) =>
        $isStacked &&
        "flex: 1 1 0; min-width: max(44px, max-content); padding: 0 6px;"}
    }
  }
`;

const OptionSymbol = styled.span`
  font-size: 1.5rem;
  line-height: 1;

  ${onMobile} {
    font-size: 1.05rem;
  }
`;

const OptionIcon = styled.span<{ $hideOnMobile: boolean }>`
  font-size: 1.5rem;

  ${onMobile} {
    display: ${({ $hideOnMobile }) => ($hideOnMobile ? "none" : "inline")};
    font-size: 1.15rem;
  }
`;

const FontSample = styled.span<{ $fontFamily: string }>`
  font-family: ${({ $fontFamily }) => $fontFamily};
  font-size: 1.5rem;
  line-height: 1;

  ${onMobile} {
    display: none;
  }
`;

const OptionLabel = styled.span<{
  $hideOnMobile: boolean;
  $fontFamily?: string;
}>`
  font-family: ${({ $fontFamily }) => $fontFamily ?? "inherit"};
  font-size: 0.75rem;
  line-height: ${({ $fontFamily }) => ($fontFamily ? "1rem" : "normal")};
  text-align: center;

  ${onMobile} {
    display: ${({ $hideOnMobile }) => ($hideOnMobile ? "none" : "inline")};
    font-size: ${({ $fontFamily }) => ($fontFamily ? "0.875rem" : "0.75rem")};
  }
`;

const SelectionGroup = <T extends string>({
  label,
  mobileLabel,
  value,
  onChange,
  options,
  hideLabelsOnMobile = false,
  hideTitleOnMobile = false,
  isStacked = false,
  hideIconsOnMobile = false,
  aside,
  action,
  optionMinWidth = 80,
  isInline = false,
}: SelectionGroupProps<T>) => {
  const OptionsContainer = isInline ? OptionsRow : OptionsStrip;

  return (
    <Container
      role="group"
      aria-label={label}
      $hasTitle={!hideTitleOnMobile}
      $isInline={isInline}
      $isStacked={isStacked}
    >
      <Title $hideOnMobile={hideTitleOnMobile}>
        <Rotulo label={label} mobileLabel={mobileLabel} />
        {aside}
      </Title>
      <Body>
        <OptionsContainer>
          {options.map((opt) => (
            <OptionButton
              key={opt.value}
              $isActive={value === opt.value}
              $isStacked={isStacked}
              $minWidth={optionMinWidth}
              aria-label={opt.name ?? opt.label}
              title={opt.name ?? opt.label}
              aria-pressed={value === opt.value}
              onClick={() => onChange(opt.value)}
              type="button"
            >
              {opt.symbolText && (
                <OptionSymbol aria-hidden="true">{opt.symbolText}</OptionSymbol>
              )}
              {opt.fontFamily && (
                <FontSample aria-hidden="true" $fontFamily={opt.fontFamily}>
                  Aa
                </FontSample>
              )}
              {opt.icon && (
                <OptionIcon $hideOnMobile={hideIconsOnMobile}>
                  <Icone name={opt.icon} size="1em" />
                </OptionIcon>
              )}
              <OptionLabel
                $hideOnMobile={hideLabelsOnMobile}
                $fontFamily={opt.fontFamily}
              >
                {opt.label}
              </OptionLabel>
            </OptionButton>
          ))}
        </OptionsContainer>
        {action}
      </Body>
    </Container>
  );
};

export default SelectionGroup;
