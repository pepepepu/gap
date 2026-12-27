import React from "react";
import styled from "styled-components";
import { onMobile } from "../../../styles/mobile";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  as?: "input" | "textarea";
  rows?: number;
}

const Input = styled.input<InputProps>`
  width: 100%;
  padding: 0.75rem 1rem;
  border: 1px solid ${({ theme }) => theme.colors.muted};
  border-radius: 0;
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.ink};
  font-family: ${({ theme }) => theme.fonts.body};
  font-size: 1rem;
  line-height: 1.4;
  resize: ${({ as }) => (as === "textarea" ? "vertical" : "none")};

  &::placeholder {
    color: ${({ theme }) => theme.colors.muted};
    opacity: 1;
  }

  &:disabled {
    border-color: ${({ theme }) => theme.colors.border};
    background-color: ${({ theme }) => theme.colors.stage};
    color: ${({ theme }) => theme.colors.muted};
    cursor: not-allowed;
  }

  ${onMobile} {
    padding: 10px 12px;
    resize: none;
  }
`;

export default Input;
