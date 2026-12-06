"use client";
/*
 * What every overlay does (docs/ui/UPDATES-06.md §8): focus moves in when it opens (to
 * `initial`, else the first heading, else the first control), Tab and Shift+Tab stay inside,
 * Escape calls `onEscape`, and when it closes focus returns to the control that opened it (or
 * `fallback` when that control is gone). The page behind is made inert by AppShell.
 * Google's sign-in button is an iframe: it counts as focusable.
 */
import { useEffect, useRef, type KeyboardEvent, type RefObject } from "react";

const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), [href], iframe, [tabindex]:not([tabindex="-1"])';

interface Options {
  initial?: RefObject<HTMLElement | null>;
  onEscape: () => void;
  fallback?: () => HTMLElement | null;
  /** False when the overlay closed by opening a screen that takes the focus itself. */
  restore?: () => boolean;
}

export function useOverlay(box: RefObject<HTMLElement | null>, { initial, onEscape, fallback, restore }: Options) {
  const escape = useRef(onEscape);
  const back = useRef(fallback);
  const shouldRestore = useRef(restore);
  useEffect(() => {
    escape.current = onEscape;
    back.current = fallback;
    shouldRestore.current = restore;
  });

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const target = initial?.current ?? box.current?.querySelector<HTMLElement>("h2") ?? box.current?.querySelector<HTMLElement>(FOCUSABLE);
    // No scroll: the overlay may still be sliding in (the drawer, the sheet).
    target?.focus({ preventScroll: true });
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") escape.current();
    };
    // Tab pressed inside Google's iframe never reaches `trap`: bring stray focus back in.
    const onFocusIn = (e: FocusEvent) => {
      const el = e.target as Node | null;
      if (box.current && el && !box.current.contains(el)) {
        box.current.querySelector<HTMLElement>(FOCUSABLE)?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocusIn);
      // After the commit: the page is no longer inert by now.
      window.setTimeout(() => {
        if (shouldRestore.current && !shouldRestore.current()) return;
        if (opener?.isConnected && !opener.closest("[inert]")) opener.focus();
        else back.current?.()?.focus();
      }, 0);
    };
    // Mount and unmount only: the overlay's own lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** onKeyDown for the overlay's box: keep Tab inside. */
  return function trap(e: KeyboardEvent<HTMLElement>) {
    if (e.key !== "Tab" || !box.current) return;
    const items = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !el.closest("[hidden]"));
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement as HTMLElement | null;
    const inside = active ? items.includes(active) : false;
    if (e.shiftKey && (active === first || !inside)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !inside)) {
      e.preventDefault();
      first.focus();
    }
  };
}
