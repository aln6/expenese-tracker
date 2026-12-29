const wholeFormatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const paiseFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const MAX_WHOLE_DIGITS = 9;

/** Rounds to paise, which also clears floating-point dust such as 0.1 + 0.2. */
export function roundToPaise(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function toSafeFiniteNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? roundToPaise(num) : 0;
}

function formatAbsolute(num) {
  const abs = Math.abs(num);
  return Number.isInteger(abs) ? wholeFormatter.format(abs) : paiseFormatter.format(abs);
}

export function formatINR(value) {
  const num = toSafeFiniteNumber(value);
  return num < 0 ? `-₹${formatAbsolute(num)}` : `₹${formatAbsolute(num)}`;
}

export function formatINRPlain(value) {
  return formatAbsolute(toSafeFiniteNumber(value));
}

export function parsePositiveRupeeAmount(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return roundToPaise(num);
}

export function parseNonNegativeRupeeAmount(value) {
  return parsePositiveRupeeAmount(value);
}

/** Cleans typed text into a plain amount such as '1250.5': digits, one point and two decimals. */
export function toAmountText(text) {
  const [whole, ...rest] = text.replace(/[^\d.]/g, '').split('.');
  const cleanWhole = whole.replace(/^0+(?=\d)/, '').slice(0, MAX_WHOLE_DIGITS);
  if (rest.length === 0) return cleanWhole;
  return `${cleanWhole || '0'}.${rest.join('').slice(0, 2)}`;
}

/** Adds Indian commas to text from toAmountText, keeping a point that is still being typed. */
export function formatAmountText(amountText) {
  if (amountText === '') return '';
  const [whole, decimals] = amountText.split('.');
  const grouped = wholeFormatter.format(Number(whole));
  return decimals === undefined ? grouped : `${grouped}.${decimals}`;
}
