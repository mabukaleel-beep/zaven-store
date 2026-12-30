// Small DOM helper. Text is always set as text, never as HTML.
const usable = (list) => list.flat(Infinity).filter((c) => c != null && c !== false && c !== true);
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (v === true) el.setAttribute(k, '');
    else if (v != null && v !== false) el.setAttribute(k, v);
  }
  el.append(...usable(children));
  return el;
}
export const fill = (el, ...children) => el.replaceChildren(...usable(children));
