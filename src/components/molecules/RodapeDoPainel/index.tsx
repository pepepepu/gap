import styled from "styled-components";

const RodapeDoPainel = styled.footer`
  position: sticky;
  bottom: -2rem;
  z-index: 2;
  margin: 1.5rem -2rem -2rem;
  padding: 1rem 2rem;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  background-color: ${({ theme }) => theme.colors.background};
`;

export default RodapeDoPainel;
