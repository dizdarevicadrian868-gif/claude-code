import { emptyScores, normalize, type Axis, type Scores } from "./families";

export type Option = { label: string; hint?: string; weights: Partial<Record<Axis, number>> };
export type Question = { id: string; prompt: string; options: Option[] };

export const QUESTIONS: Question[] = [
  {
    id: "moment",
    prompt: "Pick a perfect moment.",
    options: [
      { label: "A sunrise walk by the sea", weights: { aquatic: 2, fresh: 1 } },
      { label: "A garden just after rain", weights: { green: 2, floral: 1 } },
      { label: "A fireplace and a good book", weights: { amber: 2, woody: 1 } },
      { label: "A bakery at dawn", weights: { sweet: 2, amber: 1 } },
    ],
  },
  {
    id: "drink",
    prompt: "What are you drinking?",
    options: [
      { label: "Ice-cold lemonade", weights: { citrus: 2, fresh: 1 } },
      { label: "Fresh mint tea", weights: { green: 2, fresh: 1 } },
      { label: "A rich espresso", weights: { sweet: 1, woody: 2 } },
      { label: "Spiced chai", weights: { spicy: 2, amber: 1 } },
    ],
  },
  {
    id: "fabric",
    prompt: "Choose a fabric.",
    options: [
      { label: "Crisp white cotton", weights: { fresh: 2, aquatic: 1 } },
      { label: "Flowing silk", weights: { floral: 2, fruity: 1 } },
      { label: "Soft cashmere", weights: { sweet: 2, amber: 1 } },
      { label: "Worn leather", weights: { woody: 2, spicy: 1 } },
    ],
  },
  {
    id: "season",
    prompt: "Your favorite season?",
    options: [
      { label: "Spring", weights: { floral: 2, green: 1 } },
      { label: "Summer", weights: { citrus: 2, aquatic: 1 } },
      { label: "Autumn", weights: { spicy: 2, woody: 1 } },
      { label: "Winter", weights: { amber: 2, sweet: 1 } },
    ],
  },
  {
    id: "dessert",
    prompt: "Pick a dessert.",
    options: [
      { label: "Lemon sorbet", weights: { citrus: 2, fresh: 1 } },
      { label: "Crème brûlée", weights: { sweet: 2, amber: 1 } },
      { label: "A bowl of berries", weights: { fruity: 2, floral: 1 } },
      { label: "Poached pear with cinnamon", weights: { spicy: 2, fruity: 1 } },
    ],
  },
  {
    id: "place",
    prompt: "Where would you escape to?",
    options: [
      { label: "A Mediterranean coast", weights: { aquatic: 2, citrus: 1 } },
      { label: "A rose garden", weights: { floral: 2, fresh: 1 } },
      { label: "A cabin in the forest", weights: { woody: 2, green: 1 } },
      { label: "A busy spice market", weights: { spicy: 2, amber: 1 } },
    ],
  },
  {
    id: "intensity",
    prompt: "How should a scent behave?",
    options: [
      { label: "A whisper", hint: "only close up", weights: { fresh: 2, citrus: 1 } },
      { label: "A warm second skin", weights: { sweet: 1, floral: 2 } },
      { label: "A noticeable trail", weights: { woody: 2, spicy: 1 } },
      { label: "A statement", hint: "people turn around", weights: { amber: 2, spicy: 1 } },
    ],
  },
  {
    id: "color",
    prompt: "Choose a color.",
    options: [
      { label: "Pale sky blue", weights: { aquatic: 2, fresh: 1 } },
      { label: "Blush pink", weights: { floral: 1, fruity: 2 } },
      { label: "Deep forest green", weights: { green: 1, woody: 2 } },
      { label: "Burnished amber", weights: { amber: 2, sweet: 1 } },
    ],
  },
  {
    id: "mood",
    prompt: "How do you want to feel?",
    options: [
      { label: "Energized", weights: { citrus: 2, fresh: 1 } },
      { label: "Romantic", weights: { floral: 2, sweet: 1 } },
      { label: "Confident", weights: { woody: 2, spicy: 1 } },
      { label: "Mysterious", weights: { amber: 2, woody: 1 } },
    ],
  },
  {
    id: "weather",
    prompt: "Pick the weather.",
    options: [
      { label: "Sunny with a breeze", weights: { aquatic: 1, citrus: 2 } },
      { label: "Soft spring rain", weights: { green: 2, floral: 1 } },
      { label: "Crisp frosty morning", weights: { woody: 1, fresh: 2 } },
      { label: "A warm summer night", weights: { fruity: 1, sweet: 1, amber: 1 } },
    ],
  },
];

/** answers[i] = chosen option index for QUESTIONS[i] (or -1 for skipped). */
export function scoreAnswers(answers: number[]): Scores {
  const s = emptyScores();
  answers.forEach((choice, i) => {
    const opt = QUESTIONS[i]?.options[choice];
    if (opt) for (const [a, w] of Object.entries(opt.weights)) s[a as Axis] += w!;
  });
  return normalize(s);
}
