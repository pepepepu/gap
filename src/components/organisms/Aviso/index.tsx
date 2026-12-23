import React from "react";
import styled from "styled-components";
import { useLacunaStore } from "../../../store/useLacunaStore";
import { Button, Icone, Text } from "../../atoms";

const Container = styled.div`
  position: fixed;
  top: calc(76px + env(safe-area-inset-top));
  left: 50%;
  transform: translateX(-50%);
  width: min(420px, calc(100vw - 2rem));
  display: flex;
  align-items: stretch;
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.ink};
  border: 1px solid ${({ theme }) => theme.colors.ink};
  z-index: 50;
`;

const Tag = styled.span`
  flex-shrink: 0;
  width: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme }) => theme.colors.red};
  color: ${({ theme }) => theme.colors.ink};
  border-right: 1px solid ${({ theme }) => theme.colors.ink};
  font-size: 1.25rem;
  font-weight: 700;
`;

const Content = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.25rem 0.25rem 0.25rem 0.75rem;
`;

export const Aviso: React.FC = () => {
  const notice = useLacunaStore((state) => state.notice);
  const setNotice = useLacunaStore((state) => state.setNotice);

  if (!notice) return null;

  return (
    <Container role="alert">
      <Tag aria-hidden="true">!</Tag>
      <Content>
        <Text size="0.8rem" style={{ lineHeight: 1.4 }}>
          {notice}
        </Text>
        <Button
          variant="ghost"
          isSquare
          aria-label="Fechar aviso"
          onClick={() => setNotice(null)}
        >
          <Icone name="fechar" size="1rem" />
        </Button>
      </Content>
    </Container>
  );
};
