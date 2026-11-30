import { useEffect, useState } from "react";

const prefersReducedMotion = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

// Reveals text like CloudDuck is speaking it. Screen readers get the full text at once.
export default function TypedText({ text, duration = 1100 }) {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? text.length : 0));
  const [source, setSource] = useState(text);
  if (source !== text) {
    setSource(text);
    setShown(prefersReducedMotion() ? text.length : 0);
  }
  useEffect(() => {
    if (shown >= text.length) return undefined;
    const step = Math.max(1, Math.ceil(text.length / (duration / 20)));
    const id = setTimeout(() => setShown((value) => Math.min(text.length, value + step)), 20);
    return () => clearTimeout(id);
  }, [shown, text, duration]);
  const done = shown >= text.length;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className={done ? "" : "typing"}>
        {text.slice(0, shown)}
      </span>
    </>
  );
}
