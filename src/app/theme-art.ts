/** Illustrations of the seasonal themes: contents of an SVG with a 100x100 grid */

const repeat = (count: number, draw: (angle: number, index: number) => string): string =>
  Array.from({ length: count }, (_, i) => draw((360 / count) * i, i)).join('');

const at = (x: number, y: number, scale: number, shapes: string, angle = 0): string =>
  `<g transform="translate(${x} ${y}) scale(${scale}) rotate(${angle})">${shapes}</g>`;

// ─── Spring: cherry branch ───────────────────────────────────────

const blossom =
  repeat(
    5,
    a =>
      `<g transform="rotate(${a})"><path d="M0 -3C-15 -9 -14 -25 -5 -28L0 -24L5 -28C14 -25 15 -9 0 -3Z" fill="#f7b3cb"/>` +
      `<path d="M0 -3C-6 -8 -6 -14 0 -18C6 -14 6 -8 0 -3Z" fill="#e67ea6"/></g>`
  ) +
  repeat(
    10,
    a =>
      `<g transform="rotate(${a + 18})"><path d="M0 0V-11" stroke="#fff0f5" stroke-width="1.2"/><circle cy="-12" r="1.8" fill="#ffd565"/></g>`
  ) +
  '<circle r="4" fill="#c9507f"/>';
const springLeaf =
  '<path d="M0 0C4 -12 16 -16 26 -12C22 0 10 6 0 0Z" fill="#7fb866"/><path d="M0 0L22 -11" stroke="#5a9147" stroke-width="1.5"/>';
const spring =
  '<path d="M4 96C22 84 30 70 46 60C62 50 74 40 92 12" fill="none" stroke="#7a5344" stroke-width="5" stroke-linecap="round"/>' +
  '<path d="M30 77C44 80 56 82 72 78" fill="none" stroke="#7a5344" stroke-width="3.5" stroke-linecap="round"/>' +
  at(62, 47, 0.9, springLeaf, 40) +
  at(20, 86, 0.8, springLeaf, -80) +
  at(38, 42, 1.12, blossom, -10) +
  at(76, 74, 0.72, blossom, 24) +
  at(86, 20, 0.45, blossom, 50);

// ─── Summer: sun behind a cloud ──────────────────────────────────

const cloud = (colour: string) =>
  `<path d="M14 34A13 13 0 0 1 15 8A18 18 0 0 1 48 4A15 15 0 0 1 60 34Z" fill="${colour}"/>`;
const summer =
  at(
    47,
    45,
    1,
    repeat(8, a => `<path d="M-7 -27L0 -44L7 -27Z" fill="#ffb52e" transform="rotate(${a})"/>`) +
      repeat(
        8,
        a => `<path d="M-5 -27L0 -36L5 -27Z" fill="#ffd257" transform="rotate(${a + 22.5})"/>`
      ) +
      '<circle r="26" fill="#ffc93c"/><path d="M-18.4 18.4A26 26 0 0 0 26 0A30 30 0 0 1 -18.4 18.4Z" fill="#f59f1f"/><circle cx="-4" cy="-4" r="17" fill="#ffe07a"/>'
  ) +
  at(34, 60, 0.95, cloud('#c9d6da')) +
  at(32, 57, 0.95, cloud('#ffffff'));

// ─── Autumn: leaves and an acorn ─────────────────────────────────

const autumnLeaf = (light: string, dark: string, vein: string) =>
  `<path d="M0 30C-10 26 -22 14 -20 0L-15 1L-17 -14L-10 -11C-9 -20 -4 -28 0 -34V30Z" fill="${light}"/>` +
  `<path d="M0 30C10 26 22 14 20 0L15 1L17 -14L10 -11C9 -20 4 -28 0 -34V30Z" fill="${dark}"/>` +
  `<path d="M0 42V-26M0 18L-12 8M0 18L12 8M0 4L-11 -6M0 4L11 -6M0 -10L-6 -16M0 -10L6 -16" fill="none" stroke="${vein}" stroke-width="2" stroke-linecap="round"/>`;
