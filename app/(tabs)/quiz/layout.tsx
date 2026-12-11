import { QuizNav } from "@/components/quiz/QuizNav";

export default function QuizLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <QuizNav />
      {children}
    </>
  );
}
