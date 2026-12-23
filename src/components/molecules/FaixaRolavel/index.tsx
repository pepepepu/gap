import React from "react";
import styled from "styled-components";
import { useFaixaRolavel } from "../../../hooks/useFaixaRolavel";
import { onMobile } from "../../../styles/mobile";

const Frame = styled.div`
  display: contents;

  ${onMobile} {
    display: block;
    position: relative;
    flex: 1;
    min-width: 0;
  }
`;

const Track = styled.div`
  ${onMobile} {
    display: flex;
    flex-wrap: nowrap;
    overflow-x: auto;
    overflow-y: hidden;
    overscroll-behavior-x: contain;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }

    & button {
      flex-shrink: 0;
      white-space: nowrap;
    }

    & button:focus-visible {
      outline-offset: -2px;
    }
  }
`;

const Fade = styled.div<{ $side: "left" | "right"; $isVisible: boolean }>`
  display: none;

  ${onMobile} {
    display: block;
    position: absolute;
    top: 0;
    bottom: 0;
    ${({ $side }) => $side}: 0;
    width: 28px;
    background: linear-gradient(
      to ${({ $side }) => $side},
      rgba(242, 242, 236, 0),
      ${({ theme }) => theme.colors.background}
    );
    opacity: ${({ $isVisible }) => ($isVisible ? 1 : 0)};
    pointer-events: none;
    transition: opacity 0.15s ease;
  }
`;

const FaixaRolavel: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  ...props
}) => {
  const { trackRef, overflow, handlers } = useFaixaRolavel();

  return (
    <Frame>
      <Track ref={trackRef} {...props} {...handlers}>
        {children}
      </Track>
      <Fade $side="left" $isVisible={overflow.start} aria-hidden="true" />
      <Fade $side="right" $isVisible={overflow.end} aria-hidden="true" />
    </Frame>
  );
};

export default FaixaRolavel;
