import "server-only";

/**
 * The website's fonts (Fraunces, Nunito Sans, Caveat) for generated images:
 * IG story cards and Messenger/Facebook link previews.
 * Downloaded once per server instance from Google Fonts; if that fails the
 * image still renders with the default font.
 */
type Font = { name: string; data: ArrayBuffer; weight: 400 | 600 | 700 | 800; style: "normal" | "italic" };

const SPECS: { family: string; name: string; weight: Font["weight"]; italic: boolean; noItalAxis?: boolean }[] = [
  { family: "Fraunces", name: "Fraunces", weight: 600, italic: true },
  { family: "Fraunces", name: "Fraunces", weight: 600, italic: false },
  { family: "Nunito+Sans", name: "Nunito Sans", weight: 400, italic: false },
  { family: "Nunito+Sans", name: "Nunito Sans", weight: 700, italic: false },
  // the handwriting used on the letter cards
  { family: "Caveat", name: "Caveat", weight: 400, italic: false, noItalAxis: true },
  { family: "Caveat", name: "Caveat", weight: 600, italic: false, noItalAxis: true },
];

let cache: Promise<Font[]> | null = null;

async function load(spec: (typeof SPECS)[number]): Promise<Font | null> {
  try {
    const axis = spec.noItalAxis ? `wght@${spec.weight}` : `ital,wght@${spec.italic ? 1 : 0},${spec.weight}`;
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${spec.family}:${axis}&display=swap`)).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const data = await (await fetch(url)).arrayBuffer();
    return { name: spec.name, data, weight: spec.weight, style: spec.italic ? "italic" : "normal" };
  } catch {
    return null;
  }
}

export function ogFonts(): Promise<Font[]> {
  if (!cache) {
    cache = Promise.all(SPECS.map(load)).then((list) => {
      const ok = list.filter((f): f is Font => f !== null);
      if (ok.length === 0) cache = null; // try again next time
      return ok;
    });
  }
  return cache;
}

export const SERIF = "Fraunces, serif";
export const SANS = "'Nunito Sans', sans-serif";
export const HAND = "Caveat, cursive";