const autumn =
  at(66, 38, 0.98, autumnLeaf('#d9502f', '#b53a22', '#7e2415'), 34) +
  at(34, 46, 1.12, autumnLeaf('#f2a53c', '#dd8427', '#9a5413'), -24) +
  at(
    72,
    78,
    1,
    '<path d="M-11 -4C-11 10 -4 15 0 19C4 15 11 10 11 -4Z" fill="#c98a48"/><path d="M2 -4H11C11 10 4 15 0 19C5 11 5 4 2 -4Z" fill="#a66a30"/>' +
      '<path d="M-14 -3C-14 -13 14 -13 14 -3Z" fill="#74492b"/><path d="M0 -10V-17" stroke="#74492b" stroke-width="3.5" stroke-linecap="round"/><path d="M-8 -6L-4 -9M-2 -5L2 -9M5 -5L8 -8" stroke="#9a6a45" stroke-width="1.5"/>',
    -18
  );

// ─── Winter: snow crystal ────────────────────────────────────────

const crystal =
  repeat(
    6,
    a =>
      `<g transform="rotate(${a})" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M0 0V-40M-9 -39L0 -30L9 -39M-12 -28L0 -17L12 -28" stroke="#8cc4e6" stroke-width="5"/>` +
      `<path d="M0 0V-40M-9 -39L0 -30L9 -39M-12 -28L0 -17L12 -28" stroke="#e8f6ff" stroke-width="2"/><circle cy="-44" r="2.6" fill="#e8f6ff"/></g>`
  ) +
  `<path d="M0 -13L11.3 -6.5V6.5L0 13L-11.3 6.5V-6.5Z" fill="#5fa6d3" stroke="#e8f6ff" stroke-width="2"/>` +
  repeat(6, a => `<path d="M0 -2L3 -7L0 -11L-3 -7Z" fill="#e8f6ff" transform="rotate(${a})"/>`);
const winter =
  at(46, 52, 0.98, crystal, 8) +
  at(88, 14, 0.24, crystal) +
  at(90, 88, 0.18, crystal, 20) +
  '<circle cx="10" cy="10" r="2.5" fill="#e8f6ff"/><circle cx="8" cy="92" r="2" fill="#8cc4e6"/>';

// ─── Carnival: feathered mask ────────────────────────────────────

const feather = (colour: string, dark: string) =>
  `<path d="M0 0C-10 -12 -9 -32 0 -42C9 -32 10 -12 0 0Z" fill="${colour}"/><path d="M0 0V-36M0 -10L-5 -16M0 -10L5 -16M0 -20L-5 -26M0 -20L5 -26" stroke="${dark}" stroke-width="1.5" fill="none"/>`;
const carnival =
  at(28, 48, 0.95, feather('#4fc3b5', '#2b8a7e'), -38) +
  at(72, 48, 0.95, feather('#4fc3b5', '#2b8a7e'), 38) +
  at(38, 44, 1, feather('#f2699b', '#b53c69'), -18) +
  at(62, 44, 1, feather('#f2699b', '#b53c69'), 18) +
  at(50, 44, 1, feather('#ffcf4a', '#c98f1c')) +
  '<path d="M5 44C18 36 34 37 50 45C66 37 82 36 95 44C97 64 85 80 70 79C60 78 56 69 50 69C44 69 40 78 30 79C15 80 3 64 5 44Z" fill="#a673e8"/>' +
  '<path d="M50 45C66 37 82 36 95 44C97 64 85 80 70 79C60 78 56 69 50 69Z" fill="#8a55cf"/>' +
  '<path d="M16 58C22 49 36 50 42 60C36 68 22 68 16 58ZM84 58C78 49 64 50 58 60C64 68 78 68 84 58Z" fill="#1c1424" stroke="#ffcf4a" stroke-width="2.5"/>' +
  '<path d="M50 48L54 54L50 60L46 54Z" fill="#ffcf4a"/>' +
  '<path d="M9 50C18 43 32 42 43 47M91 50C82 43 68 42 57 47" fill="none" stroke="#d9bcff" stroke-width="2" stroke-linecap="round" stroke-dasharray="0.1 5"/>' +
  '<path d="M12 88L17 92M84 92L90 87" stroke="#ffcf4a" stroke-width="3" stroke-linecap="round"/><circle cx="36" cy="91" r="2.5" fill="#f2699b"/><circle cx="66" cy="92" r="2.5" fill="#4fc3b5"/><circle cx="8" cy="20" r="2.5" fill="#f2699b"/><circle cx="92" cy="18" r="2.5" fill="#ffcf4a"/>';

// ─── Easter: painted eggs in the grass ───────────────────────────

