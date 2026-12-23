import React, { useState } from "react";
import styled from "styled-components";
import { onMobile } from "../../../styles/mobile";
import { cleanHex, isPartialHex, parseHex } from "../../../utils/cor";

interface CampoHexProps {
  label: string;
  value: string;
  onChange: (color: string) => void;
}

const Field = styled.input`
  flex: 1 1 96px;
  min-width: 96px;
  height: 44px;
  padding: 0 10px;
  border: 1px solid ${({ theme }) => theme.colors.muted};
  border-radius: 0;
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.ink};
  font-family: ${({ theme }) => theme.fonts.body};
  font-size: 1rem;
  text-transform: uppercase;

  ${onMobile} {
    border-radius: 8px;
  }

  &[aria-invalid="true"] {
    border-color: ${({ theme }) => theme.colors.red};
    box-shadow: inset 0 -3px 0 ${({ theme }) => theme.colors.red};
  }
`;

const CampoHex: React.FC<CampoHexProps> = ({ label, value, onChange }) => {
  const [draft, setDraft] = useState<string | null>(null);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextDraft = event.target.value;
    setDraft(nextDraft);

    const color = parseHex(nextDraft);
    if (color && cleanHex(nextDraft).length === 6) onChange(color);
  };

  const confirm = () => {
    const color = draft === null ? null : parseHex(draft);
    if (color && color !== value) onChange(color);
    setDraft(null);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") confirm();
    if (event.key === "Escape") setDraft(null);
  };

  return (
    <Field
      type="text"
      aria-label={`${label}, código hexadecimal`}
      aria-invalid={draft !== null && !isPartialHex(draft)}
      autoCapitalize="characters"
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      maxLength={9}
      value={draft ?? value}
      onChange={handleChange}
      onFocus={(event) => event.target.select()}
      onBlur={confirm}
      onKeyDown={handleKeyDown}
    />
  );
};

export default CampoHex;
