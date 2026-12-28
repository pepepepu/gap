import React, { useId, useRef } from "react";
import styled from "styled-components";
import { useIndicadorDeRolagem } from "../../../hooks/useIndicadorDeRolagem";
import { SHORT_SCREEN } from "../../../styles/mobile";
import { Icone } from "../../atoms";
import type { IconName } from "../../atoms/Icone/icones";
import FaixaRolavel from "../FaixaRolavel";

export interface Aba {
  id: string;
  label: string;
  icon: IconName;
  content: React.ReactNode;
}

interface AbasProps {
  label: string;
  tabs: Aba[];
  activeId: string;
  onSelect: (id: string) => void;
  isDense?: boolean;
  action?: React.ReactNode;
}

const Panel = styled.div<{ $isDense: boolean }>`
  position: relative;
  height: ${({ $isDense }) =>
    $isDense ? "min(250px, 39dvh)" : "min(212px, 30dvh)"};
`;

const PanelScroll = styled.div`
  height: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  &:focus-visible {
    outline-offset: -2px;
  }
`;

const PanelContent = styled.div<{ $isDense: boolean }>`
  display: flex;
  flex-direction: column;
  gap: ${({ $isDense }) => ($isDense ? "14px" : "1rem")};
  padding: ${({ $isDense }) => ($isDense ? "14px" : "12px")}
    max(1rem, env(safe-area-inset-right))
    ${({ $isDense }) => ($isDense ? "14px" : "12px")}
    max(1rem, env(safe-area-inset-left));

  ${SHORT_SCREEN} {
    ${({ $isDense }) =>
      $isDense && "gap: 6px; padding-top: 9px; padding-bottom: 9px;"}
  }
`;

const ScrollHint = styled.div<{ $isVisible: boolean }>`
  position: absolute;
  inset: auto 0 0;
  height: 32px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: linear-gradient(
    to top,
    ${({ theme }) => theme.colors.background} 40%,
    transparent
  );
  color: ${({ theme }) => theme.colors.muted};
  opacity: ${({ $isVisible }) => ($isVisible ? 1 : 0)};
  pointer-events: none;
`;

const Bar = styled.div`
  display: flex;
  align-items: stretch;
  border-top: 1px solid ${({ theme }) => theme.colors.stage};
  padding: 0 calc(8px + env(safe-area-inset-right)) env(safe-area-inset-bottom)
    env(safe-area-inset-left);
`;

const TabList = styled(FaixaRolavel)`
  padding-left: 4px;
`;

const Tab = styled.button<{ $isActive: boolean }>`
  flex: 1 0 auto;
  position: relative;
  height: 64px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 14px;
  border: none;
  background-color: transparent;
  color: ${({ theme, $isActive }) =>
    $isActive ? theme.colors.ink : theme.colors.muted};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &::before {
    content: "";
    position: absolute;
    top: 0;
    width: 28px;
    height: 3px;
    background-color: ${({ theme, $isActive }) =>
      $isActive ? theme.colors.cyan : "transparent"};
  }

  &:focus-visible {
    outline-offset: -2px;
  }

  @media (max-width: 359px) {
    min-width: 44px;
    padding: 0 8px;
  }
`;

const TabLabel = styled.span<{ $isActive: boolean }>`
  font-size: 0.75rem;
  font-weight: ${({ $isActive }) => ($isActive ? 700 : 500)};
  white-space: nowrap;
`;

const Action = styled.div`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  margin: 10px 0;
  padding-left: 8px;
  border-left: 1px solid ${({ theme }) => theme.colors.border};
`;

interface PainelRolavelProps extends React.PropsWithChildren {
  isDense: boolean;
}

const PainelRolavel: React.FC<PainelRolavelProps> = ({ isDense, children }) => {
  const { scrollRef, contentRef, hasMore } = useIndicadorDeRolagem();

  return (
    <>
      <PanelScroll ref={scrollRef}>
        <PanelContent ref={contentRef} $isDense={isDense}>
          {children}
        </PanelContent>
      </PanelScroll>
      <ScrollHint $isVisible={hasMore} aria-hidden="true">
        <Icone name="rolar" size="0.75rem" />
      </ScrollHint>
    </>
  );
};

const Abas: React.FC<AbasProps> = ({
  label,
  tabs,
  activeId,
  onSelect,
  isDense = false,
  action,
}) => {
  const id = useId();
  const tabsRef = useRef(new Map<string, HTMLButtonElement>());
  const activeTab = tabs.find((tab) => tab.id === activeId) ?? tabs[0];

  const selectTab = (index: number) => {
    onSelect(tabs[index].id);
    tabsRef.current.get(tabs[index].id)?.focus({ preventScroll: true });
  };

  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    const targets: Record<string, number> = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    const target = targets[event.key];
    if (target === undefined) return;
    event.preventDefault();
    selectTab(target);
  };

  return (
    <>
      <Panel
        $isDense={isDense}
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-${activeTab.id}`}
      >
        <PainelRolavel key={activeTab.id} isDense={isDense}>
          {activeTab.content}
        </PainelRolavel>
      </Panel>
      <Bar>
        <TabList role="tablist" aria-label={label}>
          {tabs.map((tab, index) => {
            const isActive = tab.id === activeTab.id;
            return (
              <Tab
                key={tab.id}
                ref={(element) => {
                  if (element) tabsRef.current.set(tab.id, element);
                  else tabsRef.current.delete(tab.id);
                }}
                id={`${id}-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`${id}-panel`}
                tabIndex={isActive ? 0 : -1}
                $isActive={isActive}
                onClick={() => onSelect(tab.id)}
                onKeyDown={(event) => handleKeyDown(event, index)}
              >
                <Icone name={tab.icon} />
                <TabLabel $isActive={isActive}>{tab.label}</TabLabel>
              </Tab>
            );
          })}
        </TabList>
        {action && <Action>{action}</Action>}
      </Bar>
    </>
  );
};

export default Abas;
