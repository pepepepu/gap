import { css } from "styled-components";
import { theme } from "./theme";

export const onMobile = `@media (max-width: ${theme.breakpoints.mobile}px)`;

export const LABEL_COLUMN = "80px";

export const segmentedTrack = css`
  ${onMobile} {
    display: flex;
    flex-wrap: nowrap;
    gap: 0;
    background-color: ${({ theme }) => theme.colors.stage};
    border-radius: 10px;
  }
`;

export const segmentedOption = css<{ $isActive: boolean }>`
  ${onMobile} {
    && {
      position: relative;
      isolation: isolate;
      flex: 1;
      flex-direction: row;
      min-width: 0;
      height: 44px;
      gap: 6px;
      padding: 0 4px;
      white-space: nowrap;
      border: none;
      border-radius: 10px;
      background-color: transparent;
      color: ${({ theme }) => theme.colors.ink};
      font-weight: ${({ $isActive }) => ($isActive ? 600 : 400)};
    }

    &&::before {
      content: "";
      position: absolute;
      inset: 3px;
      z-index: -1;
      border-radius: 8px;
      background-color: ${({ theme, $isActive }) =>
        $isActive ? theme.colors.cyan : "transparent"};
      transition: background-color 0.15s ease;
    }
  }
`;
