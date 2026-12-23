import { styled } from "styled-components";

const PanelContainer = styled.aside`
  width: 350px;
  height: 90dvh;
  flex-shrink: 0;
  background-color: ${({ theme }) => theme.colors.background};
  border: 1px solid ${({ theme }) => theme.colors.border};
  padding: 2rem;
  z-index: 10;
  overflow-y: auto;
  margin: 30px 40px;
  scrollbar-width: thin;
  scrollbar-color: ${({ theme }) => theme.colors.muted} transparent;
`;

export default PanelContainer;
