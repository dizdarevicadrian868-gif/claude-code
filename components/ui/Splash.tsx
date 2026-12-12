"use client";
import { useEffect, useState } from "react";
import { Crown } from "./Wordmark";

/** Session flag; read by the inline script in the root layout before first paint. */
export const SPLASH_KEY = "sc-splash";

/**
 * Runs in <head> before the body paints. If this session has already seen the splash,
 * mark <html> so CSS hides it immediately; otherwise set the flag so it shows only once.
 */
export const SPLASH_SCRIPT = `try{if(sessionStorage.getItem("${SPLASH_KEY}")){document.documentElement.setAttribute("data-splash","seen")}else{sessionStorage.setItem("${SPLASH_KEY}","1")}}catch(e){}`;

/**
 * Decorative launch splash. It is in the server HTML so it covers the first paint, and the
 * animation is pure CSS, so it never waits for (or delays) the app loading underneath.
 * Tapping skips it; once it has faded it is removed from the DOM.
 */
export function Splash() {
  const [gone, setGone] = useState(false);
  const [skipping, setSkipping] = useState(false);

  useEffect(() => {
    if (document.documentElement.getAttribute("data-splash") === "seen") {
      setGone(true);
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Fallback in case animationend never fires (e.g. a background tab).
    const t = window.setTimeout(() => setGone(true), reduce ? 700 : 1900);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!skipping) return;
    const t = window.setTimeout(() => setGone(true), 220);
    return () => window.clearTimeout(t);
  }, [skipping]);

  if (gone) return null;

  return (
    <div
      id="sc-splash"
      aria-hidden="true"
      className={skipping ? "sc-splash-skip" : undefined}
      onClick={() => setSkipping(true)}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setGone(true);
      }}
    >
      <div className="sc-splash-logo">
        <span className="text-gold">
          <Crown size={44} />
        </span>
        <p className="sc-splash-word">
          <span className="sc-splash-scent">Scent</span> <span className="sc-splash-crown">Crown</span>
        </p>
        <span className="sc-splash-line" />
      </div>
    </div>
  );
}
