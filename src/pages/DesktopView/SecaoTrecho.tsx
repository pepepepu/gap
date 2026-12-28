import React, { useEffect, useRef } from "react";
import styled from "styled-components";
import { ControleTrecho, Text } from "../../components";
import {
  selectClip,
  TRIM_TAB,
  useLacunaStore,
} from "../../store/useLacunaStore";
import { theme } from "../../styles/theme";

const HIGHLIGHT_DURATION = 1600;
const HIGHLIGHT = {
  outline: `2px solid ${theme.colors.cyan}`,
  outlineOffset: "8px",
};

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: 10px;
  scroll-margin: 24px;
`;

export const SecaoTrecho: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const player = useLacunaStore((state) => selectClip(state)?.player ?? null);
  const isActive = useLacunaStore((state) => state.activeTab === TRIM_TAB);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !player || !isActive) return;
    section.scrollIntoView({ block: "nearest" });
    const highlight = section.animate(
      [HIGHLIGHT, HIGHLIGHT],
      HIGHLIGHT_DURATION,
    );
    return () => highlight.cancel();
  }, [player, isActive]);

  return (
    <Section ref={sectionRef} aria-label="Trecho">
      <Text size="0.85rem" weight="600">
        Trecho
      </Text>
      <ControleTrecho />
    </Section>
  );
};
