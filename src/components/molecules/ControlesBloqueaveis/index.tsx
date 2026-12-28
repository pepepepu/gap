import styled from "styled-components";

const ControlesBloqueaveis = styled.fieldset`
  min-width: 0;
  border: none;

  &:disabled {
    opacity: 0.45;
  }

  &:disabled button,
  &:disabled input,
  &:disabled textarea {
    cursor: not-allowed;
  }
`;

export default ControlesBloqueaveis;
