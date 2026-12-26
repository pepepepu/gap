import React, { useLayoutEffect, useRef } from "react";
import styled from "styled-components";

interface MiniaturaDeFotoProps {
  source: HTMLCanvasElement;
  size: number;
}

const Canvas = styled.canvas`
  display: block;
  width: 100%;
  height: 100%;
`;

const drawThumb = (canvas: HTMLCanvasElement, source: HTMLCanvasElement) => {
  const context = canvas.getContext("2d");
  const side = Math.min(source.width, source.height);
  if (!context || !side) return;

  context.imageSmoothingQuality = "high";
  context.drawImage(
    source,
    (source.width - side) / 2,
    (source.height - side) / 2,
    side,
    side,
    0,
    0,
    canvas.width,
    canvas.height,
  );
};

const MiniaturaDeFoto: React.FC<MiniaturaDeFotoProps> = ({ source, size }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    if (canvasRef.current) drawThumb(canvasRef.current, source);
  }, [source]);

  return <Canvas ref={canvasRef} width={size} height={size} />;
};

export default MiniaturaDeFoto;
