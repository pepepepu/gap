import React from "react";
import styled from "styled-components";
import {
  getDayLabel,
  getMaxCalendarMonth,
  getMonthDays,
  getMonthLabel,
  MIN_CALENDAR_MONTH,
} from "../../../constants/calendario";
import type { RetrospectivePhoto } from "../../../constants/retrospectiva";
import { useRetrospectivaStore } from "../../../store/useRetrospectivaStore";
import { onMobile } from "../../../styles/mobile";
import { Button, Icone } from "../../atoms";
import { Grupo, SelectionGroup } from "../../molecules";

const MonthRow = styled.div`
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) 44px;
  align-items: center;
`;

const Month = styled.output`
  font-size: 0.875rem;
  font-weight: 600;
  text-align: center;
  font-variant-numeric: tabular-nums;
`;

const DayPicker = styled.div`
  button {
    max-width: calc((100% - 32px) / 5);

    ${onMobile} {
      max-width: none;
    }
  }
`;

const NextIcon = styled.span`
  display: flex;
  transform: scaleX(-1);
`;

export const ControleDoMes: React.FC = () => {
  const month = useRetrospectivaStore((state) => state.calendarMonth);
  const setMonth = useRetrospectivaStore((state) => state.setCalendarMonth);

  return (
    <Grupo label="Mês">
      <MonthRow>
        <Button
          isSquare
          aria-label="Mês anterior"
          title="Mês anterior"
          disabled={month <= MIN_CALENDAR_MONTH}
          onClick={() => setMonth(month - 1)}
        >
          <Icone name="voltar" size="1rem" />
        </Button>
        <Month aria-live="polite">{getMonthLabel(month)}</Month>
        <Button
          isSquare
          aria-label="Próximo mês"
          title="Próximo mês"
          disabled={month >= getMaxCalendarMonth()}
          onClick={() => setMonth(month + 1)}
        >
          <NextIcon>
            <Icone name="voltar" size="1rem" />
          </NextIcon>
        </Button>
      </MonthRow>
    </Grupo>
  );
};

export const ControleDoDia: React.FC<{ photo: RetrospectivePhoto }> = ({
  photo,
}) => {
  const month = useRetrospectivaStore((state) => state.calendarMonth);
  const photos = useRetrospectivaStore((state) => state.photos);
  const setPhotoDay = useRetrospectivaStore((state) => state.setPhotoDay);
  const taken = new Set(
    photos.flatMap(({ id, day }) => (id === photo.id ? [] : [day])),
  );
  const options = Array.from({ length: getMonthDays(month) }, (_, index) => {
    const day = index + 1;
    const label = getDayLabel(day);
    return {
      label: taken.has(day) ? `${label}■` : label,
      name: `Dia ${label}${taken.has(day) ? ", ocupado, troca de lugar" : ""}`,
      value: String(day),
    };
  });

  return (
    <DayPicker>
      {" "}
      <SelectionGroup
        label="Dia do mês"
        mobileLabel="Dia"
        value={String(photo.day)}
        onChange={(value) => setPhotoDay(photo.id, Number(value))}
        options={options}
        optionMinWidth={44}
      />
    </DayPicker>
  );
};
