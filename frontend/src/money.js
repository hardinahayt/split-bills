// The backend works in paise and people read rupees. This file converts between the two.
// en-IN gives the Indian comma style: ₹1,00,000.00
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export function formatRupees(paise) {
  return rupees.format(paise / 100);
}

// "99.5" -> 9950. Returns null if the text is not an amount. Works on the text
// itself, because decimals go wrong in JavaScript: 1.15 * 100 = 114.99999999999999.
export function parseRupees(text) {
  const match = text.replaceAll(',', '').trim().match(/^(\d{1,9})(?:\.(\d{1,2}))?$/);
  if (!match) return null;
  // padEnd turns "5" into "50", because 99.5 means 50 paise and not 5.
  const [, whole, decimals = ''] = match;
  return Number(whole) * 100 + Number(decimals.padEnd(2, '0'));
}

// Shown while typing. The backend decides who gets the extra paisa.
export function describeShare(amount, people) {
  const share = Math.floor(amount / people);
  if (amount % people === 0) return `${formatRupees(share)} each`;
  return `${formatRupees(share)} or ${formatRupees(share + 1)} each`;
}