const egg = 'M0 -32C14 -32 24 -10 24 4A24 24 0 0 1 -24 4C-24 -10 -14 -32 0 -32Z';
const easter =
  '<defs><clipPath id="e"><path d="' +
  egg +
  '"/></clipPath></defs>' +
  at(
    68,
    56,
    0.86,
    `<g clip-path="url(#e)"><path d="${egg}" fill="#f7a8bf"/><path d="M-30 -10H30V-3H-30ZM-30 9H30V16H-30Z" fill="#fff3d6"/><path d="M8 -34C30 -10 24 20 0 30H30V-34Z" fill="#a83e66" opacity="0.3"/></g>`,
    16
  ) +
  at(
    38,
    50,
    1.12,
    `<g clip-path="url(#e)"><path d="${egg}" fill="#ffd65c"/><path d="M-30 -16L-20 -8L-10 -16L0 -8L10 -16L20 -8L30 -16V-6L20 2L10 -6L0 2L-10 -6L-20 2L-30 -6Z" fill="#4fae9c"/>` +
      '<path d="M-30 9H30V20H-30Z" fill="#ef7f5a"/><g fill="#fff3d6"><circle cx="-16" cy="14.5" r="2.6"/><circle cx="-5" cy="14.5" r="2.6"/><circle cx="6" cy="14.5" r="2.6"/><circle cx="17" cy="14.5" r="2.6"/><circle cx="-4" cy="-23" r="2"/><circle cx="5" cy="-22" r="2"/></g>' +
      '<path d="M8 -34C30 -10 24 20 0 30H30V-34Z" fill="#8a5200" opacity="0.25"/></g>',
    -8
  ) +
  '<path d="M2 96C4 84 2 78 0 72C8 76 11 82 13 88C14 78 14 72 12 66C20 72 23 80 24 88C27 82 28 78 28 73C34 78 36 83 37 89C40 80 41 76 40 70C47 76 49 82 50 89C53 82 55 78 55 73C61 78 62 84 63 89C66 80 67 74 66 67C73 74 75 81 76 88C79 82 81 77 81 71C87 78 88 84 88 89C91 84 94 79 99 75C97 82 97 90 98 96Z" fill="#7fb03f"/>' +
  '<path d="M2 97C8 88 8 84 7 81C14 86 17 90 19 93C21 88 22 85 21 81C28 86 30 90 31 93C36 88 37 85 37 82C43 87 44 91 45 94C49 88 50 85 50 81C57 87 58 91 59 94C63 89 64 86 64 82C71 87 72 91 73 94C77 89 78 86 78 82C84 87 86 91 87 94C91 90 93 87 95 84C96 89 97 93 98 97Z" fill="#5a8a2b"/>';

// ─── Halloween: carved pumpkin and bat ───────────────────────────

const halloween =
  '<ellipse cx="50" cy="61" rx="44" ry="32" fill="#c95a14"/><ellipse cx="25" cy="61" rx="20" ry="30" fill="#ee7d22"/><ellipse cx="75" cy="61" rx="20" ry="30" fill="#dd6a19"/><ellipse cx="38" cy="61" rx="19" ry="33" fill="#f98f34"/><ellipse cx="62" cy="61" rx="19" ry="33" fill="#ee7d22"/><ellipse cx="50" cy="61" rx="15" ry="34" fill="#ff9d47"/>' +
  '<path d="M46 31C47 22 44 17 39 13L48 9C53 14 55 22 55 31C52 34 49 34 46 31Z" fill="#5f8a3a"/><path d="M51 32C53 24 51 15 46 10L48 9C53 14 55 22 55 31Z" fill="#426527"/>' +
  '<path d="M55 28C62 18 74 20 78 25C72 32 62 33 55 28Z" fill="#6d9c43"/>' +
  '<g fill="#5b2106"><path d="M23 56L34 42L42 57Z"/><path d="M77 56L66 42L58 57Z"/><path d="M46 65L50 58L54 65Z"/><path d="M18 67C28 71 34 71 38 70L41 75L46 71H54L59 75L62 70C66 71 72 71 82 67C78 81 65 88 50 88C35 88 22 81 18 67Z"/></g>' +
  '<g fill="#ffd257"><path d="M27 55L34 46L39 55.5Z"/><path d="M73 55L66 46L61 55.5Z"/><path d="M24 71C30 73 34 74 37 73L41 79L47 74H53L59 79L63 73C66 74 70 73 76 71C71 80 61 84 50 84C39 84 29 80 24 71Z"/></g>' +
  at(
    18,
    17,
    1,
    '<path d="M0 6C-2 2 -5 2 -7 5C-9 1 -13 1 -16 3C-14 -3 -9 -6 -3 -4L-2 -8L0 -6L2 -8L3 -4C9 -6 14 -3 16 3C13 1 9 1 7 5C5 2 2 2 0 6Z" fill="#a78bc4"/>',
    -12
  );

