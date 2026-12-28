import React from "react";
import { selectClip, useLacunaStore } from "../../../store/useLacunaStore";
import { TrilhaDeTrecho } from "../TrilhaDeTrecho";

export const ControleTrecho: React.FC = () => {
  const clip = useLacunaStore(selectClip);
  return clip && <TrilhaDeTrecho clip={clip} />;
};
