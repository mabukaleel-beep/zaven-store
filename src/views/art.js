// Silver product drawings used for categories and for products that have no photo yet.
const defs = `<defs>
<linearGradient id="l" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#d9dcdf"/><stop offset="1" stop-color="#a4a9ae"/></linearGradient>
<linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9bdc1"/><stop offset="1" stop-color="#7c8186"/></linearGradient>
<linearGradient id="d" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#4b4e52"/><stop offset="1" stop-color="#141516"/></linearGradient>
<linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34373a"/><stop offset=".48" stop-color="#1b1c1e"/><stop offset=".5" stop-color="#26282a"/><stop offset="1" stop-color="#0c0c0d"/></linearGradient>
<radialGradient id="g"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
</defs>`;
const shadow = (w = 80, y = 204) => `<ellipse cx="120" cy="${y}" rx="${w}" ry="9" fill="url(#g)"/>`;
const keyRows = () => {
  let s = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 11; c++) {
    if (r === 3 && c > 2 && c < 8) continue;
    s += `<rect x="${31 + c * 16.4}" y="${91 + r * 16}" width="14" height="13" rx="2.5" fill="url(#${(r === 1 && c === 2) || (r === 2 && c > 0 && c < 4) ? 'd' : 'l'})"/>`;
  }
  return `${s}<rect x="80.2" y="139" width="79.6" height="13" rx="2.5" fill="url(#l)"/>`;
};
const cups = `<rect x="38" y="112" width="34" height="66" rx="16" fill="url(#d)"/><rect x="168" y="112" width="34" height="66" rx="16" fill="url(#d)"/>
<rect x="30" y="118" width="22" height="54" rx="11" fill="url(#l)"/><rect x="188" y="118" width="22" height="54" rx="11" fill="url(#l)"/>`;
const band = `<path d="M46 122C40 20 200 20 194 122" fill="none" stroke="url(#m)" stroke-width="15" stroke-linecap="round"/><path d="M60 74C84 34 156 34 180 74" fill="none" stroke="#2b2d30" stroke-width="7" stroke-linecap="round"/>`;

