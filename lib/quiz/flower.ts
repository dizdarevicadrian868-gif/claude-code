import { AXES, AXIS_COLOR, type Scores } from "./families";

/** Petal geometry for the "scent DNA" flower: one petal per axis, length = score. */
export function flowerPetals(scores: Scores, size: number) {
  const c = size / 2;
  const maxR = size * 0.46;
  const minR = size * 0.08;
  return AXES.map((axis, i) => {
    const angle = (i / AXES.length) * Math.PI * 2 - Math.PI / 2;
    const r = minR + (maxR - minR) * (scores[axis] / 100);
    const spread = (Math.PI / AXES.length) * 0.82;
    const tip = [c + Math.cos(angle) * r, c + Math.sin(angle) * r];
    const l = [c + Math.cos(angle - spread) * r * 0.55, c + Math.sin(angle - spread) * r * 0.55];
    const rr = [c + Math.cos(angle + spread) * r * 0.55, c + Math.sin(angle + spread) * r * 0.55];
    const d = `M${c},${c} Q${l[0].toFixed(1)},${l[1].toFixed(1)} ${tip[0].toFixed(1)},${tip[1].toFixed(1)} Q${rr[0].toFixed(1)},${rr[1].toFixed(1)} ${c},${c}Z`;
    return { axis, d, color: AXIS_COLOR[axis], score: scores[axis] };
  });
}
