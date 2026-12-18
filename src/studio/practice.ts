import { settings } from "../art/compose.ts";
import { typography, type Mood } from "../art/recipes.ts";
import type { Card } from "../art/catalog.ts";

// Hand-authored variants of the UI mark. This is a typesetting exercise,
// independent of both the character drawings and the user's library.
function mark(face: string, accent: string, tilt: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 240 240">
    <defs>
      <linearGradient id="ink" x1="0" x2=".3" y1="0" y2="1">
        <stop stop-color="#72ceff"/><stop offset="1" stop-color="#5577fa"/>
      </linearGradient>
      <linearGradient id="fin" x2=".6" y2="1"><stop stop-color="#485de0"/><stop offset="1" stop-color="#7ecfff"/></linearGradient>
    </defs>
    <g stroke="#1a326b" stroke-linejoin="round" stroke-linecap="round" stroke-width="6" transform="rotate(${tilt} 120 125)">
      <path d="M146 119Q187 79 214 89Q221 113 206 132Q217 151 206 170Q177 170 147 142Z" fill="url(#fin)"/>
      <path d="M195 118L182 126M181 140L192 147" stroke="#3258be" stroke-width="4"/>
      <path d="M83 72Q95 35 134 40Q129 54 132 79Z" fill="url(#fin)"/>
      <path d="M21 129C24 86 66 59 112 62C161 64 185 104 177 144C171 179 129 194 82 188C42 183 17 165 21 129Z" fill="url(#ink)"/>
      <path d="M29 150C55 132 116 140 162 162Q138 196 74 184Q37 176 29 150Z" fill="#e8f9ff" stroke="none"/>
      <path d="M65 84q12-7 24-7" stroke="white" stroke-width="8"/>
      <circle cx="52" cy="94" r="4" fill="white" stroke="none"/>
      <path d="M137 120C157 113 164 127 160 143Q150 151 134 135" fill="#89dbff"/>
      <ellipse cx="43" cy="139" rx="12" ry="6" fill="#ff9faa" stroke="none"/>
      <ellipse cx="112" cy="138" rx="12" ry="6" fill="#ff9faa" stroke="none"/>
      ${face}
    </g>
    <g stroke="#1a326b" stroke-linejoin="round" stroke-linecap="round" stroke-width="4.5">${accent}</g>
  </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

const samples: [Mood, string, string, string, string, number][] = [
  [
    "salute",
    "收到啦！",
    "眨着眼吐泡泡的工房图标",
    '<path d="m48 113 12 7-12 5M98 113v7" stroke-width="8"/><path d="M68 138q12 15 19-3" fill="none"/>',
    '<circle cx="39" cy="65" r="11" fill="#b6f3ff"/><circle cx="60" cy="36" r="6" fill="#d7faff"/>',
    -7,
  ],
  [
    "cheer",
    "好耶！",
    "笑得跳起来的工房图标",
    '<path d="M43 120q9-14 17 0m34 0q7-14 16 0" fill="none"/><path d="M62 135q13 33 28 0Z" fill="#ff8395"/>',
    '<path d="M54 23q1 18 19 22-15 4-19 21-4-17-20-21 17-4 20-22ZM207 40q1 10 13 13-11 3-13 13-2-9-13-13 12-2 13-13" fill="#ffdc69"/>',
    13,
  ],
  [
    "rage",
    "哼！",
    "鼓起脸颊的工房图标",
    '<path d="m40 109 22 9m30 0 22-9M60 123v3m37-3v3M71 143q7-10 14-1" fill="none"/>',
    '<path d="M30 36q14 10 22-6M29 57q12-11 20 2m14-18q-9 4 0 12" fill="none" stroke="#e44854" stroke-width="7"/>',
    -3,
  ],
  [
    "sleep",
    "再睡会",
    "闭眼打瞌睡的工房图标",
    '<path d="M44 122q10 10 21-1m22 1q9 9 22-1" fill="none"/><circle cx="77" cy="144" r="6" fill="#5967c0"/>',
    '<path d="M188 21q-15 32 20 32c-20 21-50 3-43-16q5-12 23-16Z" fill="#ffdc69"/><circle cx="23" cy="102" r="12" fill="#cfffff"/>',
    -12,
  ],
];

export const lessons: Card[] = samples.map(([mood, title, alt, face, accent, tilt]) => {
  const image = mark(face, accent, tilt);
  return {
    id: "exercise-" + mood,
    title,
    alt,
    kind: "editable",
    source: "independent",
    mood,
    tags: ["排字练习"],
    design: settings({ caption: title, ...typography(mood), clean: false }),
    rights: "工房图标排字练习 · MIT",
    preview: image,
    image,
    sourceWidth: 800,
    sourceHeight: 800,
  };
});
