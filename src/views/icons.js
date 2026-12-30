import { raw } from '../lib/html.js';
const P = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.500 4.500"/>',
  cart: '<path d="M3 4h2.500l2.200 11h10.600L20.500 7.500H6.300"/><circle cx="9" cy="19" r="1.300"/><circle cx="17" cy="19" r="1.300"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  down: '<path d="M6 9.500l6 6 6-6"/>',
  grid: '<path d="M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z"/>',
  list: '<path d="M4 5h4v4H4zM4 15h4v4H4zM11.500 7H20M11.500 17H20"/>',
  filter: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  whatsapp: '<path d="M4 20l1.300-4.200A8.200 8.200 0 1 1 8.300 18.700z"/><path d="M9 8.300c-.6 3 3.500 7 6.600 6.500l.5-1.700-2-1-.9 1c-1-.4-2-1.400-2.400-2.400l1-.9-1-2z"/>',
  facebook: '<path d="M14.500 21v-7.500h2.700l.5-3.200h-3.200V8.400c0-1 .4-1.700 1.800-1.700h1.500V4c-3.700-.7-6.300.6-6.300 4v2.300H8.800v3.200h2.700V21z"/>',
  instagram: '<rect x="4" y="4" width="16" height="16" rx="4.500"/><circle cx="12" cy="12" r="3.700"/><path d="M16.700 7.300v.01"/>',
};
export const icon = (name) =>
  raw(`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]}</svg>`);
