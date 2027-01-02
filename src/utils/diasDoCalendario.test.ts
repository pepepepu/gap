import { afterEach, describe, expect, it, vi } from "vitest";
import { MIN_CALENDAR_MONTH } from "../constants/calendario";
import { useRetrospectivaStore } from "../store/useRetrospectivaStore";
import { assignDays, changeDay, moveToMonth } from "./diasDoCalendario";
import { getCalendarNotice } from "./lote";

const createItem = (id: number, date?: [number, number, number]) => ({
  id,
  lastModified: date ? new Date(...date, 12).getTime() : 0,
  day: null as number | null,
  hasOwnDay: false,
});

const getDays = (items: { day: number | null }[]) =>
  items.map(({ day }) => day);

describe("alocação nos dias", () => {
  it("usa a data do arquivo e completa o resto em sequência", () => {
    const items = [
      createItem(1),
      createItem(2, [2027, 0, 1]),
      createItem(3, [2027, 0, 20]),
      createItem(4, [2026, 11, 20]),
      createItem(5, [2027, 0, 20]),
    ];
    expect(getDays(assignDays(items, MIN_CALENDAR_MONTH))).toEqual([
      2, 1, 20, 3, 4,
    ]);
  });

  it("não move quem já tem dia", () => {
    const first = assignDays([createItem(1)], MIN_CALENDAR_MONTH);
    const next = assignDays(
      [...first, createItem(2, [2027, 0, 1])],
      MIN_CALENDAR_MONTH,
    );
    expect(getDays(next)).toEqual([1, 2]);
  });

  it("deixa o excesso fora do mês e avisa", () => {
    const items = assignDays(
      Array.from({ length: 33 }, (_, index) => createItem(index)),
      MIN_CALENDAR_MONTH,
    );
    expect(new Set(getDays(items.slice(0, 31))).size).toBe(31);
    expect(getDays(items.slice(31))).toEqual([null, null]);
    expect(
      getCalendarNotice({
        model: "calendar",
        calendarMonth: MIN_CALENDAR_MONTH,
        photos: items as never,
      }),
    ).toBe("O mês tem 31 dias: 2 itens ficaram fora do calendário.");
  });

  it("troca de lugar com o dia ocupado", () => {
    const items = assignDays(
      [1, 2, 3].map((id) => createItem(id)),
      MIN_CALENDAR_MONTH,
    );
    expect(getDays(changeDay(items, 1, 3))).toEqual([3, 2, 1]);
    expect(getDays(changeDay(items, 1, 15))).toEqual([15, 2, 3]);
  });

  it("mantém a escolha manual ao trocar de mês e refaz o resto", () => {
    const items = changeDay(
      assignDays(
        [createItem(1), createItem(2), createItem(3, [2027, 1, 10])],
        MIN_CALENDAR_MONTH,
      ),
      1,
      15,
    );
    expect(getDays(moveToMonth(items, MIN_CALENDAR_MONTH + 1))).toEqual([
      15, 1, 10,
    ]);
    const late = changeDay(items, 1, 31);
    expect(getDays(moveToMonth(late, MIN_CALENDAR_MONTH + 1))).toEqual([
      1, 2, 10,
    ]);
  });
});

describe("modelo Calendário na página", () => {
  const { getState } = useRetrospectivaStore;

  afterEach(() => {
    getState().setModel("single");
    getState().reset();
    vi.useRealTimers();
  });

  it("sugere mês e ano e respeita o texto digitado", () => {
    vi.useFakeTimers({ now: new Date(2027, 2, 10) });
    getState().setModel("single");
    getState().reset();
    getState().setModel("calendar");
    const getTexts = () => [getState().leftText, getState().rightText];
    expect(getTexts()).toEqual(["mar", "27"]);
    getState().setCalendarMonth(MIN_CALENDAR_MONTH - 1);
    expect(getState().calendarMonth).toBe(MIN_CALENDAR_MONTH);
    expect(getTexts()).toEqual(["jan", "27"]);
    getState().setCalendarMonth(MIN_CALENDAR_MONTH + 9);
    expect(getTexts()).toEqual(["mar", "27"]);
    getState().updateSettings({ leftText: "photo", rightText: "dump" });
    getState().setCalendarMonth(MIN_CALENDAR_MONTH);
    expect(getTexts()).toEqual(["photo", "dump"]);
  });

  it("guarda o excesso ao ir para um mês menor e recupera na volta", () => {
    vi.useFakeTimers({ now: new Date(2027, 2, 10) });
    getState().setModel("calendar");
    getState().setCalendarMonth(MIN_CALENDAR_MONTH);
    getState().startProcessing("importacao");
    for (let index = 0; index < 31; index += 1) {
      getState().addPhoto({
        name: `${index}.png`,
        lastModified: 0,
        source: { width: 1, height: 1 } as HTMLCanvasElement,
        frames: null,
        clip: null,
        color: "#141416",
      });
    }
    getState().placePhotos();
    getState().finishProcessing("importacao");
    const countPlaced = () =>
      getState().photos.filter(({ day }) => day !== null).length;
    expect(countPlaced()).toBe(31);
    getState().setCalendarMonth(MIN_CALENDAR_MONTH + 1);
    expect(countPlaced()).toBe(28);
    expect(getState().photos).toHaveLength(31);
    expect(getCalendarNotice(getState())).toBe(
      "O mês tem 28 dias: 3 itens ficaram fora do calendário.",
    );
    getState().setCalendarMonth(MIN_CALENDAR_MONTH);
    expect(countPlaced()).toBe(31);
    expect(getCalendarNotice(getState())).toBeNull();
  });

  it("devolve o texto padrão ao sair do modelo", () => {
    const before = [getState().leftText, getState().rightText];
    getState().setModel("calendar");
    expect([getState().leftText, getState().rightText]).not.toEqual(before);
    getState().setModel("grid");
    expect([getState().leftText, getState().rightText]).toEqual(before);
  });
});
