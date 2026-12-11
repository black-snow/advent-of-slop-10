import type { AnimalId } from './types.js';

// One dark outline colour for the whole zoo, so the faces sit together.
const O = '#3a2e39';

const wrap = (inner: string): string =>
  `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${inner}</svg>`;

// A pair of shiny chibi eyes.
const eyes = (lx: number, rx: number, y: number, r = 4): string =>
  `<circle cx="${lx}" cy="${y}" r="${r}" fill="${O}"/><circle cx="${rx}" cy="${y}" r="${r}" fill="${O}"/>` +
  `<circle cx="${lx + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.32}" fill="#ffffff"/>` +
  `<circle cx="${rx + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.32}" fill="#ffffff"/>`;

// Two pink cheek dots.
const blush = (y = 62): string =>
  `<ellipse cx="27" cy="${y}" rx="5.5" ry="3.5" fill="#ff8fb0" opacity="0.5"/>` +
  `<ellipse cx="73" cy="${y}" rx="5.5" ry="3.5" fill="#ff8fb0" opacity="0.5"/>`;

export const ANIMAL_SVG: Readonly<Record<AnimalId, string>> = {
  pig: wrap(`
    <path d="M24 30 L30 10 L44 22 Z" fill="#f9a8c9" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M76 30 L70 10 L56 22 Z" fill="#f9a8c9" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="50" cy="55" r="33" fill="#f9a8c9" stroke="${O}" stroke-width="3"/>
    ${blush(58)}
    <ellipse cx="50" cy="63" rx="15" ry="11" fill="#f27ba8" stroke="${O}" stroke-width="3"/>
    <ellipse cx="44" cy="63" rx="2.5" ry="4" fill="${O}"/>
    <ellipse cx="56" cy="63" rx="2.5" ry="4" fill="${O}"/>
    ${eyes(37, 63, 45)}
  `),

  chicken: wrap(`
    <path d="M38 26 Q40 12 47 20 Q50 8 55 18 Q62 12 62 26 Z" fill="#ff5a5a" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="50" cy="55" r="32" fill="#fff3d6" stroke="${O}" stroke-width="3"/>
    <path d="M42 56 L58 56 L50 69 Z" fill="#ff8a3d" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="50" cy="74" rx="5" ry="6" fill="#ff5a5a" stroke="${O}" stroke-width="2.5"/>
    ${eyes(38, 62, 46)}
    ${blush(58)}
  `),

  rat: wrap(`
    <circle cx="28" cy="26" r="13" fill="#c9c2d4" stroke="${O}" stroke-width="3"/>
    <circle cx="72" cy="26" r="13" fill="#c9c2d4" stroke="${O}" stroke-width="3"/>
    <circle cx="28" cy="26" r="7" fill="#f2a3c2"/>
    <circle cx="72" cy="26" r="7" fill="#f2a3c2"/>
    <circle cx="50" cy="56" r="30" fill="#c9c2d4" stroke="${O}" stroke-width="3"/>
    <ellipse cx="50" cy="66" rx="10" ry="8" fill="#e8e4ee" stroke="${O}" stroke-width="2.5"/>
    <circle cx="50" cy="63" r="3" fill="#f27ba8"/>
    <path d="M20 62 L36 64 M20 70 L36 68 M80 62 L64 64 M80 70 L64 68" stroke="${O}" stroke-width="2" stroke-linecap="round" fill="none"/>
    ${eyes(39, 61, 50, 3.5)}
  `),

  wolf: wrap(`
    <path d="M26 34 L20 10 L42 24 Z" fill="#9aa5b1" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M74 34 L80 10 L58 24 Z" fill="#9aa5b1" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M28 28 L25 16 L37 24 Z" fill="#5b6470"/>
    <path d="M72 28 L75 16 L63 24 Z" fill="#5b6470"/>
    <circle cx="50" cy="55" r="31" fill="#9aa5b1" stroke="${O}" stroke-width="3"/>
    <ellipse cx="50" cy="66" rx="14" ry="11" fill="#c3cad2" stroke="${O}" stroke-width="2.5"/>
    <ellipse cx="50" cy="61" rx="4.5" ry="3.5" fill="${O}"/>
    <path d="M33 45 Q38 41 43 45" stroke="${O}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M57 45 Q62 41 67 45" stroke="${O}" stroke-width="3" fill="none" stroke-linecap="round"/>
  `),

  cow: wrap(`
    <path d="M30 22 Q24 10 34 12 Q38 14 36 22 Z" fill="#e8d9b0" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M70 22 Q76 10 66 12 Q62 14 64 22 Z" fill="#e8d9b0" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="22" cy="38" rx="8" ry="5" fill="#fdfdfd" stroke="${O}" stroke-width="2.5" transform="rotate(-20 22 38)"/>
    <ellipse cx="78" cy="38" rx="8" ry="5" fill="#fdfdfd" stroke="${O}" stroke-width="2.5" transform="rotate(20 78 38)"/>
    <circle cx="50" cy="54" r="31" fill="#fdfdfd" stroke="${O}" stroke-width="3"/>
    <path d="M30 34 Q38 30 40 38 Q34 42 30 34 Z" fill="#2f2a33"/>
    <path d="M64 62 Q72 58 72 66 Q64 70 64 62 Z" fill="#2f2a33"/>
    <ellipse cx="50" cy="68" rx="16" ry="11" fill="#f9b8cf" stroke="${O}" stroke-width="3"/>
    <ellipse cx="44" cy="67" rx="2.5" ry="4" fill="${O}"/>
    <ellipse cx="56" cy="67" rx="2.5" ry="4" fill="${O}"/>
    ${eyes(38, 62, 46)}
  `),

  cat: wrap(`
    <path d="M28 32 L22 8 L44 22 Z" fill="#f2b26a" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M72 32 L78 8 L56 22 Z" fill="#f2b26a" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M30 26 L27 14 L40 22 Z" fill="#f8d9b0"/>
    <path d="M70 26 L73 14 L60 22 Z" fill="#f8d9b0"/>
    <circle cx="50" cy="55" r="31" fill="#f2b26a" stroke="${O}" stroke-width="3"/>
    <path d="M44 27 L46 35 M50 25 L50 34 M56 27 L54 35" stroke="#d98e3f" stroke-width="2.5" stroke-linecap="round"/>
    ${eyes(38, 62, 48, 4.5)}
    <path d="M47 60 L53 60 L50 64 Z" fill="#f27ba8" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M50 64 Q50 68 44 68 M50 64 Q50 68 56 68" stroke="${O}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M18 56 L34 58 M18 64 L34 62 M82 56 L66 58 M82 64 L66 62" stroke="${O}" stroke-width="2" stroke-linecap="round"/>
  `),

  duck: wrap(`
    <path d="M46 22 Q44 12 50 16 Q52 8 54 16 Q58 12 54 22 Z" fill="#ffd94a" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="50" cy="50" r="30" fill="#ffd94a" stroke="${O}" stroke-width="3"/>
    <ellipse cx="50" cy="66" rx="18" ry="9" fill="#ff8a3d" stroke="${O}" stroke-width="3"/>
    <path d="M34 66 L66 66" stroke="${O}" stroke-width="2" stroke-linecap="round"/>
    <circle cx="42" cy="62" r="1.5" fill="${O}"/>
    ${eyes(38, 62, 44)}
  `),

  frog: wrap(`
    <circle cx="34" cy="26" r="12" fill="#7ccf6e" stroke="${O}" stroke-width="3"/>
    <circle cx="66" cy="26" r="12" fill="#7ccf6e" stroke="${O}" stroke-width="3"/>
    <circle cx="34" cy="26" r="6" fill="#ffffff"/>
    <circle cx="66" cy="26" r="6" fill="#ffffff"/>
    <circle cx="34" cy="26" r="3" fill="${O}"/>
    <circle cx="66" cy="26" r="3" fill="${O}"/>
    <ellipse cx="50" cy="58" rx="34" ry="28" fill="#7ccf6e" stroke="${O}" stroke-width="3"/>
    <path d="M30 62 Q50 76 70 62" stroke="${O}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="44" cy="52" r="1.8" fill="${O}"/>
    <circle cx="56" cy="52" r="1.8" fill="${O}"/>
    ${blush(64)}
  `),
};