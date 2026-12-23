import React from "react";
import styled from "styled-components";
import { useCanvasDePrevia } from "../../../hooks/useCanvasDePrevia";
import { Text } from "../../atoms";
import {
  BackgroundImg,
  CanvasArea,
  CutoutContainer,
  CutoutInner,
  DynamicText,
  Hole,
  ImageSection,
  SeparatorText,
  SeparatorWrapper,
  TextSection,
  WordWrapper,
} from "../../molecules/CanvasComponents";

const OffScreen = styled.div`
  position: fixed;
  top: 0;
  left: -10000px;
`;

export const ArteExportacao: React.FC = () => {
  const {
    orientation,
    order,
    format,
    separator,
    textSize,
    bgColor,
    textColor,
    shape,
    size,
    quantity,
    cutoutPositions,
    exportImage,
    words,
    imgW,
    imgH,
    prefix,
    suffix,
  } = useCanvasDePrevia();

  return (
    <OffScreen aria-hidden>
      <CanvasArea id="export-canvas" $format={format}>
        <TextSection
          $orientation={orientation}
          $order={order}
          $bgColor={bgColor}
        >
          <DynamicText $textSize={textSize} $textColor={textColor}>
            {words.map((word, index) => {
              const isCutout = index < words.length - 1 && index < quantity;
              const hasSeparatorText =
                index < words.length - 1 && separator !== "none";
              const pos = cutoutPositions[index] || { x: 50, y: 50 };

              return (
                <React.Fragment key={index}>
                  <WordWrapper>{word}</WordWrapper>
                  {index < words.length - 1 && (
                    <SeparatorWrapper>
                      {hasSeparatorText && (
                        <SeparatorText $textColor={textColor}>
                          {prefix}
                        </SeparatorText>
                      )}
                      {isCutout && exportImage && (
                        <CutoutContainer $size={size} $shape={shape}>
                          <CutoutInner
                            src={exportImage}
                            alt="cutout"
                            $imgW={imgW}
                            $imgH={imgH}
                            $posX={pos.x}
                            $posY={pos.y}
                            $size={size}
                          />
                        </CutoutContainer>
                      )}
                      {hasSeparatorText && (
                        <SeparatorText $textColor={textColor}>
                          {suffix}
                        </SeparatorText>
                      )}
                    </SeparatorWrapper>
                  )}
                </React.Fragment>
              );
            })}
          </DynamicText>
        </TextSection>
        <ImageSection $orientation={orientation} $order={order}>
          {exportImage && <BackgroundImg src={exportImage} alt="background" />}
          {!exportImage && (
            <Text
              color="white"
              size="16px"
              weight="500"
              align="center"
              style={{ zIndex: 1 }}
            >
              A imagem aparecerá aqui
            </Text>
          )}
          {exportImage &&
            Array.from({ length: quantity }).map((_, index) => {
              const pos = cutoutPositions[index] || { x: 50, y: 50 };
              return (
                <Hole
                  key={index}
                  $size={size}
                  $shape={shape}
                  $posX={pos.x}
                  $posY={pos.y}
                  $bgColor={bgColor}
                />
              );
            })}
        </ImageSection>
      </CanvasArea>
    </OffScreen>
  );
};
