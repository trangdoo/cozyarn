export function computeRecallAtK(
  retrievedIds: string[],
  relevantIds: string[],
  k: number,
): number {
  if (relevantIds.length === 0) return 1;
  const topK = new Set(retrievedIds.slice(0, k));
  let hits = 0;
  for (const rel of relevantIds) {
    if (topK.has(rel)) hits++;
  }
  return hits / relevantIds.length;
}

export function computeMrrAtK(
  retrievedIds: string[],
  relevantIds: string[],
  k: number,
): number {
  const relSet = new Set(relevantIds);
  const topK = retrievedIds.slice(0, k);
  for (let i = 0; i < topK.length; i++) {
    if (relSet.has(topK[i])) {
      return 1 / (i + 1);
    }
  }
  return 0;
}
