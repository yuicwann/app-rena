export const MATERIAL_STEPS = ['m1-s1', 'm1-s2', 'm1-s3', 'm1-s4', 'm1-s5'] as const;

export function getMaterialProgress(completed: readonly string[]) {
  const count = MATERIAL_STEPS.filter((id) => completed.includes(id)).length;
  return {
    count,
    percent: Math.round((count / MATERIAL_STEPS.length) * 100),
    next: MATERIAL_STEPS.find((id) => !completed.includes(id)),
    finished: count === MATERIAL_STEPS.length,
  };
}
