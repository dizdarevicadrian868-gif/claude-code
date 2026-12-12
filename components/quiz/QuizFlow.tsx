"use client";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { QUESTIONS, scoreAnswers } from "@/lib/quiz/questions";
import { decodeScores, encodeScores, type Scores } from "@/lib/quiz/families";
import { getMatches, saveQuizResult, type Match } from "@/app/(tabs)/quiz/actions";
import { DnaFlower } from "./DnaFlower";
import { DnaResult } from "./DnaResult";
import { ShareCard } from "./ShareCard";

const STORE_KEY = "sc.quiz";
type Stored = { answers: number[]; done?: string };

export function QuizFlow({ signedIn, cardDesign = null }: { signedIn: boolean; username?: string; cardDesign?: string | null }) {
  const [answers, setAnswers] = useState<number[]>([]);
  const [step, setStep] = useState(-1); // -1 intro, 0..n-1 questions, n result
  const [result, setResult] = useState<Scores | null>(null);
  const [saved, setSaved] = useState<boolean | null>(null);
  const [, startTransition] = useTransition();
  const n = QUESTIONS.length;

  // Resume an unfinished quiz, or show the last result.
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY) ?? "null") as Stored | null;
      if (s?.done) {
        const d = decodeScores(s.done);
        if (d) { setResult(d); setStep(n); }
      } else if (s?.answers?.length) {
        setAnswers(s.answers);
      }
    } catch {}
  }, [n]);

  const [matches, setMatches] = useState<Match[] | null>(null);
  useEffect(() => {
    if (!result) return setMatches(null);
    let alive = true;
    getMatches(encodeScores(result)).then((m) => alive && setMatches(m)).catch(() => alive && setMatches([]));
    return () => {
      alive = false;
    };
  }, [result]);

  function choose(i: number) {
    const next = [...answers.slice(0, step), i];
    setAnswers(next);
    if (step + 1 < n) {
      setStep(step + 1);
      localStorage.setItem(STORE_KEY, JSON.stringify({ answers: next }));
      return;
    }
    const scores = scoreAnswers(next);
    const enc = encodeScores(scores);
    setResult(scores);
    setStep(n);
    localStorage.setItem(STORE_KEY, JSON.stringify({ answers: next, done: enc }));
    if (signedIn) {
      startTransition(async () => setSaved((await saveQuizResult(enc)).saved));
    }
  }

  function restart() {
    localStorage.removeItem(STORE_KEY);
    setAnswers([]);
    setResult(null);
    setSaved(null);
    setStep(0);
  }

  if (step === -1) {
    const resuming = answers.length > 0 && answers.length < n;
    return (
      <section className="pt-10 text-center">
        <p className="eyebrow">Scent DNA</p>
        <h1 className="display mt-4 text-[2.6rem]">
          Discover your <span className="italic text-gold-grad">signature</span>
        </h1>
        <p className="mx-auto mt-4 max-w-[30ch] text-sm leading-relaxed text-mist">
          {n} quick questions about moments, moods and textures. No perfume knowledge needed.
        </p>
        <div className="mx-auto mt-10 opacity-80">
          <DnaFlower scores={scoreAnswers([0, 1, 2, 3, 0, 1, 2, 3, 0, 3])} size={200} />
        </div>
        <button onClick={() => setStep(resuming ? answers.length : 0)} className="mt-10 w-full rounded-full bg-gold py-3.5 text-sm font-medium text-ink">
          {resuming ? `Continue (question ${answers.length + 1} of ${n})` : "Begin"}
        </button>
        {resuming && (
          <button onClick={restart} className="mt-3 text-xs text-mist underline decoration-gold/40">
            Start over
          </button>
        )}
      </section>
    );
  }

  if (step < n) {
    const q = QUESTIONS[step];
    return (
      <section className="pt-8">
        <div className="flex items-center justify-between text-[11px] text-mist">
          <button onClick={() => setStep(step - 1)} className="py-2 pr-4" aria-label="Previous question">
            ← Back
          </button>
          <span>
            {step + 1} / {n}
          </span>
        </div>
        <div className="mt-2 h-px bg-white/8" aria-hidden>
          <motion.div className="h-px bg-gold" animate={{ width: `${((step + 1) / n) * 100}%` }} transition={{ duration: 0.5 }} />
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={q.id}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <h2 className="display mt-10 text-[2.2rem] leading-tight">{q.prompt}</h2>
            <ul className="mt-8 space-y-3" role="list">
              {q.options.map((o, i) => {
                const picked = answers[step] === i;
                return (
                  <li key={o.label}>
                    <button
                      onClick={() => choose(i)}
                      className={`glass w-full rounded-2xl px-5 py-4 text-left transition-colors duration-300 active:scale-[0.99] ${picked ? "border-gold/60" : ""}`}
                    >
                      <span className="text-[15px]">{o.label}</span>
                      {o.hint && <span className="ml-2 text-xs text-smoke">{o.hint}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        </AnimatePresence>
      </section>
    );
  }

  if (!result) return null;
  return (
    <>
      <DnaResult result={result} matches={matches} onRetake={restart} />
      <div className="text-center">
      <ShareCard encoded={encodeScores(result)} best={matches?.[0] ?? null} design={cardDesign} />

      <p className="mt-6 text-xs text-mist">
        {signedIn
          ? saved === false
            ? "Couldn't save your result. It is still stored on this device."
            : "Saved to your profile."
          : (
            <>
              <Link href="/profile" className="text-gold underline decoration-gold/40">Sign in</Link> to save this to your profile.
            </>
          )}
      </p>
      <button onClick={restart} className="mt-6 w-full rounded-full border border-gold/40 py-3 text-sm text-gold">
        Retake the quiz
      </button>
      </div>
    </>
  );
}
