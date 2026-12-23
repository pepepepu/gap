import styled from "styled-components";
import type { SelectionOption } from "../../../constants/opcoes";
import {
  LABEL_COLUMN,
  onMobile,
  segmentedOption,
  segmentedTrack,
} from "../../../styles/mobile";
import { Icone, Rotulo } from "../../atoms";

interface SelectionGroupProps<T extends string> {
  label: string;
  mobileLabel?: string;
  value: T;
  onChange: (value: T) => void;
  options: SelectionOption<T>[];
  hideLabelsOnMobile?: boolean;
}

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;

  ${onMobile} {
    display: grid;
    grid-template-columns: ${LABEL_COLUMN} 1fr;
    align-items: center;
    gap: 0;
  }
`;

const OptionsContainer = styled.div`
  display: flex;
  gap: 8px;
  width: 100%;
  flex-wrap: wrap;
  ${segmentedTrack}
`;

const OptionButton = styled.button<{ $isActive: boolean }>`
  flex: 1;
  min-width: 80px;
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
  transition: background-color 0.15s ease;

  @media (hover: hover) {
    &:hover {
      background-color: ${({ theme, $isActive }) =>
        $isActive ? theme.colors.ink : theme.colors.stage};
    }
  }

  ${segmentedOption}
`;

const OptionSymbol = styled.span`
  font-size: 1.5rem;
  line-height: 1;

  ${onMobile} {
    font-size: 1.05rem;
  }
`;

const OptionIcon = styled.span`
  font-size: 1.5rem;

  ${onMobile} {
    font-size: 1.15rem;
  }
`;

const OptionLabel = styled.span<{ $hideOnMobile: boolean }>`
  font-size: 0.75rem;
  text-align: center;

  ${onMobile} {
    display: ${({ $hideOnMobile }) => ($hideOnMobile ? "none" : "inline")};
  }
`;

const SelectionGroup = <T extends string>({
  label,
  mobileLabel,
  value,
  onChange,
  options,
  hideLabelsOnMobile = false,
}: SelectionGroupProps<T>) => {
  return (
    <Container role="group" aria-label={label}>
      <Rotulo label={label} mobileLabel={mobileLabel} />
      <OptionsContainer>
        {options.map((opt) => (
          <OptionButton
            key={opt.value}
            $isActive={value === opt.value}
            aria-label={opt.label}
            title={opt.label}
            aria-pressed={value === opt.value}
            onClick={() => onChange(opt.value)}
            type="button"
          >
            {opt.symbolText && (
              <OptionSymbol aria-hidden="true">{opt.symbolText}</OptionSymbol>
            )}
            {opt.icon && (
              <OptionIcon>
                <Icone name={opt.icon} size="1em" />
              </OptionIcon>
            )}
            <OptionLabel $hideOnMobile={hideLabelsOnMobile}>
              {opt.label}
            </OptionLabel>
          </OptionButton>
        ))}
      </OptionsContainer>
    </Container>
  );
};

export default SelectionGroup;
