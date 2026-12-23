import React from "react";
import styled from "styled-components";
import type { DefaultTheme } from "styled-components";

interface TextProps extends React.HTMLAttributes<HTMLParagraphElement> {
  size?: string;
  weight?: string;
  color?: keyof DefaultTheme["colors"];
  align?: string;
  as?: "p" | "span";
  margin?: string;
}

interface StyledTextProps {
  $size?: string;
  $weight?: string;
  $color?: keyof DefaultTheme["colors"];
  $align?: string;
  $margin?: string;
}

const StyledText = styled.p<StyledTextProps>`
  font-family: ${({ theme }) => theme.fonts.body};
  font-size: ${({ $size }) => $size || "1rem"};
  font-weight: ${({ $weight }) => $weight || "normal"};
  color: ${({ theme, $color }) => ($color ? theme.colors[$color] : "inherit")};
  text-align: ${({ $align }) => $align || "left"};
  margin: ${({ $margin }) => $margin || "0"};
  padding: 0;
`;

const Text: React.FC<TextProps> = ({
  size,
  weight,
  color,
  align,
  margin,
  children,
  ...props
}) => {
  return (
    <StyledText
      $size={size}
      $weight={weight}
      $color={color}
      $align={align}
      $margin={margin}
      {...props}
    >
      {children}
    </StyledText>
  );
};

export default Text;
