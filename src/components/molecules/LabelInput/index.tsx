import React, { useId } from "react";
import { Box, Input, Text } from "../../atoms";

interface LabelInputProps extends React.InputHTMLAttributes<
  HTMLInputElement | HTMLTextAreaElement
> {
  label: string;
  lines?: number;
}

const LabelInput: React.FC<LabelInputProps> = ({
  label,
  lines = 1,
  maxLength,
  ...props
}) => {
  const id = useId();
  const isTextArea = lines > 1;

  return (
    <Box flexDirection="column" gap="10px" display="flex">
      <Box display="flex" justifyContent="space-between" alignItems="center">
        <label htmlFor={id}>
          <Text as="span" size="0.85rem" weight="600">
            {label}
          </Text>
        </label>
        {maxLength && (
          <Text color="muted" size="0.75rem">
            Máx: {maxLength}
          </Text>
        )}
      </Box>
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
