import { useId } from "react";

/** The Gold coin: a gold disc with a small crown. Decorative; the amount next to it is the text. */
export function GoldCoin({ size = 14, className = "" }: { size?: number; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" className={`shrink-0 ${className}`} aria-hidden>
      <defs>
        <radialGradient id={`c${id}`} cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#FBEBC0" />
          <stop offset=".55" stopColor="#D8B46E" />
          <stop offset="1" stopColor="#8F7442" />
        </radialGradient>
      </defs>
      <circle cx="10" cy="10" r="9.2" fill={`url(#c${id})`} stroke="#6E5631" strokeWidth=".8" />
      <circle cx="10" cy="10" r="7" fill="none" stroke="#FFF3D0" strokeOpacity=".45" strokeWidth=".6" />
      <path d="M5.6 12.6 5 7.4l2.6 2.2L10 5.6l2.4 4 2.6-2.2-.6 5.2z" fill="#5C4520" />
      <rect x="5.6" y="13.1" width="8.8" height="1.3" rx=".5" fill="#5C4520" />
    </svg>
  );
}

/** A price or balance: coin + number. */
export function GoldAmount({ value, size = 13, className = "" }: { value: number; size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 tabular-nums ${className}`}>
      <GoldCoin size={size} />
      <span>
        {value.toLocaleString("en-US")}
        <span className="sr-only"> Gold</span>
      </span>
    </span>
  );
}
