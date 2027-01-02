import { describe, expect, it } from "vitest";
import {
  clampCalendarMonth,
  getFileDay,
  getMaxCalendarMonth,
  getMonthDays,
  getMonthLabel,
  getMonthOffset,
  getMonthRows,
  getMonthTexts,
  MIN_CALENDAR_MONTH,
  toMonthIndex,
  WEEKDAYS,
} from "./calendario";

const TODAY = new Date(2027, 1, 14);

describe("limites do calendário", () => {
  it("nunca volta para antes de janeiro de 2027", () => {
    [toMonthIndex(2026, 11), toMonthIndex(2026, 0), 0, -5].forEach((month) =>
      expect(clampCalendarMonth(month, TODAY)).toBe(MIN_CALENDAR_MONTH),
    );
    expect(getMaxCalendarMonth(new Date(2026, 11, 31))).toBe(
      MIN_CALENDAR_MONTH,
    );
  });

  it("nunca passa do mês vigente", () => {
    expect(clampCalendarMonth(toMonthIndex(2027, 2), TODAY)).toBe(
      toMonthIndex(2027, 1),
    );
    expect(clampCalendarMonth(toMonthIndex(2030, 0), TODAY)).toBe(
      toMonthIndex(2027, 1),
    );
    expect(getMaxCalendarMonth(new Date(2027, 0, 1))).toBe(MIN_CALENDAR_MONTH);
    expect(getMaxCalendarMonth(new Date(2028, 4, 31, 23, 59))).toBe(
      toMonthIndex(2028, 4),
    );
  });

  it("escreve o mês e o ano curtos", () => {
    expect(getMonthLabel(MIN_CALENDAR_MONTH)).toBe("JAN 2027");
    expect(getMonthTexts(toMonthIndex(2027, 1))).toEqual({
      leftText: "fev",
      rightText: "27",
    });
  });
});

describe("dias do mês", () => {
  it.each([
    [2027, 0, 31, 5, 6],
    [2027, 1, 28, 1, 5],
    [2027, 3, 30, 4, 5],
    [2027, 4, 31, 6, 6],
    [2027, 7, 31, 0, 5],
    [2028, 1, 29, 2, 5],
    [2032, 1, 29, 0, 5],
    [2037, 1, 28, 0, 4],
  ])("calcula %i/%i", (year, month, days, offset, rows) => {
    const index = toMonthIndex(year, month);
    expect(getMonthDays(index)).toBe(days);
    expect(getMonthOffset(index)).toBe(offset);
    expect(getMonthRows(index)).toBe(rows);
  });

  it("segue a semana brasileira, de domingo a sábado", () => {
    expect(WEEKDAYS.join(" ")).toBe("D S T Q Q S S");
  });

  it("reconhece só arquivos do mês e do ano", () => {
    const date = (year: number, month: number, day: number) =>
      new Date(year, month, day, 12).getTime();
    expect(getFileDay(date(2027, 0, 9), MIN_CALENDAR_MONTH)).toBe(9);
    expect(getFileDay(date(2026, 0, 9), MIN_CALENDAR_MONTH)).toBeNull();
    expect(getFileDay(date(2027, 1, 9), MIN_CALENDAR_MONTH)).toBeNull();
  });
});
