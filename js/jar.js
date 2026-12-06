// The drawn jar (used when a product has no jar photo). Shared by the site and the dashboard.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const HEAT_PATH = 'M12 22c-4.4 0-7.5-3-7.5-7.1 0-3.2 1.9-5.4 3.7-7.4.4 2 1.4 3.2 2.6 3.8-.6-3.9 1.1-7.6 4.4-10.3.1 3.9 2.3 5.6 3.8 8.1.9 1.6 1.4 3.3 1.4 5.5C20.4 19 16.7 22 12 22z';
// the label colours a product can pick in the dashboard (Products > Jar colour)
export const JAR_PALETTES = {
  red: { label: '#e21f05', text: '#ffffff', spice: '#9e1c0a', fleck: '#f39a3a' },
  orange: { label: '#f79f1a', text: '#21201e', spice: '#c2481a', fleck: '#f7d36a' },
  black: { label: '#21201e', text: '#ffffff', spice: '#c98636', fleck: '#6e3510' },
  yellow: { label: '#ffc81f', text: '#21201e', spice: '#d9731a', fleck: '#fff1b8' },
  green: { label: '#2f7a3b', text: '#ffffff', spice: '#6b6a1f', fleck: '#cfe07a' },
  cream: { label: '#f4e7cf', text: '#21201e', spice: '#b4561c', fleck: '#7a2f10' },
};
const OLD_JAR = { 'blaze-flakes': 'red', 'fries-fire': 'orange', 'crispy-dragon': 'black' };
export const jarColors = (p) => JAR_PALETTES[p.jar] || JAR_PALETTES[OLD_JAR[p.id]] || JAR_PALETTES.red;
let jarUid = 0;
export function jarSvg(p, cls = '') {
  if (p.pack) return `<img class="jar ${cls}" src="${esc(p.pack)}" alt="${esc(p.name)} pack" loading="lazy">`;
  // the owner can switch the drawn jar off for a product (Jar: No jar); then nothing shows
  if (p.jar === 'none') return '';
  const c = jarColors(p);
  const id = `jar${++jarUid}`;
  let s = [...p.id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 233280, 7);
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const flecks = Array.from({ length: 80 }, () => {
    const x = 32 + rnd() * 136, y = 94 + rnd() * 190, r = 1.3 + rnd() * 2.8;
    return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${r.toFixed(1)}" ry="${(r * 0.55).toFixed(1)}" transform="rotate(${Math.round(rnd() * 180)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }).join('');
  const words = esc(p.name.toUpperCase()).split(' ');
  const name = words.length > 1
    ? `<text x="100" y="193" font-size="19">${words[0]}</text><text x="100" y="213" font-size="19">${words.slice(1).join(' ')}</text>`
    : `<text x="100" y="204" font-size="21">${words[0]}</text>`;
  const flames = [1, 2, 3, 4, 5].map((i) => `<path transform="translate(${61 + (i - 1) * 16} 221) scale(.62)" d="${HEAT_PATH}" opacity="${i <= (p.heat || 0) ? 1 : 0.3}"/>`).join('');
  const ribs = Array.from({ length: 13 }, (_, i) => `M${48 + i * 8.6} 24v34`).join('');
  return `<svg class="jar ${cls}" viewBox="0 0 200 300" role="img" aria-label="${esc(p.name)} jar">
    <defs>
      <clipPath id="${id}c"><rect x="30" y="72" width="140" height="212" rx="26"/></clipPath>
      <linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".1" stop-color="#fff" stop-opacity=".5"/><stop offset=".2" stop-color="#fff" stop-opacity="0"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
    </defs>
    <ellipse cx="100" cy="290" rx="80" ry="8" fill="#000" opacity=".25"/>
    <g clip-path="url(#${id}c)">
      <rect x="30" y="72" width="140" height="212" fill="${c.spice}"/>
      <g fill="${c.fleck}" opacity=".85">${flecks}</g>
      <rect x="30" y="72" width="140" height="20" fill="#fff" opacity=".22"/>
      <rect x="30" y="120" width="140" height="128" fill="${c.label}"/>
      <rect x="30" y="120" width="140" height="5" fill="#000" opacity=".12"/>
      <rect x="72" y="129" width="56" height="45" rx="10" fill="#fff"/>
      <image href="/assets/dragon-mark.svg" x="76" y="132" width="48" height="39"/>
      <g fill="${c.text}" text-anchor="middle" font-family="Bricolage Grotesque, system-ui, sans-serif" font-weight="800" letter-spacing=".5">${name}</g>
      <g fill="${c.text}">${flames}</g>
      <rect x="30" y="72" width="140" height="212" fill="url(#${id}g)"/>
    </g>
    <rect x="30" y="72" width="140" height="212" rx="26" fill="none" stroke="#21201e" stroke-width="3"/>
    <rect x="44" y="60" width="112" height="16" rx="5" fill="#3b3734" stroke="#21201e" stroke-width="3"/>
    <rect x="37" y="14" width="126" height="50" rx="12" fill="#21201e"/>
    <path d="${ribs}" stroke="#3d3936" stroke-width="3"/>
    <rect x="45" y="18" width="110" height="5" rx="2.5" fill="#fff" opacity=".18"/>
    ${p.weight ? `<text x="100" y="46" text-anchor="middle" font-family="Bricolage Grotesque, system-ui, sans-serif" font-weight="700" font-size="12" fill="#fff" opacity=".75" letter-spacing="1">NET ${p.weight} G</text>` : ''}
  </svg>`;
}
