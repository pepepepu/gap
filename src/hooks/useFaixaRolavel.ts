import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type MouseEvent,
} from "react";

const TOLERANCE = 2;
const ACTIVE_ITEM = '[aria-selected="true"], [aria-pressed="true"]';

const centerItem = (item: Element) => {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  item.scrollIntoView({
    behavior: reduceMotion ? "auto" : "smooth",
    inline: "center",
    block: "nearest",
  });
};

export const useFaixaRolavel = () => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState({ start: false, end: false });

  useLayoutEffect(() => {
    const track = trackRef.current;
    const item = track?.querySelector(ACTIVE_ITEM);
    if (!track || !item) return;

    const trackBounds = track.getBoundingClientRect();
    const itemBounds = item.getBoundingClientRect();
    if (itemBounds.right <= trackBounds.right) return;
    track.scrollLeft =
      itemBounds.left -
      trackBounds.left -
      (trackBounds.width - itemBounds.width) / 2;
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const update = () => {
      const remaining = track.scrollWidth - track.clientWidth;
      const start = track.scrollLeft > TOLERANCE;
      const end = remaining - track.scrollLeft > TOLERANCE;
      setOverflow((current) =>
        current.start === start && current.end === end
          ? current
          : { start, end },
      );
    };

    const observer = new ResizeObserver(update);
    observer.observe(track);
    for (const child of track.children) observer.observe(child);
    track.addEventListener("scroll", update, { passive: true });

    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", update);
    };
  }, []);

  const centerTarget = ({ target }: MouseEvent | FocusEvent) => {
    const track = trackRef.current;
    const item = target instanceof Element && target.closest("button");
    if (!track || !item || track.scrollWidth <= track.clientWidth) return;
    centerItem(item);
  };

  const handlers = {
    onClick: centerTarget,
    onFocus: (event: FocusEvent) => {
      if (event.target.matches(":focus-visible")) centerTarget(event);
    },
  };

  return { trackRef, overflow, handlers };
};
