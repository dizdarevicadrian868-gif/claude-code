export function Crown({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
      <path d="M3 17.5 4.5 7l4.6 4.2L12 4l2.9 7.2L19.5 7 21 17.5z" />
      <path d="M3.5 20h17" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <div className="flex items-center gap-2 text-gold">
      <Crown />
      <span className="display text-xl tracking-[0.04em] text-ivory">
        Scent <span className="italic text-gold-grad">Crown</span>
      </span>
    </div>
  );
}
