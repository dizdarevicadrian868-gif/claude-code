"use client";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Crown } from "@/components/ui/Wordmark";
import type { PremiumOffer } from "@/config/premium";

const PERKS = ["9 showcase slots instead of 3", "Members' frame of the month and themes", "Patron crown next to your name", "Detailed battle stats"];

/**
 * A button that opens the Premium popup. Opens only when tapped: no timers, no pop-ups on
 * their own. Closes with the X, Escape or a tap on the backdrop; focus stays inside while open
 * and returns to the button afterwards. Checkout itself happens on the Premium page.
 */
export function PremiumPopup({
  offer,
  className,
  children,
  giftCard,
  finePrint,
}: {
  offer: PremiumOffer;
  className?: string;
  children: React.ReactNode;
  /** The server-rendered gift card (shown only while the account can still get the gift). */
  giftCard?: React.ReactNode;
  finePrint: string;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    window.setTimeout(() => trigger.current?.focus(), 0);
  }, []);

  return (
    <>
      <button ref={trigger} type="button" className={className} onClick={() => setOpen(true)} aria-haspopup="dialog">
        {children}
      </button>
      {open &&
        createPortal(
          <Dialog offer={offer} onClose={close} giftCard={offer.giftAvailable ? giftCard : null} finePrint={finePrint} />,
          document.body,
        )}
    </>
  );
}

function Dialog({
  offer,
  onClose,
  giftCard,
  finePrint,
}: {
  offer: PremiumOffer;
  onClose: () => void;
  giftCard: React.ReactNode;
  finePrint: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  function trap(e: React.KeyboardEvent) {
    if (e.key !== "Tab" || !box.current) return;
    const items = [...box.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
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

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center" onKeyDown={trap}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative m-3 max-h-[calc(100dvh-24px)] w-full max-w-[400px] overflow-y-auto rounded-3xl border border-[#C9A96E]/30 bg-[#0B0B0E] px-5 pb-5 pt-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]"
      >
        <button
          ref={closeBtn}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full text-mist hover:text-ivory focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#C9A96E]"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          </svg>
        </button>

        <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-[#C9A96E]">
          <Crown size={11} /> Scent Crown Premium
        </p>
        <h2 id={titleId} className="display mt-2 pr-8 text-[2rem] leading-none text-ivory">
          Wear it <span className="italic text-gold-grad">your way.</span>
        </h2>

        {giftCard && <div className="mt-4">{giftCard}</div>}

        <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-mist">
          {PERKS.map((p) => (
            <li key={p} className="flex gap-1.5">
              <span className="mt-[3px] text-[#C9A96E]" aria-hidden>
                <Crown size={9} />
              </span>
              {p}
            </li>
          ))}
        </ul>

        <p className="mt-4 text-center text-sm text-ivory">
          {offer.yearly} <span className="text-mist">a year</span> <span className="text-smoke">·</span> {offer.monthly}{" "}
          <span className="text-mist">a month</span>
        </p>

        <Link
          href="/premium#join"
          onClick={onClose}
          className="mt-3 block w-full rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold-soft py-3.5 text-center text-sm font-medium tracking-wide text-ink"
        >
          {offer.giftAvailable ? "Go Premium + get your Legendary" : "Go Premium"}
        </Link>
        <p className="mt-2.5 text-center text-[11px] leading-relaxed text-smoke">{finePrint}</p>
      </div>
    </div>
  );
}
