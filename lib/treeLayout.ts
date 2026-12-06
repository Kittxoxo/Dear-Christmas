/**
 * Fixed geometry for every Christmas tree (SVG viewBox 0 0 400 520).
 * Ornament slots are a FIXED sequence, so ornament #1 always hangs in the same
 * place no matter how many letters arrive later. The order spreads ornaments
 * evenly (farthest-point sampling), so a tree with 3 letters still looks balanced.
 */

export const TIERS = [
  { top: 60, bottom: 180, hw: 74 },
  { top: 108, bottom: 262, hw: 112 },
  { top: 170, bottom: 350, hw: 146 },
  { top: 240, bottom: 444, hw: 178 },
] as const;

export const CENTER_X = 200;

/** Half-width of the tree's foliage at height y. */
export function halfWidthAt(y: number): number {
  let w = 0;
  for (const t of TIERS) {
    if (y >= t.top && y <= t.bottom + 6) {
      const k = Math.min(1, (y - t.top) / (t.bottom - t.top));
      w = Math.max(w, t.hw * (0.25 + 0.75 * k));
    }
  }
  return w;
}

export interface Slot {
  x: number;
  y: number;
}

function buildSlots(): Slot[] {
  const candidates: Slot[] = [];
  let row = 0;
  for (let y = 128; y <= 418; y += 25, row++) {
    const hw = halfWidthAt(y) - 22;
    if (hw < 8) continue;
    const offset = row % 2 === 0 ? 0 : 15;
    for (let x = CENTER_X - hw + offset; x <= CENTER_X + hw; x += 30) {
      candidates.push({ x: Math.round(x * 10) / 10, y });
    }
  }
  // Farthest-point ordering, starting from the heart of the tree.
  const ordered: Slot[] = [];
  const remaining = candidates.slice();
  let startIdx = 0;
  let best = Infinity;
  remaining.forEach((p, i) => {
    const d = (p.x - CENTER_X) ** 2 + (p.y - 300) ** 2;
    if (d < best) {
      best = d;
      startIdx = i;
    }
  });
  ordered.push(remaining.splice(startIdx, 1)[0]);
  const minDist = remaining.map((p) => (p.x - ordered[0].x) ** 2 + (p.y - ordered[0].y) ** 2);
  while (remaining.length) {
    let bi = 0;
    for (let i = 1; i < remaining.length; i++) if (minDist[i] > minDist[bi]) bi = i;
    const chosen = remaining.splice(bi, 1)[0];
    minDist.splice(bi, 1);
    ordered.push(chosen);
    for (let i = 0; i < remaining.length; i++) {
      const d = (remaining[i].x - chosen.x) ** 2 + (remaining[i].y - chosen.y) ** 2;
      if (d < minDist[i]) minDist[i] = d;
    }
  }
  return ordered;
}

export const SLOTS: Slot[] = buildSlots();

/** Position of the n-th ornament (0-based). Past capacity, ornaments nestle between existing ones. */
export function slotFor(index: number): Slot {
  if (index < SLOTS.length) return SLOTS[index];
  const base = SLOTS[index % SLOTS.length];
  const ring = Math.floor(index / SLOTS.length);
  const angle = (index * 137.5 * Math.PI) / 180;
  const r = 9 + ring * 3;
  const x = base.x + Math.cos(angle) * r;
  const y = base.y + Math.sin(angle) * r * 0.6;
  const hw = halfWidthAt(y) - 14;
  return { x: Math.max(CENTER_X - hw, Math.min(CENTER_X + hw, x)), y };
}

export function ornamentScale(count: number): number {
  if (count <= 24) return 1;
  if (count <= 48) return 0.86;
  if (count <= 90) return 0.74;
  return 0.64;
}

export function garlandCount(count: number): number {
  if (count === 0) return 0;
  return Math.min(4, 1 + Math.floor(count / 5));
}

export function giftCount(count: number): number {
  if (count < 6) return 0;
  if (count < 12) return 2;
  if (count < 20) return 4;
  return 6;
}
