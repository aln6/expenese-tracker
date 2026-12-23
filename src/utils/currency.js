const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

function toSafeFiniteNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

export function formatINR(value) {
  const num = toSafeFiniteNumber(value);
  const absFormatted = inrFormatter.format(Math.round(Math.abs(num)));
  return num < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`;
}

export function formatINRPlain(value) {
  const num = toSafeFiniteNumber(value);
  return inrFormatter.format(Math.round(Math.abs(num)));
}

export function parsePositiveRupeeAmount(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num);
}

export function parseNonNegativeRupeeAmount(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num);
}