// ─── Day of the Dead: sugar skull with marigolds ─────────────────

const marigold =
  repeat(12, a => `<ellipse cy="-9" rx="3.6" ry="5" fill="#f07f1f" transform="rotate(${a})"/>`) +
  repeat(
    9,
    a => `<ellipse cy="-5.5" rx="3" ry="4.2" fill="#ffa62e" transform="rotate(${a + 15})"/>`
  ) +
  '<circle r="4" fill="#ffd257"/>';
const skullEye =
  repeat(8, a => `<circle cy="-9.5" r="3.7" fill="#f0569b" transform="rotate(${a})"/>`) +
  '<circle r="9.2" fill="#2a1626"/>' +
  repeat(
    6,
    a =>
      `<path d="M0 -1C-2.6 -3 -2 -6.4 0 -7C2 -6.4 2.6 -3 0 -1Z" fill="#35b8ad" transform="rotate(${a})"/>`
  ) +
  '<circle r="1.8" fill="#ffd257"/>';
const skull =
  at(16, 38, 0.85, springLeaf, 200) +
  at(84, 38, 0.85, springLeaf, 5) +
  '<path d="M50 14C24 14 12 32 13 51C14 62 19 67 26 71L28 87C29 94 36 97 50 97C64 97 71 94 72 87L74 71C81 67 86 62 87 51C88 32 76 14 50 14Z" fill="#fbf3e6"/>' +
  '<path d="M66 17C80 22 88 36 87 51C86 62 81 67 74 71L72 87C71 94 64 97 50 97C60 95 64 91 65 84L67 68C76 62 79 54 79 45C79 33 74 23 66 17Z" fill="#dccbb8"/>' +
  at(33, 53, 1, skullEye) +
  at(67, 53, 1, skullEye) +
  '<path d="M50 74C44 70 43 65 46.5 63.5C48.5 63 50 65 50 66C50 65 51.5 63 53.5 63.5C57 65 56 70 50 74Z" fill="#2a1626"/>' +
  '<path d="M31 82Q50 88 69 82" fill="none" stroke="#2a1626" stroke-width="2" stroke-linecap="round"/><path d="M38 79V88M44 80.5V90M50 81V90.5M56 80.5V90M62 79V88" stroke="#2a1626" stroke-width="1.7" stroke-linecap="round"/>' +
  '<path d="M50 47C46 43 46 38 50 34C54 38 54 43 50 47Z" fill="#35b8ad"/><circle cx="43" cy="37" r="1.8" fill="#f0569b"/><circle cx="57" cy="37" r="1.8" fill="#f0569b"/>' +
  '<path d="M20 68C25 68 27 72 24 74M80 68C75 68 73 72 76 74" fill="none" stroke="#a65cd6" stroke-width="2.2" stroke-linecap="round"/><circle cx="34" cy="73" r="1.9" fill="#35b8ad"/><circle cx="66" cy="73" r="1.9" fill="#35b8ad"/>' +
  at(26, 22, 0.92, marigold) +
  at(74, 22, 0.92, marigold) +
  at(50, 16, 1.2, marigold);
// Leaves and flowers reach over the edge of the grid
const muertos = at(5.5, 5, 0.89, skull);

// ─── Saint Martin: paper lantern ─────────────────────────────────

