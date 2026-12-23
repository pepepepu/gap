import { useEffect, useRef, useState } from "react";

const TOLERANCE = 4;

export const useIndicadorDeRolagem = () => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    const container = scrollRef.current;
    const content = contentRef.current;
    if (!container || !content) return;

    const update = () =>
      setHasMore(
        container.scrollHeight - container.clientHeight - container.scrollTop >
          TOLERANCE,
      );

    const observer = new ResizeObserver(update);
    observer.observe(container);
    observer.observe(content);
    container.addEventListener("scroll", update, { passive: true });

    return () => {
      observer.disconnect();
      container.removeEventListener("scroll", update);
    };
  }, []);

  return { scrollRef, contentRef, hasMore };
};
