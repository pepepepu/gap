import React, { useId } from "react";
import styled from "styled-components";
import { onMobile } from "../../../styles/mobile";
import { Box, Input, Rotulo, Text } from "../../atoms";

interface LabelInputProps extends React.InputHTMLAttributes<
  HTMLInputElement | HTMLTextAreaElement
> {
  label: string;
  lines?: number;
}

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;

  ${onMobile} {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
`;

const LabelInput: React.FC<LabelInputProps> = ({
  label,
  lines = 1,
  maxLength,
  ...props
}) => {
  const id = useId();
  const isTextArea = lines > 1;

  return (
    <Box flexDirection="column" display="flex">
      <Header>
        <label htmlFor={id}>
          <Rotulo label={label} />
        </label>
        {maxLength && (
          <Text color="muted" size="0.75rem">
            Máx: {maxLength}
          </Text>
        )}
      </Header>
      <Input
        id={id}
        as={isTextArea ? "textarea" : "input"}
        rows={isTextArea ? lines : 1}
        maxLength={maxLength}
        {...props}
      />
    </Box>
  );
};

export default LabelInput;
