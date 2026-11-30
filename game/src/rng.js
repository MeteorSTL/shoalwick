export function normalizeSeed(seed) {
  if (typeof seed === 'number' || /^-?\d+$/.test(seed)) return Number(seed) >>> 0;
  let hash = 2166136261;
  for (const character of String(seed)) {
    hash = Math.imul(hash ^ character.codePointAt(0), 16777619);
  }
  return hash >>> 0;
}

export function createRng(seed, stream = 'world') {
  let cursor = normalizeSeed(`${normalizeSeed(seed)}:${stream}`);
  return () => {
    // Keep the same seeded sequence after the starter module is removed.
    cursor = (cursor + 0x6d2b79f5) | 0;
    const scramble = Math.imul(cursor ^ (cursor >>> 15), cursor | 1);
    const mix = scramble ^ (scramble + Math.imul(scramble ^ (scramble >>> 7), scramble | 61));
    return ((mix ^ (mix >>> 14)) >>> 0) / 0x100000000;
  };
}
