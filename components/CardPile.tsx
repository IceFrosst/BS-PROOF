"use client";
/*
 * One ingredient's grades as a pile of cards (docs/ui/UPDATES-02.md §4 "Card pile"): the top
 * card with up to two peeking behind (each 14 px lower and 5 % smaller). A swipe of more than
 * 60 px, or an arrow button, slides the top card off (220 ms) and the pile moves on; it wraps.
 * Only the top card is exposed to assistive tech. Vertical page scroll keeps working
 * (`touch-action: pan-y`); with reduced motion nothing slides.
 *
 * The pile is as tall as its tallest card (at least 424 px, founder 2026-12-02): a grade can
 * carry several long warnings, and a fixed height would cut them off.
 */
import { useEffect, useRef, useState, type PointerEvent } from "react";

import styles from "./CardPile.module.css";
import { GradeCard } from "./GradeCard";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";
import type { CardView } from "@/lib/ui/grades";
import { useStrings } from "./useLang";

const SWIPE_PX = 60;
const SLIDE_MS = 220;
const PEEK = 2;

const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function CardPile({ title, cards }: { title: string; cards: CardView[] }) {
  const strings = useStrings();
  const n = cards.length;
  const [top, setTop] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const [out, setOut] = useState<-1 | 1 | null>(null);
  const startX = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  /** The step of the slide in progress, so a quick second tap is never lost. */
  const pending = useRef<number | null>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function settle() {
    window.clearTimeout(timer.current);
    if (pending.current !== null) {
      const step = pending.current;
      pending.current = null;
      setTop((t) => (t + step + n) % n);
    }
    setOut(null);
  }

  /** The top card leaves towards `dir` (-1 left, 1 right) and the pile moves by `step`. */
  function slide(dir: -1 | 1, step: 1 | -1) {
    settle();
    setDrag(null);
    if (reducedMotion()) {
      setTop((t) => (t + step + n) % n);
      return;
    }
    pending.current = step;
    setOut(dir);
    timer.current = window.setTimeout(settle, SLIDE_MS);
  }

  function onDown(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    settle();
    startX.current = e.clientX;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDrag(0);
  }
  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (drag !== null) setDrag(e.clientX - startX.current);
  }
  function onUp(e: PointerEvent<HTMLDivElement>) {
    if (drag === null) return;
    const dx = e.clientX - startX.current;
    if (Math.abs(dx) > SWIPE_PX) slide(dx > 0 ? 1 : -1, 1);
    else setDrag(null);
  }

  return (
    <div className={styles.wrap}>
      <div
        className={styles.pile}
        role="group"
        aria-label={strings.grades.pile(title)}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => setDrag(null)}
      >
        {cards.map((card, i) => {
          const pos = (i - top + n) % n;
          const dragging = pos === 0 && drag !== null;
          const leaving = pos === 0 && out !== null;
          const depth = Math.min(pos, PEEK);
          const transform = dragging
            ? `translateX(${drag}px) rotate(${drag / 25}deg)`
            : leaving
              ? `translateX(${out * 105}%) rotate(${out * 8}deg)`
              : `translateY(${depth * 14}px) scale(${1 - depth * 0.05})`;
          return (
            <GradeCard
              key={card.key}
              card={card}
              hidden={pos !== 0}
              style={{ zIndex: n - pos, transform }}
              data-pos={pos > PEEK ? "back" : pos}
              data-dragging={dragging || undefined}
            />
          );
        })}
      </div>
      <div className={styles.controls}>
        <button type="button" className={styles.arrow} aria-label={strings.grades.previous} onClick={() => slide(1, -1)}>
          <ChevronLeftIcon />
        </button>
        <span className={styles.counter} aria-live="polite">
          {strings.grades.counter(top + 1, n)}
        </span>
        <button type="button" className={styles.arrow} aria-label={strings.grades.next} onClick={() => slide(-1, 1)}>
          <ChevronRightIcon size={22} />
        </button>
      </div>
    </div>
  );
}
