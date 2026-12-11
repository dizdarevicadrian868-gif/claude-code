"use client";
import { motion } from "framer-motion";
import { flowerPetals } from "@/lib/quiz/flower";
import { AXIS_LABEL, topAxes, type Scores } from "@/lib/quiz/families";

export function DnaFlower({ scores, size = 260 }: { scores: Scores; size?: number }) {
  const petals = flowerPetals(scores, size);
  const top = topAxes(scores, 3).map((a) => AXIS_LABEL[a]).join(", ");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={`Scent DNA. Strongest: ${top}`}>
      <circle cx={size / 2} cy={size / 2} r={size * 0.46} fill="none" stroke="rgba(201,169,110,0.18)" />
      <circle cx={size / 2} cy={size / 2} r={size * 0.27} fill="none" stroke="rgba(201,169,110,0.10)" />
      {petals.map((p, i) => (
        <motion.path
          key={p.axis}
          d={p.d}
          fill={p.color}
          fillOpacity={0.55}
          stroke={p.color}
          strokeOpacity={0.9}
          strokeWidth={0.8}
          style={{ transformOrigin: "50% 50%", mixBlendMode: "screen" }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15 + i * 0.06, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      ))}
      <circle cx={size / 2} cy={size / 2} r={3} fill="#C9A96E" />
    </svg>
  );
}