const ART = {
  controller: `${shadow(82, 196)}<path d="M74 70h92c26 0 38 22 45 56 7 36 5 62-14 62-17 0-25-34-42-34H85c-17 0-25 34-42 34-19 0-21-26-14-62 7-34 19-56 45-56z" fill="url(#l)"/>
<rect x="92" y="78" width="56" height="30" rx="7" fill="url(#d)"/><circle cx="92" cy="132" r="17" fill="url(#m)"/><circle cx="92" cy="130" r="12.5" fill="url(#d)"/><circle cx="148" cy="132" r="17" fill="url(#m)"/><circle cx="148" cy="130" r="12.5" fill="url(#d)"/>
<path d="M57 91h9v9h9v9h-9v9h-9v-9h-9v-9h9z" fill="url(#d)"/><g fill="url(#d)"><circle cx="179" cy="92" r="5.5"/><circle cx="179" cy="116" r="5.5"/><circle cx="167" cy="104" r="5.5"/><circle cx="191" cy="104" r="5.5"/></g>`,
  console: `${shadow(86)}<rect x="34" y="112" width="172" height="26" rx="8" fill="url(#l)"/><rect x="40" y="134" width="160" height="30" rx="6" fill="url(#d)"/><rect x="34" y="160" width="172" height="28" rx="8" fill="url(#l)"/><rect x="58" y="146" width="64" height="4" rx="2" fill="#8b9095"/><circle cx="182" cy="148" r="4.500" fill="#e8eaec"/><path d="M48 188h20v8H48zM172 188h20v8h-20z" fill="url(#d)"/>`,
  headset: `${shadow(70)}${band}${cups}<path d="M52 170c4 26 26 30 48 28" fill="none" stroke="url(#d)" stroke-width="5" stroke-linecap="round"/><rect x="94" y="191" width="28" height="13" rx="6.500" fill="url(#d)"/>`,
  headphones: `${shadow(76)}${band}${cups}`,
  keyboard: `${shadow(100, 176)}<rect x="22" y="80" width="196" height="84" rx="9" fill="url(#d)"/>${keyRows()}`,
  mouse: `${shadow(48, 208)}<path d="M120 34c36 0 50 26 50 60v44c0 36-18 64-50 64s-50-28-50-64V94c0-34 14-60 50-60z" fill="url(#l)"/><path d="M120 34v72M71 106h98" stroke="#8b9095" stroke-width="2" fill="none"/><rect x="112" y="56" width="16" height="34" rx="8" fill="url(#d)"/><rect x="117" y="63" width="6" height="14" rx="3" fill="#c9cccf"/><path d="M70 118c5 4 6 26 1 34" stroke="#55595d" stroke-width="5" stroke-linecap="round" fill="none"/>`,
  mousepad: `${shadow(100, 188)}<path d="M52 74h156a8 8 0 0 1 8 9l-12 88a10 10 0 0 1-10 9H32a8 8 0 0 1-8-9l18-88a10 10 0 0 1 10-9z" fill="url(#s)"/><path d="M53 80h154l-13 94H31z" fill="none" stroke="#7c8186" stroke-width="1.500"/><path d="M158 92c14 0 20 10 18 24l-2 14c-2 14-10 24-22 24s-18-10-16-24l2-14c2-14 8-24 20-24z" fill="url(#l)"/>`,
  phone: `${shadow(50, 212)}<rect x="72" y="28" width="96" height="180" rx="17" fill="url(#l)"/><rect x="78" y="34" width="84" height="168" rx="12" fill="url(#s)"/><rect x="107" y="41" width="26" height="7" rx="3.500" fill="#000"/><rect x="104" y="192" width="32" height="3" rx="1.500" fill="#8b9095"/>`,
  charger: `${shadow(50, 206)}<rect x="104" y="30" width="8" height="34" rx="3" fill="url(#m)"/><rect x="128" y="30" width="8" height="34" rx="3" fill="url(#m)"/><rect x="70" y="58" width="100" height="112" rx="20" fill="url(#l)"/><path d="M125 84l-22 34h16l-5 26 23-35h-16z" fill="url(#d)"/><rect x="104" y="156" width="32" height="7" rx="3.500" fill="#1b1c1e"/><path d="M120 170v34" stroke="url(#d)" stroke-width="6"/><path d="M114 168h12v18h-12z" fill="url(#d)"/>`,
  cable: `${shadow(76, 200)}<g fill="none"><circle cx="120" cy="120" r="58" stroke="#141516" stroke-width="9"/><circle cx="120" cy="120" r="47" stroke="#4b4e52" stroke-width="9"/><path d="M65 136C50 160 44 168 44 176M176 134c12 20 20 30 20 42" stroke="#141516" stroke-width="9"/></g><rect x="106" y="58" width="28" height="24" rx="5" fill="url(#l)"/><rect x="33" y="172" width="22" height="26" rx="5" fill="url(#l)"/><rect x="37" y="196" width="14" height="12" rx="2" fill="url(#m)"/><rect x="185" y="172" width="22" height="26" rx="5" fill="url(#l)"/><rect x="188" y="196" width="16" height="10" rx="4" fill="url(#m)"/>`,
  earbuds: `${shadow(70, 206)}<rect x="52" y="108" width="136" height="92" rx="34" fill="url(#l)"/><path d="M52 142h136" stroke="#8b9095" stroke-width="2"/><circle cx="120" cy="160" r="4" fill="#1b1c1e"/><g fill="url(#d)"><path d="M86 40a18 18 0 0 1 18 18c0 9-5 14-10 17v32H80V74c-8-3-12-9-12-16a18 18 0 0 1 18-18z"/><path d="M154 40a18 18 0 0 0-18 18c0 9 5 14 10 17v32h14V74c8-3 12-9 12-16a18 18 0 0 0-18-18z"/></g><circle cx="84" cy="57" r="7" fill="#b9bdc1"/><circle cx="156" cy="57" r="7" fill="#b9bdc1"/>`,
  speaker: `${shadow(60, 210)}<rect x="66" y="32" width="108" height="174" rx="20" fill="url(#d)"/><circle cx="120" cy="82" r="23" fill="url(#m)"/><circle cx="120" cy="82" r="13" fill="url(#s)"/><circle cx="120" cy="150" r="40" fill="url(#l)"/><circle cx="120" cy="150" r="31" fill="url(#s)"/><circle cx="120" cy="150" r="13" fill="url(#m)"/>`,
  laptop: `${shadow(104, 188)}<rect x="48" y="48" width="144" height="102" rx="9" fill="url(#l)"/><rect x="55" y="55" width="130" height="86" rx="4" fill="url(#s)"/><path d="M32 150h176l12 20a7 7 0 0 1-6 10H26a7 7 0 0 1-6-10z" fill="url(#l)"/><path d="M54 156h132l5 9H49z" fill="url(#d)"/><rect x="98" y="169" width="44" height="6" rx="2" fill="#a4a9ae"/>`,
  watch: `${shadow(44, 218)}<path d="M92 70l6-46h44l6 46zM92 164l6 50h44l6-50z" fill="url(#d)"/><rect x="72" y="62" width="96" height="110" rx="27" fill="url(#l)"/><rect x="80" y="70" width="80" height="94" rx="20" fill="url(#s)"/><rect x="168" y="102" width="7" height="24" rx="3" fill="url(#m)"/><path d="M120 92v26l17 12" stroke="#e8eaec" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  powerbank: `${shadow(56, 208)}<rect x="70" y="36" width="100" height="168" rx="18" fill="url(#l)"/><rect x="70" y="36" width="100" height="44" rx="18" fill="url(#d)"/><rect x="70" y="60" width="100" height="22" fill="url(#d)"/><rect x="90" y="52" width="24" height="10" rx="2" fill="#e8eaec"/><rect x="126" y="53" width="22" height="8" rx="4" fill="#e8eaec"/><g fill="#1b1c1e"><circle cx="102" cy="180" r="3"/><circle cx="114" cy="180" r="3"/><circle cx="126" cy="180" r="3"/></g><circle cx="138" cy="180" r="3" fill="#a4a9ae"/>`,
  tv: `${shadow(80, 200)}<rect x="22" y="54" width="196" height="118" rx="7" fill="url(#l)"/><rect x="27" y="59" width="186" height="106" rx="3" fill="url(#s)"/><path d="M70 172l-9 24h9l10-24zM170 172l9 24h-9l-10-24z" fill="url(#m)"/>`,
  device: `${shadow(86, 192)}<path d="M64 128V58M176 128V58" stroke="url(#d)" stroke-width="9" stroke-linecap="round"/><path d="M64 128V58M176 128V58" stroke="#2b2d30" stroke-width="9" stroke-linecap="round"/><rect x="34" y="124" width="172" height="56" rx="13" fill="url(#l)"/><rect x="34" y="150" width="172" height="30" rx="13" fill="url(#d)"/><g fill="#e8eaec"><circle cx="58" cy="165" r="3.500"/><circle cx="72" cy="165" r="3.500"/><circle cx="86" cy="165" r="3.500"/></g><path d="M100 104a28 28 0 0 1 40 0M108 114a17 17 0 0 1 24 0" stroke="#7c8186" stroke-width="5" stroke-linecap="round" fill="none"/>`,
  box: `${shadow(78, 206)}<path d="M120 46l78 32v84l-78 40-78-40V78z" fill="url(#l)"/><path d="M120 112l78-34v84l-78 40z" fill="url(#m)"/><path d="M120 112L42 78v84l78 40z" fill="url(#l)"/><path d="M76 63l80 33v30l-14 7v-31L62 69z" fill="url(#d)"/>`,
};
export const ART_KEYS = Object.keys(ART);

export function artSvg(key, { size = 240, plate = false } = {}) {
  const body = ART[key] ?? ART.box;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="${size}" height="${size}">${defs}${plate ? '<rect width="240" height="240" fill="#f1f2f3"/>' : ''}${body}</svg>`;
}
