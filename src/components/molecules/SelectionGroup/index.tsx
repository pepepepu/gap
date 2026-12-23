import styled from "styled-components";
import type { SelectionOption } from "../../../constants/opcoes";
import { Box, Icone, Text } from "../../atoms";

interface SelectionGroupProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: SelectionOption<T>[];
  hideLabelsOnMobile?: boolean;
}

const OptionsContainer = styled.div`
  display: flex;
  gap: 8px;
  width: 100%;
  flex-wrap: wrap;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}px) {
    flex-wrap: nowrap;
    gap: 6px;
  }
`;

const OptionButton = styled.button<{ $isSelected: boolean }>`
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
    ${({ theme, $isSelected }) =>
      $isSelected ? theme.colors.ink : theme.colors.muted};
  background-color: ${({ theme, $isSelected }) =>
    $isSelected ? theme.colors.cyan : theme.colors.surface};
  color: ${({ theme }) => theme.colors.ink};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 0.15s ease;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}px) {
    min-width: 0;
    height: 52px;
    gap: 4px;
    padding: 0;
  }

  @media (hover: hover) {
    &:hover {
      background-color: ${({ theme, $isSelected }) =>
        $isSelected ? theme.colors.cyan : theme.colors.stage};
    }
  }
`;

const OptionLabel = styled.span<{ $hideOnMobile: boolean }>`
  font-size: 0.75rem;
  text-align: center;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}px) {
    display: ${({ $hideOnMobile }) => ($hideOnMobile ? "none" : "inline")};
    font-size: 0.7rem;
  }
`;

const SelectionGroup = <T extends string>({
  label,
  value,
  onChange,
  options,
  hideLabelsOnMobile = false,
}: SelectionGroupProps<T>) => {
  return (
    <Box
      role="group"
      aria-label={label}
      flexDirection="column"
      gap="10px"
      display="flex"
      width="100%"
    >
      <Text size="0.85rem" weight="600">
        {label}
      </Text>
      <OptionsContainer>
        {options.map((opt) => (
          <OptionButton
            key={opt.value}
            $isSelected={value === opt.value}
            aria-label={opt.label}
            title={opt.label}
            aria-pressed={value === opt.value}
            onClick={() => onChange(opt.value)}
            type="button"
          >
            {opt.symbolText && (
              <Text
                as="span"
                size="1.5rem"
                aria-hidden="true"
                style={{ lineHeight: "100%" }}
              >
                {opt.symbolText}
              </Text>
            )}
            {opt.icon && <Icone name={opt.icon} size="1.5rem" />}
            <OptionLabel $hideOnMobile={hideLabelsOnMobile}>
              {opt.label}
            </OptionLabel>
          </OptionButton>
        ))}
      </OptionsContainer>
    </Box>
  );
};

export default SelectionGroup;
