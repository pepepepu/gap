import { css } from "styled-components";

export const coverScreen = css`
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 16px;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  padding: calc(clamp(20px, 4vh, 48px) + env(safe-area-inset-top))
    max(24px, 4vw, env(safe-area-inset-right))
    calc(clamp(20px, 4vh, 48px) + env(safe-area-inset-bottom))
    max(24px, 4vw, env(safe-area-inset-left));
  background-color: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.ink};
`;

export const coverTitle = css`
  font-size: clamp(1.25rem, min(6.4vw, 8vh), 3.5rem);
  line-height: 1.2;
`;

export const coverNote = css`
  font-size: 0.7rem;
  line-height: 1.5;
  color: ${({ theme }) => theme.colors.muted};
`;
