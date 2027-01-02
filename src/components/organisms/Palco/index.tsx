import React, { useRef, type RefObject } from "react";
import styled from "styled-components";
import {
  useGestosDaMidia,
  type FramingTarget,
} from "../../../hooks/useGestosDaMidia";
import type { Area } from "../../../render/geometria";
import { onMobile } from "../../../styles/mobile";
import { Button } from "../../atoms";

const Stage = styled.div<{ $hasClearControls: boolean }>`
  position: absolute;
  inset: ${({ $hasClearControls }) =>
    $hasClearControls ? "48px 76px" : "48px"};
  display: flex;
  align-items: center;
  justify-content: center;

  ${onMobile} {
    inset: ${({ $hasClearControls }) =>
      $hasClearControls ? "12px 12px 64px" : "12px"};
  }
`;

const GestureArea = styled.div<{ $isEnabled: boolean; $isPanning: boolean }>`
  position: absolute;
  inset: 0;
  cursor: ${({ $isEnabled, $isPanning }) =>
    $isPanning ? "grabbing" : $isEnabled ? "grab" : "default"};
  touch-action: ${({ $isEnabled }) => ($isEnabled ? "none" : "auto")};
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
`;

const Canvas = styled.canvas<{ $canPick: boolean }>`
  display: block;
  max-width: 100%;
  max-height: 100%;
  outline: 1px solid ${({ theme }) => theme.colors.border};
  ${({ $canPick }) =>
    $canPick && "cursor: crosshair; touch-action: manipulation;"}
`;

const PlacedButton = styled(Button)<{ $ratio: number; $level: number }>`
  position: absolute;
  right: 16px;
  right: max(
    16px,
    calc(50% - (100cqh - 96px) * ${({ $ratio }) => $ratio / 2} - 60px)
  );
  bottom: ${({ $level }) => 48 + $level * 52}px;

  ${onMobile} {
    right: 8px;
    right: max(
      8px,
      calc(50% - (100cqh - 24px) * ${({ $ratio }) => $ratio / 2} - 56px)
    );
    bottom: ${({ $level }) => 12 + $level * 52}px;
  }
`;

interface BotaoDoPalcoProps extends React.ComponentProps<typeof Button> {
  ratio?: number;
  level?: number;
}

export const BotaoDoPalco: React.FC<BotaoDoPalcoProps> = ({
  ratio = 9 / 16,
  level = 0,
  ...props
}) => <PlacedButton $ratio={ratio} $level={level} {...props} />;

interface PalcoProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  gapRef: RefObject<Area | null>;
  target: FramingTarget;
  isEnabled: boolean;
  size: { width: number; height: number };
  label: string;
  overlay?: React.ReactNode;
  hasClearControls?: boolean;
  onPick?: (point: { x: number; y: number }) => void;
  children?: React.ReactNode;
}

export const Palco: React.FC<PalcoProps> = ({
  canvasRef,
  gapRef,
  target,
  isEnabled,
  size,
  label,
  overlay,
  hasClearControls = false,
  onPick,
  children,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const { isPanning, handlers } = useGestosDaMidia(
    stageRef,
    canvasRef,
    gapRef,
    target,
    isEnabled,
  );

  const handleClick = ({
    clientX,
    clientY,
    currentTarget,
  }: React.MouseEvent<HTMLCanvasElement>) => {
    const bounds = currentTarget.getBoundingClientRect();
    onPick?.({
      x: ((clientX - bounds.left) / bounds.width) * size.width,
      y: ((clientY - bounds.top) / bounds.height) * size.height,
    });
  };

  return (
    <>
      <GestureArea
        ref={stageRef}
        $isEnabled={isEnabled}
        $isPanning={isPanning}
        data-gestos={isEnabled}
        {...handlers}
      >
        <Stage $hasClearControls={hasClearControls}>
          <Canvas
            ref={canvasRef}
            width={size.width}
            height={size.height}
            role="img"
            aria-label={label}
            $canPick={onPick !== undefined}
            onClick={onPick && handleClick}
          />
          {overlay}
        </Stage>
      </GestureArea>
      {children}
    </>
  );
};
