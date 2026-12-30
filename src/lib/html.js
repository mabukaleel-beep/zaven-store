// Tagged template that escapes every interpolated value unless it is already `html` output.
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (v) => String(v).replace(/[&<>"']/g, (c) => MAP[c]);
const render = (v) => {
  if (v == null || v === false || v === true) return '';
  if (v instanceof Safe) return v.s;
  if (Array.isArray(v)) return v.map(render).join('');
  return escape(v);
};
export const raw = (s) => new Safe(s);
export const html = (parts, ...values) =>
  new Safe(parts.reduce((out, part, i) => out + part + (i < values.length ? render(values[i]) : ''), ''));
// JSON that is safe inside a <script> data block.
export const json = (data) => raw(JSON.stringify(data).replace(/</g, '\\u003c'));
