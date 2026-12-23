import styled from "styled-components";

export const PanelContainer = styled.main`
  width: 70%;
  height: 100%;
  background-color: ${({ theme }) => theme.colors.stage};
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
`;

export const PanelMobile = styled.main`
  flex: 1;
  width: 100%;
  background-color: ${({ theme }) => theme.colors.stage};
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
`;

export const DrawerContainer = styled.aside`
  width: 100vw;
  height: 35dvh;
  flex-shrink: 0;
  background-color: ${({ theme }) => theme.colors.background};
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  display: flex;
  flex-direction: column;
  z-index: 20;
`;

export const DrawerHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`;

export const DrawerBody = styled.div`
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 1.5rem;
  padding-bottom: calc(1rem + env(safe-area-inset-bottom, 1rem));

  &::-webkit-scrollbar {
    width: 4px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  &::-webkit-scrollbar-thumb {
    background-color: ${({ theme }) => theme.colors.muted};
  }
`;

export const MainMenuRow = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.5rem;
  padding-bottom: 1rem;

  overflow-y: auto;

  &::-webkit-scrollbar {
    display: none;
  }

  scrollbar-width: none;
`;

export const MenuButton = styled.button`
  background: transparent;
  border: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  color: ${({ theme }) => theme.colors.ink};
  min-width: 64px;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
`;

export const IconCircle = styled.div`
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.muted};
  transition: background-color 0.15s ease;

  ${MenuButton}:active & {
    background-color: ${({ theme }) => theme.colors.cyan};
    border-color: ${({ theme }) => theme.colors.ink};
  }
`;
