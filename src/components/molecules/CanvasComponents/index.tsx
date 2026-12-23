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
