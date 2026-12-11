"use client";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";

/**
 * The Scent Crown chest (artwork supplied by the project owner).
 * Idle: a slow float and breathing gold glow. Still when the user prefers reduced motion.
 */
export function ChestArt({ size = 120, glow = true, priority = false }: { size?: number; glow?: boolean; priority?: boolean }) {
  const reduce = useReducedMotion();
  const src = size > 240 ? "/chest/chest-720.webp" : "/chest/chest-320.webp";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size * 0.93 }}>
      {glow && (
        <motion.div
          aria-hidden
          className="absolute inset-[-18%] rounded-full"
          style={{ background: "radial-gradient(closest-side, rgba(201,169,110,0.45), rgba(201,169,110,0) 70%)" }}
          animate={reduce ? undefined : { opacity: [0.55, 1, 0.55], scale: [0.95, 1.04, 0.95] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      <motion.div
        className="relative h-full w-full"
        animate={reduce ? undefined : { y: [0, -4, 0] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
      >
        <Image src={src} alt="Treasure chest" fill sizes={`${size}px`} priority={priority} className="object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.6)]" />
      </motion.div>
    </div>
  );
}
