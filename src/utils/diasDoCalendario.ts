import { getFileDay, getMonthDays } from "../constants/calendario";
import type { RetrospectivePhoto } from "../constants/retrospectiva";

type DatedPhoto = Pick<
  RetrospectivePhoto,
  "id" | "lastModified" | "day" | "hasOwnDay"
>;

export const assignDays = <T extends DatedPhoto>(
  photos: T[],
  month: number,
): T[] => {
  if (photos.every(({ day }) => day !== null)) return photos;
  const taken = new Set(photos.map(({ day }) => day));
  const dated = new Map<number, number>();
  photos.forEach(({ id, lastModified, day }) => {
    const fileDay = getFileDay(lastModified, month);
    if (day !== null || fileDay === null || taken.has(fileDay)) return;
    dated.set(id, fileDay);
    taken.add(fileDay);
  });

  const days = getMonthDays(month);
  let next = 1;
  return photos.map((photo) => {
    if (photo.day !== null) return photo;
    const fileDay = dated.get(photo.id);
    if (fileDay !== undefined) return { ...photo, day: fileDay };
    while (next <= days && taken.has(next)) next += 1;
    if (next > days) return photo;
    taken.add(next);
    return { ...photo, day: next };
  });
};

export const moveToMonth = <T extends DatedPhoto>(photos: T[], month: number) =>
  assignDays(
    photos.map((photo) =>
      photo.hasOwnDay && photo.day !== null && photo.day <= getMonthDays(month)
        ? photo
        : { ...photo, day: null, hasOwnDay: false },
    ),
    month,
  );

export const changeDay = <T extends DatedPhoto>(
  photos: T[],
  id: number,
  day: number,
): T[] => {
  const moved = photos.find((photo) => photo.id === id);
  if (!moved || moved.day === day) return photos;
  return photos.map((photo) => {
    if (photo.id === id) return { ...photo, day, hasOwnDay: true };
    return photo.day === day
      ? { ...photo, day: moved.day, hasOwnDay: moved.day !== null }
      : photo;
  });
};
