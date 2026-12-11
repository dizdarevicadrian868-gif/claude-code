"use client";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { OCCASIONS, forOccasion, type Occasion } from "@/lib/quiz/finders";
import { MiniPerfume } from "@/components/cards/MiniPerfume";
import type { SlimPerfume } from "@/lib/perfumes/slim";

export function OccasionMode({ perfumes }: { perfumes: SlimPerfume[] }) {
  const [occ, setOcc] = useState<Occasion>("date");
  const list = useMemo(() => forOccasion(occ, perfumes, 6), [occ, perfumes]);

  return (
    <section className="pt-8">
      <p className="eyebrow">Occasion mode</p>
      <h1 className="display mt-3 text-[2.3rem]">The right scent, <span className="italic text-gold-grad">right now</span></h1>
      <div className="mt-6 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Occasion">
        {(Object.keys(OCCASIONS) as Occasion[]).map((k) => (
          <button
            key={k}
            role="radio"
            aria-checked={occ === k}
            onClick={() => setOcc(k)}
            className={`rounded-full border py-2 text-xs ${occ === k ? "border-gold bg-gold/10 text-gold" : "border-white/10 text-mist"}`}
          >
            {OCCASIONS[k].label}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={occ} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
          <p className="mt-5 text-sm text-mist">{OCCASIONS[occ].blurb}</p>
          <div className="mt-4 space-y-2">
            {list.map((p, i) => (
              <MiniPerfume key={p.slug} perfume={p} index={i + 1} />
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
