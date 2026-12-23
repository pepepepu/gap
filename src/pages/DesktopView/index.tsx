import styled from "styled-components";
import { PreviewAreaDesktop } from "./PreviewAreaDesktop";
import { ControlAreaDesktop } from "./ControlAreaDesktop";

const Container = styled.div`
  display: flex;
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  justify-content: space-between;
  align-items: center;
  background-color: ${({ theme }) => theme.colors.stage};
`;

export function DesktopView() {
  return (
    <Container>
      <ControlAreaDesktop />
      <PreviewAreaDesktop />
    </Container>
  );
}
