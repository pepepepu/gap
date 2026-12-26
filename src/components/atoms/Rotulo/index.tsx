import React from "react";
import styled from "styled-components";
import { onMobile } from "../../../styles/mobile";

interface RotuloProps {
  label: string;
  mobileLabel?: string;
}

const Label = styled.span`
  font-family: ${({ theme }) => theme.fonts.body};
  font-size: 0.85rem;
  font-weight: 600;

  ${onMobile} {
    font-size: 0.75rem;
    line-height: 14px;
    font-weight: 500;
    color: ${({ theme }) => theme.colors.muted};
  }
`;

const Full = styled.span`
  ${onMobile} {
    display: none;
  }
`;

const Short = styled.span`
  display: none;

  ${onMobile} {
    display: inline;
  }
`;

const Rotulo: React.FC<RotuloProps> = ({ label, mobileLabel }) => (
  <Label>
    {mobileLabel ? (
      <>
        <Full>{label}</Full>
        <Short>{mobileLabel}</Short>
      </>
    ) : (
      label
    )}
  </Label>
);

export default Rotulo;
