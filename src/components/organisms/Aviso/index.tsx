import React from "react";
import { PiXBold } from "react-icons/pi";
import styled from "styled-components";
import { useLacunaStore } from "../../../store/useLacunaStore";
import { Text } from "../../atoms";

const Container = styled.div`
  position: fixed;
  top: 86px;
  left: 50%;
  transform: translateX(-50%);
  width: min(420px, calc(100vw - 2rem));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.25rem 0.25rem 0.25rem 1rem;
  background-color: ${({ theme }) => theme.colors.white};
  color: ${({ theme }) => theme.colors.black};
  border: 1px solid ${({ theme }) => theme.colors.black};
  z-index: 50;
`;

const CloseButton = styled.button`
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  color: inherit;
  cursor: pointer;
`;

export const Aviso: React.FC = () => {
  const notice = useLacunaStore((state) => state.notice);
  const setNotice = useLacunaStore((state) => state.setNotice);

  if (!notice) return null;

  return (
    <Container role="alert">
      <Text size="0.8rem" style={{ lineHeight: 1.4 }}>
        {notice}
      </Text>
      <CloseButton
        type="button"
        aria-label="Fechar aviso"
        onClick={() => setNotice(null)}
      >
        <PiXBold />
      </CloseButton>
    </Container>
  );
};