const star = 'M0 -8L2.3 -2.7L8 -2.4L3.6 1.3L5 7L0 3.9L-5 7L-3.6 1.3L-8 -2.4L-2.3 -2.7Z';
const martin =
  '<defs><radialGradient id="g"><stop offset="0" stop-color="#ffc14d" stop-opacity="0.55"/><stop offset="1" stop-color="#ffc14d" stop-opacity="0"/></radialGradient></defs>' +
  '<circle cx="46" cy="60" r="46" fill="url(#g)"/>' +
  '<path d="M96 30L46 8" stroke="#9a6a45" stroke-width="4.5" stroke-linecap="round"/><path d="M46 9V20M46 18L30 32M46 18L62 32" fill="none" stroke="#e8d5b5" stroke-width="1.8"/>' +
  '<circle cx="46" cy="58" r="30" fill="#f08a2c"/><ellipse cx="46" cy="58" rx="22" ry="30" fill="#ffab3d"/><ellipse cx="46" cy="58" rx="12" ry="30" fill="#ffd36b"/>' +
  '<path d="M17 50H75M17 66H75" stroke="#c9621a" stroke-width="1.3" opacity="0.7"/>' +
  at(46, 58, 1.35, `<path d="${star}" fill="#d13f2e"/>`) +
  at(25.5, 58, 0.75, `<path d="${star}" fill="#d13f2e"/>`) +
  at(66.5, 58, 0.75, `<path d="${star}" fill="#d13f2e"/>`) +
  '<rect x="30" y="27" width="32" height="6" rx="2" fill="#8c2f39"/><rect x="30" y="84" width="32" height="6" rx="2" fill="#8c2f39"/>' +
  '<path d="M37 90V97M46 90V99M55 90V97" stroke="#ffd36b" stroke-width="2.5" stroke-linecap="round"/>';

// ─── Christmas: decorated tree ───────────────────────────────────

const tier = (y: number, w: number, h: number) =>
  `<path d="M50 ${y}L${50 - w} ${y + h}Q${50 - w * 0.66} ${y + h + 6} ${50 - w * 0.33} ${y + h}Q50 ${y + h + 7} ${50 + w * 0.33} ${y + h}Q${50 + w * 0.66} ${y + h + 6} ${50 + w} ${y + h}Z" fill="#3c9a62"/>` +
  `<path d="M50 ${y}L${50 + w} ${y + h}Q${50 + w * 0.66} ${y + h + 6} ${50 + w * 0.33} ${y + h}Q${50 + w * 0.15} ${y + h + 4} 50 ${y + h + 3}Z" fill="#287848"/>`;
const bauble = (x: number, y: number, colour: string) =>
  `<circle cx="${x}" cy="${y}" r="4.2" fill="${colour}"/><circle cx="${x - 1.3}" cy="${y - 1.4}" r="1.2" fill="#ffffff" opacity="0.8"/>`;
const christmas =
  '<path d="M43 84H57V97H43Z" fill="#7a5038"/><path d="M50 84H57V97H50Z" fill="#5e3b28"/>' +
  tier(46, 38, 38) +
  tier(28, 30, 32) +
  tier(12, 21, 26) +
  '<path d="M34 37Q50 46 64 33M27 59Q50 70 73 53M20 80Q52 90 80 74" fill="none" stroke="#ffd257" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="0.1 5"/>' +
  bauble(46, 32, '#ff6b62') +
  bauble(57, 45, '#ffd257') +
  bauble(37, 52, '#ff6b62') +
  bauble(66, 66, '#ff6b62') +
  bauble(47, 74, '#ffd257') +
  bauble(30, 73, '#ff6b62') +
  bauble(58, 82, '#ff6b62') +
  at(
    50,
    12,
    1.35,
    `<path d="${star}" fill="#ffd257"/><path d="M0 -8L2.3 -2.7L8 -2.4L3.6 1.3L5 7L0 3.9Z" fill="#f0ab2e"/>`
  );

// ─── New Year: fireworks ─────────────────────────────────────────

const burst = (light: string, dark: string) =>
  repeat(
    12,
    (a, i) =>
      `<g transform="rotate(${a})"><path d="M0 -9V${i % 2 ? -22 : -30}" stroke="${i % 2 ? dark : light}" stroke-width="3" stroke-linecap="round"/><circle cy="${i % 2 ? -28 : -37}" r="2.3" fill="${i % 2 ? light : dark}"/></g>`
  ) + `<circle r="4" fill="#ffffff"/>`;
const newyear =
  '<path d="M40 92C39 78 38 68 38 50M78 96C77 88 76 84 75 74" fill="none" stroke="#ecd08a" stroke-width="2" stroke-linecap="round" stroke-dasharray="0.1 5"/>' +
  at(38, 40, 0.98, burst('#ffe08a', '#e8a93c')) +
  at(76, 66, 0.55, burst('#ff9fb8', '#e5577f')) +
  at(82, 18, 0.4, burst('#a9e4f2', '#4fb0cc')) +
  at(12, 86, 0.8, `<path d="${star}" fill="#ffe08a"/>`);

export const THEME_ART = {
  spring,
  summer,
  autumn,
  winter,
  carnival,
  easter,
  halloween,
  muertos,
  martin,
  christmas,
  newyear,
};
