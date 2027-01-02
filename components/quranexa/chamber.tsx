"use client";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import type { Chamber, Mood } from "./chamber-scene";

/** A place in the page the light can stand. The highest rank is used. */
export function LightSlot({
  place,
  rank,
  children,
}: {
  place: "greeting" | "search" | "side" | "voice";
  rank: number;
  children?: ReactNode;
}) {
  return (
    <div className="light-slot" data-place={place} data-light={rank} aria-hidden="true">
      {children}
    </div>
  );
}

/** Lean a card toward the pointer, as if it had weight. */
export function tilt(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const box = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width,
    y = (e.clientY - box.top) / box.height;
  const style = e.currentTarget.style;
  style.setProperty("--rx", ((0.5 - y) * 15).toFixed(2) + "deg");
  style.setProperty("--ry", ((x - 0.5) * 17).toFixed(2) + "deg");
  style.setProperty("--gx", (x * 100).toFixed(1) + "%");
  style.setProperty("--gy", (y * 100).toFixed(1) + "%");
}
export function untilt(e: PointerEvent<HTMLElement>) {
  for (const name of ["--rx", "--ry"]) e.currentTarget.style.removeProperty(name);
}

export function ChamberRoom({
  mood,
  lamps,
  typed,
  flare,
  motion,
  page,
}: {
  mood: Mood;
  lamps: number;
  typed: number;
  flare: number;
  motion: boolean;
  page: RefObject<HTMLElement | null>;
}) {
  const host = useRef<HTMLDivElement>(null),
    scene = useRef<Chamber | null>(null),
    latest = useRef({ mood, lamps });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    latest.current = { mood, lamps };
    scene.current?.mood(mood);
    scene.current?.lamps(lamps);
  }, [mood, lamps]);
  useEffect(() => {
    if (typed) scene.current?.pulse(0.3);
  }, [typed]);
  useEffect(() => scene.current?.flare(flare), [flare]);
  useEffect(() => {
    let live = true;
    void import("./chamber-scene")
      .then(({ createChamber }) => {
        if (!live || !host.current || !page.current) return;
        scene.current = createChamber(
          host.current,
          page.current,
          !motion || matchMedia("(prefers-reduced-motion: reduce)").matches,
        );
        scene.current.mood(latest.current.mood);
        scene.current.lamps(latest.current.lamps);
        setReady(true);
      })
      // Without WebGL the painted backdrop and emblem stay in place.
      .catch(() => {});
    return () => {
      live = false;
      scene.current?.dispose();
      scene.current = null;
      setReady(false);
    };
  }, [motion, page]);
  return <div ref={host} className="chamber" data-ready={ready} aria-hidden="true" />;
}
