"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import s from "./shop.module.css";

/**
 * A bottom sheet (a centred card on wide screens). Opened only by a tap. Escape, the X or the
 * backdrop closes it; Tab stays inside while it is open, and focus goes back to whatever opened it.
 * Portalled to <body> because the tab template animates with a transform.
 */
export function BottomSheet({ title, onClose, children }: { title: ReactNode; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  // Whatever had focus before the sheet opened (captured once, before any effect moves focus).
  const [opener] = useState(() => (typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null)));
  const restore = useRef<number | undefined>(undefined);

  useEffect(() => {
    // A pending "focus the opener" from a previous effect cleanup (React dev re-runs effects) is cancelled.
    window.clearTimeout(restore.current);
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      restore.current = window.setTimeout(() => opener?.isConnected && opener.focus(), 0);
    };
  }, [opener]);

  function trap(e: React.KeyboardEvent) {
    if (e.key !== "Tab" || !box.current) return;
    const items = [...box.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center" onKeyDown={trap}>
      <div className={`absolute inset-0 bg-black/70 backdrop-blur-[2px] ${s.backdrop}`} onClick={onClose} aria-hidden />
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative max-h-[calc(100dvh-16px)] w-full max-w-[440px] overflow-y-auto rounded-t-[28px] border border-b-0 border-[#C9A96E]/30 bg-[#0B0B0E] px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3 shadow-[0_-30px_80px_-20px_rgba(0,0,0,0.9)] sm:m-3 sm:rounded-[28px] sm:border-b ${s.sheet}`}
      >
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/15 sm:hidden" aria-hidden />
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="min-w-0 pt-2">
            {title}
          </h2>
          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-mist hover:text-ivory"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
