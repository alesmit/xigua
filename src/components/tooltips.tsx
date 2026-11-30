"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

// The app's tooltips. Mounted once in the root layout: any element with a
// `data-tooltip="…"` attribute gets a small bubble when the mouse rests on
// it or it is focused from the keyboard. The bubble is drawn here, fixed to
// the viewport, so scrolling containers and dragged rows cannot clip it.

const HOVER_DELAY_MS = 400;
// Moving straight from one tooltip to the next skips the delay.
const WARM_MS = 300;
const GAP = 6;
const MARGIN = 8;

export function Tooltips() {
  const [tip, setTip] = useState<{ text: string; rect: DOMRect } | null>(null);
  const bubble = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let anchor: Element | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let visible = false;
    let hiddenAt = 0;

    const hide = () => {
      clearTimeout(timer);
      anchor = null;
      if (visible) hiddenAt = Date.now();
      visible = false;
      setTip(null);
    };
    const show = (el: Element, delay: number) => {
      if (el === anchor) return;
      hide();
      anchor = el;
      timer = setTimeout(() => {
        const text = el.getAttribute("data-tooltip");
        if (!text || !el.isConnected) return;
        visible = true;
        setTip({ text, rect: el.getBoundingClientRect() });
      }, delay);
    };
    const anchorOf = (e: Event) => (e.target instanceof Element ? e.target.closest("[data-tooltip]") : null);

    const onPointerOver = (e: PointerEvent) => {
      // Touch has no hover, and nothing should pop up in the middle of a drag.
      if (e.pointerType !== "mouse" || e.buttons) return;
      const el = anchorOf(e);
      if (el) show(el, Date.now() - hiddenAt < WARM_MS ? 0 : HOVER_DELAY_MS);
      else hide();
    };
    const onFocusIn = (e: FocusEvent) => {
      const el = anchorOf(e);
      if (el?.matches(":focus-visible")) show(el, 0);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") hide();
    };

    const root = document.documentElement;
    document.addEventListener("pointerover", onPointerOver);
    document.addEventListener("pointerdown", hide);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", hide);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("scroll", hide, true);
    root.addEventListener("pointerleave", hide);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointerdown", hide);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("scroll", hide, true);
      root.removeEventListener("pointerleave", hide);
    };
  }, []);

  // Above the element and centred on it; below when there is no room above,
  // and never past the sides of the window.
  useLayoutEffect(() => {
    const el = bubble.current;
    if (!el || !tip) return;
    const { rect } = tip;
    const width = el.offsetWidth;
    const height = el.offsetHeight;
    const left = Math.max(MARGIN, Math.min(rect.left + rect.width / 2 - width / 2, window.innerWidth - width - MARGIN));
    const above = rect.top - height - GAP;
    el.style.left = `${left}px`;
    el.style.top = `${above >= MARGIN ? above : rect.bottom + GAP}px`;
    el.style.visibility = "visible";
  }, [tip]);

  if (!tip) return null;
  return (
    <div
      ref={bubble}
      role="tooltip"
      style={{ left: 0, top: 0, visibility: "hidden" }}
      className="pointer-events-none fixed z-50 w-max max-w-64 rounded-md bg-neutral-900 px-2 py-1 text-center text-xs text-white shadow-md dark:bg-neutral-100 dark:text-neutral-900"
    >
      {tip.text}
    </div>
  );
}
