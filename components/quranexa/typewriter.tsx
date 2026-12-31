"use client";
import { useState, useEffect } from "react";
export function Typewriter({
  text,
  animate,
  delay = 0,
}: {
  text: string;
  animate: boolean;
  delay?: number;
}) {
  const [count, setCount] = useState(animate ? 0 : text.length);
  useEffect(() => {
    if (!animate || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCount(text.length);
      return;
    }
    let id = 0;
    const start = performance.now() + Math.min(280, delay),
      duration = Math.min(590, Math.max(140, text.length * 3));
    function reveal(t: number) {
      const distance = Math.min(1, Math.max(0, (t - start) / duration));
      let end = Math.floor(distance * text.length);
      if (end > 0 && /[\uD800-\uDBFF]/.test(text[end - 1])) end++;
      if (/[\u0600-\u06ff]/.test(text)) {
        while (end < text.length && end > 0 && !/\s/.test(text[end])) end++;
      }
      setCount(end);
      if (distance < 1) id = requestAnimationFrame(reveal);
    }
    id = requestAnimationFrame(reveal);
    return () => cancelAnimationFrame(id);
  }, [text, animate, delay]);
  return (
    <>
      <span aria-hidden="true">
        {text.slice(0, count)}
        {count < text.length && <span className="ink-dot" />}
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}
