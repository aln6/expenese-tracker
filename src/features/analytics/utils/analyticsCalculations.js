import { roundToPaise } from '@/utils/currency';

export function getCategoryBreakdown(monthExpenses) {
  const map = new Map();
  let total = 0;

  for (const exp of monthExpenses) {
    const raw = Number(exp?.amount);
    const amt = Number.isFinite(raw) ? raw : 0;
    total += amt;
    const cat = exp?.category || 'Other';
    const prev = map.get(cat) || { category: cat, total: 0, count: 0 };
    prev.total += amt;
    prev.count += 1;
    map.set(cat, prev);
  }

  return Array.from(map.values())
    .sort((a, b) => b.total - a.total)
    .map((item) => ({
      ...item,
      total: roundToPaise(item.total),
      percentage: total > 0 ? Math.round((item.total / total) * 100) : 0,
    }));
}

export function getBubbleDiameter(itemTotal, maxTotal, categoryCount) {
  if (categoryCount === 1) return 156;
  const maxDiameter = categoryCount >= 5 ? 132 : 148;
  const minDiameter = categoryCount >= 5 ? 82 : 92;
  const safeMax = maxTotal > 0 ? maxTotal : 1;
  const ratio = Math.max(0, Math.min(1, itemTotal / safeMax));
  return Math.round(minDiameter + Math.sqrt(ratio) * (maxDiameter - minDiameter));
}
