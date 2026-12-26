import { css } from "styled-components";
import { theme } from "./theme";

export const onMobile = `@media (max-width: ${theme.breakpoints.mobile}px)`;

export const LABEL_COLUMN = "80px";

export const SHORT_SCREEN = `@media (max-width: ${theme.breakpoints.mobile}px) and (max-height: 640px)`;

export const stackedGroup = css`
  ${onMobile} {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 6px;
  }

  ${SHORT_SCREEN} {
    gap: 4px;
  }
`;

export const segmentedTrack = css`
  ${onMobile} {
    display: flex;
    flex-wrap: nowrap;
    gap: 0;
    background-color: ${({ theme }) => theme.colors.stage};
  }
`;

export const segmentedOption = css<{ $isActive: boolean }>`
  ${onMobile} {
    && {
      position: relative;
      isolation: isolate;
      flex: 1 0 auto;
      flex-direction: row;
      min-width: 48px;
      height: 44px;
      gap: 6px;
      padding: 0 12px;
      white-space: nowrap;
      border: none;
      background-color: transparent;
      color: ${({ theme, $isActive }) =>
        $isActive ? theme.colors.surface : theme.colors.ink};
      font-weight: ${({ $isActive }) => ($isActive ? 600 : 400)};
    }

    &&::before {
      content: "";
      position: absolute;
      inset: 3px;
      z-index: -1;
      background-color: ${({ theme, $isActive }) =>
        $isActive ? theme.colors.ink : "transparent"};
    }
  }
`;
