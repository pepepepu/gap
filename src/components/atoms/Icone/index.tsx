import React from "react";
import { ICONS, type IconName } from "./icones";

interface IconeProps {
  name: IconName;
  size?: string;
}

const Icone: React.FC<IconeProps> = ({ name, size = "1.25rem" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    color="currentColor"
    aria-hidden="true"
    focusable="false"
    style={{ display: "block", flexShrink: 0 }}
  >
    {ICONS[name]}
  </svg>
);

export default Icone;
