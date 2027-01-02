export const WEEKDAYS = ["D", "S", "T", "Q", "Q", "S", "S"];
export const CALENDAR_COLUMNS = WEEKDAYS.length;
export const DEMO_DAYS = [2, 5, 8, 10, 13, 17, 20, 23, 27];

const MONTHS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];
const MONTHS_IN_YEAR = MONTHS.length;

export const toMonthIndex = (year: number, month: number) =>
  year * MONTHS_IN_YEAR + month;

export const MIN_CALENDAR_MONTH = toMonthIndex(2027, 0);

const splitMonth = (index: number) => ({
  year: Math.floor(index / MONTHS_IN_YEAR),
  month: index % MONTHS_IN_YEAR,
});

export const getMaxCalendarMonth = (date: Date = new Date()) =>
  Math.max(
    MIN_CALENDAR_MONTH,
    toMonthIndex(date.getFullYear(), date.getMonth()),
  );

export const clampCalendarMonth = (index: number, date?: Date) =>
  Math.min(getMaxCalendarMonth(date), Math.max(MIN_CALENDAR_MONTH, index));

export const getMonthDays = (index: number) => {
  const { year, month } = splitMonth(index);
  return new Date(year, month + 1, 0).getDate();
};

export const getMonthOffset = (index: number) => {
  const { year, month } = splitMonth(index);
  return new Date(year, month, 1).getDay();
};

export const getMonthRows = (index: number) =>
  Math.ceil((getMonthOffset(index) + getMonthDays(index)) / CALENDAR_COLUMNS);

export const getMonthLabel = (index: number) => {
  const { year, month } = splitMonth(index);
  return `${MONTHS[month].toUpperCase()} ${year}`;
};

export const getMonthTexts = (index: number) => {
  const { year, month } = splitMonth(index);
  return { leftText: MONTHS[month], rightText: String(year % 100) };
};

export const getDayLabel = (day: number) => String(day).padStart(2, "0");

export const getFileDay = (lastModified: number, index: number) => {
  const date = new Date(lastModified);
  return toMonthIndex(date.getFullYear(), date.getMonth()) === index
    ? date.getDate()
    : null;
};
