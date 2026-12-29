import React, { useLayoutEffect, useRef } from "react";
import styled from "styled-components";
import { drawBlock } from "../../../render/retrospectiva/imagens";

interface MiniaturaDeBlocoProps {
  block: number;
  size: number;
}

const Canvas = styled.canvas`
  display: block;
  width: 100%;
  height: 100%;
`;

const MiniaturaDeBloco: React.FC<MiniaturaDeBlocoProps> = ({ block, size }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (context) {
      drawBlock(context, block, { x: 0, y: 0, width: size, height: size });
    }
  }, [block, size]);

  return <Canvas ref={canvasRef} width={size} height={size} />;
};

export default MiniaturaDeBloco;
