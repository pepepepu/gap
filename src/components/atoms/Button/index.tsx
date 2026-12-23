import React from "react";
import styled, { css } from "styled-components";
import { onMobile } from "../../../styles/mobile";

type ButtonVariant = "primary" | "secondary" | "ghost";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  isSquare?: boolean;
  isQuietOnMobile?: boolean;
}

interface StyledButtonProps {
  $variant: ButtonVariant;
  $fullWidth: boolean;
  $isSquare: boolean;
  $isQuietOnMobile: boolean;
}

const VARIANTS = {
  primary: css`
    background-color: ${({ theme }) => theme.colors.ink};
    border-color: ${({ theme }) => theme.colors.ink};
    color: ${({ theme }) => theme.colors.surface};

    &:active:not(:disabled) {
      background-color: ${({ theme }) => theme.colors.muted};
    }
  `,
  secondary: css`
    background-color: ${({ theme }) => theme.colors.surface};
    border-color: ${({ theme }) => theme.colors.muted};
    color: ${({ theme }) => theme.colors.ink};

    @media (hover: hover) {
      &:hover:not(:disabled) {
        background-color: ${({ theme }) => theme.colors.stage};
      }
    }

    &:active:not(:disabled) {
      background-color: ${({ theme }) => theme.colors.yellow};
      border-color: ${({ theme }) => theme.colors.ink};
    }
  `,
  ghost: css`
    background-color: transparent;
    border-color: transparent;
    color: ${({ theme }) => theme.colors.ink};
  `,
};

const quietOnMobile = css`
  ${onMobile} {
    && {
      background-color: transparent;
      border-color: transparent;
    }

    &&:disabled {
      opacity: 0.4;
    }

    &&:active:not(:disabled) {
      background-color: ${({ theme }) => theme.colors.stage};
    }

    @media (hover: hover) {
      &&:hover:not(:disabled) {
        background-color: ${({ theme }) => theme.colors.stage};
      }
    }
  }
`;

const StyledButton = styled.button<StyledButtonProps>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  flex-shrink: 0;
  min-width: 0;
  height: 44px;
  width: ${({ $fullWidth, $isSquare }) =>
    $isSquare ? "44px" : $fullWidth ? "100%" : "auto"};
  padding: ${({ $isSquare }) => ($isSquare ? "0" : "0 1rem")};
  border: 1px solid;
  border-radius: 0;
  font-family: ${({ theme }) => theme.fonts.body};
  font-size: 0.85rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 0.15s ease;
  ${({ $variant }) => VARIANTS[$variant]}

  &:disabled {
    background-color: ${({ theme }) => theme.colors.stage};
    border-color: ${({ theme }) => theme.colors.border};
    color: ${({ theme }) => theme.colors.muted};
    cursor: not-allowed;
  }

  ${onMobile} {
    &&[aria-busy="true"] {
      background-color: ${({ theme }) => theme.colors.ink};
      border-color: ${({ theme }) => theme.colors.ink};
      color: ${({ theme }) => theme.colors.surface};
      cursor: progress;
    }
  }

  ${({ $isQuietOnMobile }) => $isQuietOnMobile && quietOnMobile}
`;

const Button: React.FC<ButtonProps> = ({
  variant = "secondary",
  fullWidth = false,
  isSquare = false,
  isQuietOnMobile = false,
  type = "button",
  children,
  ...props
}) => {
  return (
    <StyledButton
      type={type}
      $variant={variant}
      $fullWidth={fullWidth}
      $isSquare={isSquare}
      $isQuietOnMobile={isQuietOnMobile}
      {...props}
    >
      {children}
    </StyledButton>
  );
};

export default Button;
