import { ORNAMENT_COLORS, type OrnamentColor } from "./ornaments";
import { slotFor } from "./treeLayout";

const FOX = `
<g transform="translate(352 473) scale(1.15)">
  <path d="M10 -2 C 30 0 38 -18 30 -34 C 26 -40 20 -40 18 -36 C 24 -26 22 -14 8 -10 Z" fill="#E8701F"/>
  <path d="M30 -34 C 26 -40 20 -40 18 -36 C 21 -33 24 -32 27 -28 C 29 -30 30 -32 30 -34 Z" fill="#FFFFFF"/>
  <path d="M-14 0 C -18 -14 -12 -30 0 -32 C 12 -30 18 -14 14 0 Z" fill="#EE7A22"/>
  <path d="M-7 0 C -9 -10 -5 -22 0 -24 C 5 -22 9 -10 7 0 Z" fill="#FFF7EC"/>
  <ellipse cx="-6" cy="-0.5" rx="4.2" ry="2.4" fill="#5A3A28"/>
  <ellipse cx="6" cy="-0.5" rx="4.2" ry="2.4" fill="#5A3A28"/>
  <path d="M-11 -30 Q 0 -25 11 -30 L 11 -26 Q 0 -21 -11 -26 Z" fill="#B3282D"/>
  <path d="M4 -26 L 9 -15 L 4 -16 L 2 -25 Z" fill="#8C1C21"/>
  <polygon points="-12,-42 -9,-59 -2,-48" fill="#EE7A22"/>
  <polygon points="12,-42 9,-59 2,-48" fill="#EE7A22"/>
  <polygon points="-10,-45 -8.5,-54 -4.5,-48" fill="#B83A12"/>
  <polygon points="10,-45 8.5,-54 4.5,-48" fill="#B83A12"/>
  <path d="M-13.5 -44 Q -12 -33 0 -27.5 Q 12 -33 13.5 -44 Q 0 -55 -13.5 -44 Z" fill="#F08A2C"/>
  <path d="M-12.5 -40 Q -5 -38.5 0 -33 Q 5 -38.5 12.5 -40 Q 8 -30.5 0 -27.5 Q -8 -30.5 -12.5 -40 Z" fill="#FFFFFF"/>
  <path d="M-7.5 -42 Q -5 -44.5 -2.5 -42" stroke="#2B2420" stroke-width="1.3" fill="none" stroke-linecap="round"/>
  <path d="M2.5 -42 Q 5 -44.5 7.5 -42" stroke="#2B2420" stroke-width="1.3" fill="none" stroke-linecap="round"/>
  <ellipse cx="0" cy="-29.6" rx="1.8" ry="1.3" fill="#2B2420"/>
</g>`;

/** A simplified, static version of the tree (with the fox) for link previews and story images. */
export function treeSvgDataUri(ornaments: { color: OrnamentColor }[]): string {
  const lit = ornaments.length > 0;
  const balls = ornaments
    .slice(0, 80)
    .map((o, i) => {
      const s = slotFor(i);
      const c = ORNAMENT_COLORS[o.color] ?? ORNAMENT_COLORS.gold;
      return `<line x1="${s.x}" y1="${s.y - 22}" x2="${s.x}" y2="${s.y - 11}" stroke="#C9A45C" stroke-width="0.8"/><circle cx="${s.x}" cy="${s.y}" r="12" fill="${c.base}" stroke="${c.dark}" stroke-width="1"/><circle cx="${s.x - 4}" cy="${s.y - 4}" r="3.5" fill="#fff" opacity=".45"/>`;
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 520" width="400" height="520">
    ${lit ? '<circle cx="200" cy="52" r="34" fill="#FFE7B0" opacity=".35"/>' : ""}
    <ellipse cx="200" cy="474" rx="188" ry="22" fill="#fff"/>
    <rect x="184" y="436" width="32" height="38" fill="#6B4226"/>
    <polygon points="200,240 378,450 22,450" fill="#1E4A36"/>
    <polygon points="200,170 346,356 54,356" fill="#2A6147"/>
    <polygon points="200,108 312,268 88,268" fill="#2F6B4F"/>
    <polygon points="200,60 274,186 126,186" fill="#3C7C5B"/>
    ${balls}
    <polygon points="200,30 207,46 224,46 210,56 215,73 200,63 185,73 190,56 176,46 193,46" fill="${lit ? "#E6C77F" : "#F4EBD8"}" stroke="#B48A3C" stroke-width="1"/>
    ${FOX}
  </svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** Story-image tree: no fox, decorated in the council's orange and white (plus a little gold and red). */
export function storyTreeSvgDataUri(): string {
  const palette = [
    { fill: "#F08A2C", stroke: "#B83A12" }, // orange
    { fill: "#FFFFFF", stroke: "#D9CBB0" }, // white
    { fill: "#F08A2C", stroke: "#B83A12" },
    { fill: "#FFFFFF", stroke: "#D9CBB0" },
    { fill: "#E6C77F", stroke: "#A07F3A" }, // gold
    { fill: "#B3282D", stroke: "#7A161B" }, // red
  ];
  const balls = Array.from({ length: 26 }, (_, i) => {
    const s = slotFor(i);
    const c = palette[i % palette.length];
    return `<line x1="${s.x}" y1="${s.y - 22}" x2="${s.x}" y2="${s.y - 11}" stroke="#C9A45C" stroke-width="0.8"/><circle cx="${s.x}" cy="${s.y}" r="12" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.2"/><circle cx="${s.x - 4}" cy="${s.y - 4}" r="3.5" fill="#fff" opacity=".55"/>`;
  }).join("");
  // two garlands of warm lights
  const lights = [
    [150, 225, 260],
    [305, 385, 420],
  ]
    .map(([y]) => {
      const pts = Array.from({ length: 9 }, (_, k) => {
        const t = (k + 0.5) / 9;
        const hw = 60 + (y - 150) * 0.55;
        const x = 200 - hw + 2 * hw * t;
        const yy = y + Math.sin(t * Math.PI) * 26 + t * 14;
        const col = k % 2 === 0 ? "#FFF4D6" : "#F7B267";
        return `<circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="3" fill="${col}"/>`;
      }).join("");
      return pts;
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 520" width="400" height="520">
    <circle cx="200" cy="52" r="40" fill="#F08A2C" opacity=".28"/>
    <ellipse cx="200" cy="474" rx="188" ry="22" fill="#fff"/>
    <rect x="184" y="436" width="32" height="38" fill="#6B4226"/>
    <polygon points="200,240 378,450 22,450" fill="#1E4A36"/>
    <polygon points="200,170 346,356 54,356" fill="#2A6147"/>
    <polygon points="200,108 312,268 88,268" fill="#2F6B4F"/>
    <polygon points="200,60 274,186 126,186" fill="#3C7C5B"/>
    ${lights}
    ${balls}
    <rect x="96" y="440" width="44" height="32" rx="3" fill="#F08A2C"/><rect x="114" y="440" width="8" height="32" fill="#fff"/><rect x="96" y="452" width="44" height="7" fill="#fff"/>
    <rect x="262" y="446" width="38" height="26" rx="3" fill="#fff"/><rect x="277" y="446" width="8" height="26" fill="#F08A2C"/><rect x="262" y="455" width="38" height="7" fill="#F08A2C"/>
    <polygon points="200,28 208,46 227,46 212,57 218,76 200,65 182,76 188,57 173,46 192,46" fill="#F7B267" stroke="#B83A12" stroke-width="1.2"/>
  </svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
