const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const latinDigits = (s) => String(s).replace(/[٠-٩]/g, (d) => AR_DIGITS.indexOf(d));

// Makes Arabic spelling variants (أ/ا، ة/ه، ى/ي) and case differences match in search.
export const normalize = (s) =>
  latinDigits(s ?? '').toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640\u0591-\u05C7]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ').trim();

export const slugify = (s) =>
  String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// 05XXXXXXXX for any accepted way of writing a Palestinian or Israeli mobile, else null.
export function normalizePhone(input) {
  const digits = latinDigits(input).replace(/[\s().-]/g, '').replace(/^(\+|00)/, '');
  const m = /^(?:97[02]0?|0)(5\d{8})$/.exec(digits);
  return m ? `0${m[1]}` : null;
}

export const shekels = (agorot) => {
  const n = agorot / 100;
  return Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { minimumFractionDigits: 2 });
};
