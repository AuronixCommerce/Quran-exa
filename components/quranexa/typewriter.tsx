"use client";
export function Typewriter({
  text,
  animate,
  delay = 0,
}: {
  text: string;
  animate: boolean;
  delay?: number;
}) {
  if (!animate) return <>{text}</>;
  // Reveal whole words together to preserve Arabic joining and diacritics.
  const words = text.match(/\S+\s*/gu) ?? [text];
  const interval = Math.min(46, 1750 / words.length);
  return (
    <>
      <span aria-hidden="true" className="reply-ink">
        {words.map((word, i) => (
          <span
            key={i}
            style={{
              animationDelay: Math.min(960, delay) + i * interval + "ms",
            }}
          >
            {word}
          </span>
        ))}
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}
